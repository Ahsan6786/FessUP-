
'use client';

import { useState, useEffect } from 'react';
import { useFirestore, useUser } from '@/firebase';
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  Timestamp,
} from 'firebase/firestore';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDistanceToNow } from 'date-fns';
import { Button } from '@/components/ui/button';
import { ArrowLeft, MessageSquare } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

interface Chat {
  id: string;
  participantIds: string[];
  lastMessage?: string;
  lastMessageAt?: Timestamp;
  confessionText: string;
}

export default function ChatsPage() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();

  useEffect(() => {
    if (isUserLoading) return;
    if (!user) {
      router.push('/login');
      return;
    }
    if (!firestore) return;

    setIsLoading(true);
    const chatsQuery = query(
      collection(firestore, 'chats'),
      where('participantIds', 'array-contains', user.uid),
      orderBy('lastMessageAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      chatsQuery,
      (snapshot) => {
        const chatsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Chat));
        setChats(chatsData);
        setIsLoading(false);
      },
      (error) => {
        const contextualError = new FirestorePermissionError({
            operation: 'list',
            path: 'chats',
        });
        errorEmitter.emit('permission-error', contextualError);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user, isUserLoading, firestore, router]);


  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">My Chats</h1>
      <div className="space-y-4">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-24 w-full rounded-lg" />
            <Skeleton className="h-24 w-full rounded-lg" />
          </div>
        ) : chats.length > 0 ? (
          chats.map((chat) => (
            <Link href={`/chats/${chat.id}`} key={chat.id} className="block">
                <Card className="hover:bg-muted/50 transition-colors cursor-pointer p-4">
                    <p className="font-semibold text-sm text-muted-foreground truncate">
                       Re: "{chat.confessionText}..."
                    </p>
                    <p className="text-card-foreground/90 mt-2 truncate">{chat.lastMessage}</p>
                    <p className="text-xs text-muted-foreground mt-2">
                        {chat.lastMessageAt
                        ? formatDistanceToNow(chat.lastMessageAt.toDate(), { addSuffix: true })
                        : 'No messages yet'}
                    </p>
                </Card>
            </Link>
          ))
        ) : (
          <div className="text-center py-16 border-2 border-dashed rounded-lg">
            <MessageSquare className="mx-auto h-12 w-12 text-muted-foreground" />
            <h2 className="mt-4 text-xl font-semibold">No Chats Yet</h2>
            <p className="mt-2 text-muted-foreground">
              Start a conversation from a confession post.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
