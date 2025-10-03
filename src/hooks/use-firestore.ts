
'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  writeBatch,
  doc,
  getDocs,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import type { Category, Confession } from '@/lib/types';

export function useCategories({ fetchOnMount = true } = {}) {
  const [data, setData] = useState<Category[] | null>(null);
  const [isLoading, setIsLoading] = useState(fetchOnMount);
  const [error, setError] = useState<Error | null>(null);

  const fetchCategories = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const categoriesCollection = collection(db, "categories");
    try {
        const categoriesSnapshot = await getDocs(categoriesCollection);
        
        if (categoriesSnapshot.empty) {
            const batch = writeBatch(db);
            const defaultCategories = [
                { name: 'Students' },
                { name: 'Teachers' },
                { name: 'Loved Ones' },
                { name: 'College Life' },
                { name: 'General' }
            ];
            defaultCategories.forEach(cat => {
                const docRef = doc(collection(db, "categories"));
                batch.set(docRef, cat);
            });
            
            await batch.commit();
            
            const newSnapshot = await getDocs(categoriesCollection);
            const categories = newSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category));
            setData(categories);
        } else {
             const categories = categoriesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category));
             setData(categories);
        }
    } catch (err: any) {
        const operation = err.message.includes('commit') ? 'create' : 'list';
        const permissionError = new FirestorePermissionError({
            path: 'categories',
            operation: operation
        });
        errorEmitter.emit('permission-error', permissionError);
        setError(permissionError);
    } finally {
        setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (fetchOnMount) {
      fetchCategories();
    }
  }, [fetchOnMount, fetchCategories]);

  return { data, isLoading, error, refetch: fetchCategories };
}


export function useConfessions() {
  const [data, setData] = useState<Confession[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const confessionsQuery = query(
      collection(db, 'confessions'),
      where('status', '==', 'approved'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      confessionsQuery,
      (snapshot) => {
        const confessions = snapshot.docs.map(
          (doc) => ({ id: doc.id, ...doc.data() } as Confession)
        );
        setData(confessions);
        setIsLoading(false);
      },
      (err) => {
        const permissionError = new FirestorePermissionError({
          path: 'confessions',
          operation: 'list',
        });
        errorEmitter.emit('permission-error', permissionError);
        setError(permissionError);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  return { data, isLoading, error };
}
