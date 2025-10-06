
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
  getDoc,
  doc,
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
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import type { User as AppUser } from '@/lib/types';


interface Chat {
  id: string;
  participantIds: string[];
  participantDetails?: Record<string, AppUser>
  lastMessage?: string;
  lastMessageAt?: Timestamp;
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
      async (snapshot) => {
        const chatsDataPromises = snapshot.docs.map(async (docSnap) => {
            const chat = { id: docSnap.id, ...docSnap.data() } as Chat;
            
            const participantDetails: Record<string, AppUser> = {};
            for (const pid of chat.participantIds) {
                const userDoc = await getDoc(doc(firestore, 'users', pid));
                if(userDoc.exists()) {
                    participantDetails[pid] = { id: userDoc.id, ...userDoc.data() } as AppUser
                }
            }
            chat.participantDetails = participantDetails;
            return chat;
        });

        const chatsData = await Promise.all(chatsDataPromises);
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

  const getOtherParticipant = (chat: Chat) => {
      if (!chat || !user || !chat.participantDetails) return null;
      const otherId = chat.participantIds.find(id => id !== user.uid);
      if (!otherId) return null;
      return chat.participantDetails[otherId];
  }

  const getUserDisplayName = (targetUser: AppUser | null) => {
    if (!targetUser) return "User";
    const numericId = parseInt(targetUser.id.substring(0, 5), 36);
    return targetUser.name || `Mystry${numericId}`;
  }

  const getUserInitial = (targetUser: AppUser | null) => {
    if (!targetUser) return '?';
    const displayName = getUserDisplayName(targetUser);
    return displayName.charAt(0).toUpperCase();
  }


  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold mb-8">My Chats</h1>
      <div className="space-y-4">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-24 w-full rounded-lg" />
            <Skeleton className="h-24 w-full rounded-lg" />
          </div>
        ) : chats.length > 0 ? (
          chats.map((chat) => {
            const otherUser = getOtherParticipant(chat);
            return (
                <Link href={`/chats/${chat.id}`} key={chat.id} className="block">
                    <Card className="hover:bg-muted/50 transition-colors cursor-pointer p-4 flex items-center gap-4">
                        <Avatar className="h-12 w-12">
                           <AvatarFallback>{getUserInitial(otherUser)}</AvatarFallback>
                        </Avatar>
                        <div className='flex-1 truncate'>
                            <p className="font-semibold text-card-foreground truncate">
                               {getUserDisplayName(otherUser)}
                            </p>
                            <p className="text-sm text-muted-foreground mt-1 truncate">{chat.lastMessage}</p>
                        </div>
                        <p className="text-xs text-muted-foreground self-start">
                            {chat.lastMessageAt
                            ? formatDistanceToNow(chat.lastMessageAt.toDate(), { addSuffix: true })
                            : 'No messages'}
                        </p>
                    </Card>
                </Link>
            )
        })
        ) : (
          <div className="text-center py-16 border-2 border-dashed rounded-lg">
            <MessageSquare className="mx-auto h-12 w-12 text-muted-foreground" />
            <h2 className="mt-4 text-xl font-semibold">No Chats Yet</h2>
            <p className="mt-2 text-muted-foreground">
              Add friends and start a conversation.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
