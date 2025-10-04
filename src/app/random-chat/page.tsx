
'use client';

import { useEffect, useState, useRef } from 'react';
import { useFirestore, useUser } from '@/firebase';
import {
  collection,
  query,
  where,
  limit,
  addDoc,
  serverTimestamp,
  doc,
  onSnapshot,
  updateDoc,
  deleteDoc,
  getDocs,
  writeBatch,
} from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export default function RandomChatLobby() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  const [status, setStatus] = useState('Initializing...');
  const queueDocIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (isUserLoading || !firestore) return;
    if (!user) {
      router.push('/login');
      return;
    }

    const queueRef = collection(firestore, 'videoChatQueue');
    let unsubscribe: () => void = () => {};

    const findPartner = async () => {
      setStatus('Searching for a partner...');
      // Query for a user in the queue that is not the current user
      const q = query(
        queueRef,
        where('userId', '!=', user.uid),
        where('status', '==', 'waiting'),
        limit(1)
      );
      const querySnapshot = await getDocs(q).catch(error => {
           const contextualError = new FirestorePermissionError({
                operation: 'list',
                path: 'videoChatQueue',
            });
            errorEmitter.emit('permission-error', contextualError);
            throw contextualError;
      });

      if (!querySnapshot.empty) {
        // Partner found
        const partnerDoc = querySnapshot.docs[0];
        const partnerId = partnerDoc.data().userId;
        setStatus(`Partner found! Creating chat...`);

        // Create a new video chat session
        const newChatData = {
            participantIds: [user.uid, partnerId],
            isRandomVideoChat: true,
            createdAt: serverTimestamp(),
            lastMessage: "Video chat started",
            lastMessageAt: serverTimestamp(),
        };

        const newChatDoc = await addDoc(collection(firestore, 'chats'), newChatData)
        .catch(error => {
            const contextualError = new FirestorePermissionError({
                operation: 'create',
                path: 'chats',
                requestResourceData: newChatData
            });
            errorEmitter.emit('permission-error', contextualError);
            throw contextualError; // prevent further execution
        });
        
        const batch = writeBatch(firestore);
        
        // Update partner's queue document to 'matched'
        batch.update(partnerDoc.ref, { 
            status: 'matched',
            chatId: newChatDoc.id
        });

        // If this user was in the queue, remove them
        if (queueDocIdRef.current) {
            batch.delete(doc(queueRef, queueDocIdRef.current));
            queueDocIdRef.current = null;
        }

        await batch.commit();
        
        // Both users will be redirected by their respective listeners
        router.push(`/video-chat/${newChatDoc.id}`);

      } else {
        // No partner found, add user to the queue
        setStatus('No one is available. Waiting for a partner...');
        const myQueueDoc = await addDoc(queueRef, {
          userId: user.uid,
          status: 'waiting',
          createdAt: serverTimestamp(),
        });
        queueDocIdRef.current = myQueueDoc.id;
        
        // Listen for when this user's status changes to 'matched'
        unsubscribe = onSnapshot(myQueueDoc, (docSnap) => {
          if (docSnap.data()?.status === 'matched') {
            const chatId = docSnap.data()?.chatId;
            setStatus('Matched! Redirecting...');
            deleteDoc(myQueueDoc); // Clean up queue doc
            router.push(`/video-chat/${chatId}`);
          }
        }, (error) => {
            const contextualError = new FirestorePermissionError({
                operation: 'get',
                path: myQueueDoc.path,
            });
            errorEmitter.emit('permission-error', contextualError);
        });
      }
    };

    findPartner();

    // Cleanup function
    return () => {
      unsubscribe();
      // If the component unmounts (e.g., user navigates away), remove them from the queue
      if (queueDocIdRef.current && firestore) {
        deleteDoc(doc(firestore, 'videoChatQueue', queueDocIdRef.current));
        queueDocIdRef.current = null;
      }
    };

  }, [user, isUserLoading, firestore, router, toast]);

  const handleCancel = () => {
    router.back();
  };

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8 h-[calc(100vh-65px)] flex flex-col items-center justify-center text-center">
        <Video className="h-24 w-24 text-primary animate-pulse" />
        <h1 className="text-3xl font-bold mt-8">Random Video Chat</h1>
        <p className="text-muted-foreground mt-2 mb-6">Connecting you with a random user...</p>
        <div className="flex items-center gap-4 text-lg">
            <Loader2 className="h-6 w-6 animate-spin" />
            <p>{status}</p>
        </div>
        <Button onClick={handleCancel} variant="outline" className="mt-8">
            Cancel Search
        </Button>
    </div>
  );
}
