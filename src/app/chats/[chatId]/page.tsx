
'use client';

import { useState, useEffect, useRef } from 'react';
import { useFirestore, useUser } from '@/firebase';
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  Timestamp,
  doc,
  addDoc,
  serverTimestamp,
  updateDoc,
  getDoc,
} from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, Video } from 'lucide-react';
import { useRouter, useParams } from 'next/navigation';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import type { User as AppUser, ChatMessage as ChatMessageType } from '@/lib/types';
import { PremiumBadge } from '@/components/PremiumBadge';


interface ChatDetails {
    id: string;
    participantIds: string[];
    participantDetails?: Record<string, AppUser>
}

export default function ChatRoomPage() {
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [chatDetails, setChatDetails] = useState<ChatDetails | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const params = useParams();
  const chatId = params.chatId as string;
  const { toast } = useToast();
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const [currentUserData, setCurrentUserData] = useState<AppUser | null>(null);

  useEffect(() => {
    if (user && firestore) {
      const unsub = onSnapshot(doc(firestore, 'users', user.uid), (snap) => {
        if (snap.exists()) {
          setCurrentUserData({ id: snap.id, ...snap.data() } as AppUser);
        }
      });
      return () => unsub();
    }
  }, [user, firestore]);

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (isUserLoading || !firestore || !chatId) return;
    if (!user) {
      router.push('/login');
      return;
    }

    const chatDocRef = doc(firestore, 'chats', chatId);
    const unsubscribeChatDetails = onSnapshot(chatDocRef, async (docSnap) => {
        if (docSnap.exists()) {
            const chatData = docSnap.data();
            if (!chatData.participantIds.includes(user.uid)) {
                toast({ title: 'Access Denied', description: 'You are not part of this chat.', variant: 'destructive'});
                router.push('/chats');
                return;
            }
            
            const participantDetails: Record<string, AppUser> = {};
            for (const pid of chatData.participantIds) {
                const userDoc = await getDoc(doc(firestore, 'users', pid));
                if(userDoc.exists()) {
                    participantDetails[pid] = {
                        id: userDoc.id,
                        ...userDoc.data()
                    } as AppUser
                }
            }
            
            setChatDetails({ id: docSnap.id, ...chatData, participantDetails } as ChatDetails);
        } else {
            toast({ title: 'Chat not found', variant: 'destructive'});
            router.push('/chats');
        }
    },
    (error) => {
        const contextualError = new FirestorePermissionError({
            operation: 'get',
            path: chatDocRef.path,
        });
        errorEmitter.emit('permission-error', contextualError);
    });

    const messagesQuery = query(
      collection(firestore, 'chats', chatId, 'messages'),
      orderBy('createdAt', 'asc')
    );

    const unsubscribeMessages = onSnapshot(
      messagesQuery,
      (snapshot) => {
        const messagesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatMessageType));
        setMessages(messagesData);
        setIsLoading(false);
      },
      (error) => {
        const contextualError = new FirestorePermissionError({
            operation: 'list',
            path: `chats/${chatId}/messages`,
        });
        errorEmitter.emit('permission-error', contextualError);
        setIsLoading(false);
      }
    );

    return () => {
        unsubscribeChatDetails();
        unsubscribeMessages();
    };
  }, [user, isUserLoading, firestore, chatId, router, toast]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !firestore || !chatId || newMessage.trim() === '' || !currentUserData) return;

    setIsSending(true);
    
    const messagesColRef = collection(firestore, 'chats', chatId, 'messages');
    const isPremium = currentUserData.premiumEndDate && currentUserData.premiumEndDate.toDate() > new Date();
    
    const messageData: Partial<ChatMessageType> = {
        text: newMessage,
        senderId: user.uid,
        createdAt: serverTimestamp() as Timestamp,
        isPremium: isPremium,
        ...(isPremium && { premiumBadge: currentUserData.premiumBadge })
    };
    addDoc(messagesColRef, messageData)
        .catch(error => {
            const contextualError = new FirestorePermissionError({
                operation: 'create',
                path: `chats/${chatId}/messages`,
                requestResourceData: messageData
            });
            errorEmitter.emit('permission-error', contextualError);
        });


    const chatDocRef = doc(firestore, 'chats', chatId);
    const chatUpdateData = {
        lastMessage: newMessage,
        lastMessageAt: serverTimestamp()
    };
    updateDoc(chatDocRef, chatUpdateData)
        .catch(error => {
             const contextualError = new FirestorePermissionError({
                operation: 'update',
                path: chatDocRef.path,
                requestResourceData: chatUpdateData,
            });
            errorEmitter.emit('permission-error', contextualError);
        });

    setNewMessage('');
    setIsSending(false);
  };

  const startVideoCall = () => {
      router.push(`/video-chat/${chatId}`);
  }
  
  const getOtherParticipant = () => {
      if (!chatDetails || !user) return null;
      const otherId = chatDetails.participantIds.find(id => id !== user.uid);
      if (!otherId || !chatDetails.participantDetails) return null;
      return chatDetails.participantDetails[otherId];
  }

  const getParticipantDisplayName = (participant: AppUser | null) => {
    if (!participant) return "User";
    const numericId = parseInt(participant.id.substring(0, 5), 36);
    return participant.name || `Mystry${numericId}`;
  }
  
  const otherParticipant = getOtherParticipant();
  const otherParticipantIsPremium = otherParticipant?.premiumEndDate && otherParticipant.premiumEndDate.toDate() > new Date();

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8 h-[calc(100vh-65px)] flex flex-col">
        <div className="flex items-center gap-2 mb-4">
            <Button variant="ghost" size="icon" onClick={() => router.push('/chats')}>
                <ArrowLeft />
            </Button>
            <div className='flex-1'>
                 {chatDetails && otherParticipant ? (
                    <div className="flex items-center gap-2">
                      <h1 className="text-lg font-bold">{getParticipantDisplayName(otherParticipant)}</h1>
                      {otherParticipantIsPremium && <PremiumBadge badge={otherParticipant.premiumBadge} />}
                    </div>
                ) : <Skeleton className="h-5 w-48" />}
            </div>
            <Button variant="ghost" size="icon" onClick={startVideoCall} disabled={!chatDetails}>
                <Video />
            </Button>
        </div>

      <div ref={scrollAreaRef} className="flex-1 overflow-y-auto space-y-4 pr-2 -mr-2 mb-4">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-16 w-3/4" />
            <Skeleton className="h-16 w-3/4 ml-auto" />
            <Skeleton className="h-16 w-3/4" />
          </div>
        ) : messages.length > 0 ? (
          messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                'flex flex-col gap-1 w-fit max-w-xs sm:max-w-md',
                message.senderId === user?.uid ? 'ml-auto items-end' : 'mr-auto items-start'
              )}
            >
              <div
                className={cn(
                  'rounded-xl p-3',
                  message.senderId === user?.uid
                    ? 'bg-primary text-primary-foreground rounded-br-none'
                    : 'bg-muted rounded-bl-none'
                )}
              >
                <p className="whitespace-pre-wrap text-sm">{message.text}</p>
                {message.createdAt && (
                    <p className={cn("text-xs mt-1", message.senderId === user?.uid ? "text-primary-foreground/70" : "text-muted-foreground/70")}>
                        {format(message.createdAt.toDate(), 'p')}
                    </p>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="text-center text-muted-foreground py-10">
            <p>No messages yet. Start the conversation!</p>
          </div>
        )}
      </div>

      <form onSubmit={handleSendMessage} className="flex w-full items-start gap-2 pt-2 border-t">
        <Textarea
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Type your message..."
          rows={1}
          disabled={isSending || isLoading}
          className="resize-none"
        />
        <Button type="submit" disabled={isSending || isLoading || newMessage.trim() === ''}>
          {isSending ? '...' : 'Send'}
        </Button>
      </form>
    </div>
  );
}
