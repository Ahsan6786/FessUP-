'use client';
    
import {
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  CollectionReference,
  DocumentReference,
  SetOptions,
  writeBatch,
  runTransaction,
  WriteBatch,
  Transaction,
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import {FirestorePermissionError} from '@/firebase/errors';

/**
 * Initiates a setDoc operation for a document reference.
 * Does NOT await the write operation internally.
 */
export function setDocumentNonBlocking(docRef: DocumentReference, data: any, options?: SetOptions) {
  const promise = options ? setDoc(docRef, data, options) : setDoc(docRef, data);
  promise.catch(error => {
    errorEmitter.emit(
      'permission-error',
      new FirestorePermissionError({
        path: docRef.path,
        operation: options && 'merge' in options ? 'update' : 'create',
        requestResourceData: data,
      })
    )
  })
}


/**
 * Initiates an addDoc operation for a collection reference.
 * Does NOT await the write operation internally.
 * Returns the Promise for the new doc ref, but typically not awaited by caller.
 */
export function addDocumentNonBlocking(colRef: CollectionReference, data: any) {
  const promise = addDoc(colRef, data)
    .catch(error => {
      errorEmitter.emit(
        'permission-error',
        new FirestorePermissionError({
          path: colRef.path,
          operation: 'create',
          requestResourceData: data,
        })
      )
    });
  return promise;
}


/**
 * Initiates an updateDoc operation for a document reference.
 * Does NOT await the write operation internally.
 */
export function updateDocumentNonBlocking(docRef: DocumentReference, data: any) {
  updateDoc(docRef, data)
    .catch(error => {
      errorEmitter.emit(
        'permission-error',
        new FirestorePermissionError({
          path: docRef.path,
          operation: 'update',
          requestResourceData: data,
        })
      )
    });
}


/**
 * Initiates a deleteDoc operation for a document reference.
 * Does NOT await the write operation internally.
 */
export function deleteDocumentNonBlocking(docRef: DocumentReference) {
  deleteDoc(docRef)
    .catch(error => {
      errorEmitter.emit(
        'permission-error',
        new FirestorePermissionError({
          path: docRef.path,
          operation: 'delete',
        })
      )
    });
}

/**
 * Commits a write batch non-blockingly.
 */
export function commitBatchNonBlocking(batch: WriteBatch) {
    batch.commit().catch(error => {
        // Batch errors don't give specific path info, so we create a general error.
        errorEmitter.emit(
            'permission-error',
            new FirestorePermissionError({
                path: 'batch_operation',
                operation: 'write',
                requestResourceData: { note: 'A batch operation failed.' }
            })
        );
    });
}

/**
 * Runs a transaction non-blockingly.
 */
export function runTransactionNonBlocking(
  firestore: any, 
  updateFunction: (transaction: Transaction) => Promise<unknown>
) {
  runTransaction(firestore, updateFunction).catch(error => {
    console.error("Transaction failed: ", error);
    errorEmitter.emit(
        'permission-error',
        new FirestorePermissionError({
            path: 'transaction_operation',
            operation: 'write',
            requestResourceData: { note: 'A transaction failed.' }
        })
    );
  });
}
