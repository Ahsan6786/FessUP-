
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

interface ChatMessage {
  id: string;
  text: string;
  createdAt: Timestamp;
  senderId: string;
}

interface ChatDetails {
    id: string;
    confessionText: string;
}

export default function ChatRoomPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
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
    const unsubscribeChatDetails = onSnapshot(chatDocRef, (docSnap) => {
        if (docSnap.exists()) {
            const chatData = docSnap.data();
            if (!chatData.participantIds.includes(user.uid)) {
                toast({ title: 'Access Denied', description: 'You are not part of this chat.', variant: 'destructive'});
                router.push('/chats');
                return;
            }
            setChatDetails({ id: docSnap.id, ...chatData } as ChatDetails);
        } else {
            toast({ title: 'Chat not found', variant: 'destructive'});
            router.push('/chats');
        }
    });

    const messagesQuery = query(
      collection(firestore, 'chats', chatId, 'messages'),
      orderBy('createdAt', 'asc')
    );

    const unsubscribeMessages = onSnapshot(
      messagesQuery,
      (snapshot) => {
        const messagesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatMessage));
        setMessages(messagesData);
        setIsLoading(false);
      },
      (error) => {
        console.error("Error fetching messages:", error);
        setIsLoading(false);
        toast({ title: 'Error', description: 'Could not load messages.', variant: 'destructive'});
      }
    );

    return () => {
        unsubscribeChatDetails();
        unsubscribeMessages();
    };
  }, [user, isUserLoading, firestore, chatId, router, toast]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !firestore || !chatId || newMessage.trim() === '') return;

    setIsSending(true);
    try {
      const messagesColRef = collection(firestore, 'chats', chatId, 'messages');
      await addDoc(messagesColRef, {
        text: newMessage,
        senderId: user.uid,
        createdAt: serverTimestamp(),
      });

      // Update the last message on the chat document
      const chatDocRef = doc(firestore, 'chats', chatId);
      await updateDoc(chatDocRef, {
          lastMessage: newMessage,
          lastMessageAt: serverTimestamp()
      });

      setNewMessage('');
    } catch (error) {
      console.error("Error sending message:", error);
      toast({ title: 'Error', description: 'Could not send message.', variant: 'destructive'});
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8 h-[calc(100vh-65px)] flex flex-col">
        <div className="flex items-center gap-2 mb-4">
            <Button variant="ghost" size="icon" onClick={() => router.push('/chats')}>
                <ArrowLeft />
            </Button>
            <div className='flex-1'>
                <h1 className="text-lg font-bold">Anonymous Chat</h1>
                {chatDetails ? (
                     <p className="text-sm text-muted-foreground truncate">Re: "{chatDetails.confessionText}..."</p>
                ) : <Skeleton className="h-5 w-48" />}
            </div>
            <Button asChild variant="outline">
                <Link href={`/video-chat/${chatId}`}>
                    <Video className="mr-2 h-4 w-4" /> Video Call
                </Link>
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
              </div>
               <p className="text-xs text-muted-foreground px-1">
                {message.createdAt ? format(message.createdAt.toDate(), 'p') : ''}
              </p>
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
