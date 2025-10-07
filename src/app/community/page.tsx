
'use client';

import { useState, useEffect, useRef } from 'react';
import { useFirestore, useUser } from '@/firebase';
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  Timestamp,
  addDoc,
  serverTimestamp,
  limit,
  doc,
  getDoc
} from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import type { User as AppUser, ChatMessage as ChatMessageType } from '@/lib/types';
import { PremiumBadge } from '@/components/PremiumBadge';


const ChatRoom = ({ chatType, collegeId }: { chatType: 'global' | 'college', collegeId: string | null }) => {
    const [messages, setMessages] = useState<ChatMessageType[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isSending, setIsSending] = useState(false);
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    const router = useRouter();
    const { toast } = useToast();
    const scrollAreaRef = useRef<HTMLDivElement>(null);
    const [userData, setUserData] = useState<AppUser | null>(null);

    useEffect(() => {
        if(user && firestore) {
            const userDocRef = doc(firestore, 'users', user.uid);
            const unsubscribe = onSnapshot(userDocRef, snap => {
                 if(snap.exists()){
                    setUserData({id: snap.id, ...snap.data()} as AppUser);
                }
            });
            return () => unsubscribe();
        }
    }, [user, firestore]);

    useEffect(() => {
        if (scrollAreaRef.current) {
            scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
        }
    }, [messages]);

    useEffect(() => {
        if (isUserLoading || !firestore || (chatType === 'college' && !collegeId)) {
            setIsLoading(chatType === 'college' && !collegeId ? false : true);
            return;
        };
        if (!user) {
          router.push('/login');
          return;
        }

        const chatCollectionPath = chatType === 'global' ? 'global_chat' : `college_chats/${collegeId}/messages`;
        
        const messagesQuery = query(
            collection(firestore, chatCollectionPath),
            orderBy('createdAt', 'desc'),
            limit(50)
        );

        const unsubscribe = onSnapshot(messagesQuery, (snapshot) => {
            const messagesData = snapshot.docs
                .map(doc => ({ id: doc.id, ...doc.data() } as ChatMessageType))
                .reverse(); // Reverse to show latest messages at the bottom
            setMessages(messagesData);
            setIsLoading(false);
        }, (error) => {
            const contextualError = new FirestorePermissionError({
                operation: 'list',
                path: chatCollectionPath,
            });
            errorEmitter.emit('permission-error', contextualError);
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [user, isUserLoading, firestore, chatType, collegeId, router]);


    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !firestore || newMessage.trim() === '' || (chatType === 'college' && !collegeId) || !userData) return;

        setIsSending(true);

        const chatCollectionPath = chatType === 'global' ? 'global_chat' : `college_chats/${collegeId}/messages`;
        const messagesColRef = collection(firestore, chatCollectionPath);

        const isPremium = userData.premiumEndDate && userData.premiumEndDate.toDate() > new Date();

        const messageData: Partial<ChatMessageType> = {
            text: newMessage,
            senderId: user.uid,
            senderPhotoURL: userData.photoURL || `https://avatar.vercel.sh/${user.uid}.png`,
            senderEmail: userData.email,
            senderName: userData.name || null,
            senderCollegeId: userData.collegeId,
            createdAt: serverTimestamp() as Timestamp,
            isPremium: isPremium,
            ...(isPremium && { premiumBadge: userData.premiumBadge })
        };

        addDoc(messagesColRef, messageData).catch(error => {
            const contextualError = new FirestorePermissionError({
                operation: 'create',
                path: chatCollectionPath,
                requestResourceData: messageData
            });
            errorEmitter.emit('permission-error', contextualError);
        });
        
        setNewMessage('');
        setIsSending(false);
    }

    const getUserDisplayName = (message: ChatMessageType) => {
        if(message.senderId === user?.uid) return "You";
        const numericId = parseInt(message.senderId.substring(0, 5), 36);
        return message.senderName || `Mystry${numericId}`;
    }

    const getSenderInitial = (message: ChatMessageType) => {
        const displayName = getUserDisplayName(message);
        return displayName.charAt(0).toUpperCase();
    }

    if (chatType === 'college' && !collegeId) {
        return (
            <div className="text-center text-muted-foreground py-10">
                <p>You must be registered to a college to access this chat.</p>
            </div>
        )
    }

    return (
        <div className="h-full flex flex-col rounded-2xl">
            <div ref={scrollAreaRef} className="flex-1 overflow-y-auto space-y-2 pr-2 -mr-2 mb-4 p-4">
                {isLoading ? (
                <div className="space-y-4">
                    <Skeleton className="h-16 w-3/4" />
                    <Skeleton className="h-16 w-3/4 ml-auto" />
                    <Skeleton className="h-16 w-3/4" />
                </div>
                ) : messages.length > 0 ? (
                messages.map((message, index) => {
                    const isOwnMessage = message.senderId === user?.uid;
                    const showAvatarAndName = index === 0 || messages[index - 1].senderId !== message.senderId;

                    return (
                        <div key={message.id} className={cn('flex items-end gap-3', isOwnMessage ? 'flex-row-reverse' : '')}>
                             <Avatar className={cn('h-8 w-8', !showAvatarAndName && 'invisible')}>
                                <AvatarImage src={message.senderPhotoURL} />
                                <AvatarFallback>{getSenderInitial(message)}</AvatarFallback>
                            </Avatar>
                            <div className={cn('flex flex-col gap-1 w-fit max-w-xs sm:max-w-md', isOwnMessage ? 'items-end' : '')}>
                                {showAvatarAndName && (
                                     <p className={cn("text-xs text-muted-foreground px-1 flex items-center gap-1.5", isOwnMessage ? "text-right" : "text-left")}>
                                        {getUserDisplayName(message)}
                                        {message.isPremium && <PremiumBadge badge={message.premiumBadge} />}
                                    </p>
                                )}
                                <div
                                    className={cn(
                                    'rounded-xl p-3',
                                    isOwnMessage
                                        ? 'bg-primary text-primary-foreground rounded-br-none'
                                        : 'bg-muted rounded-bl-none'
                                    )}
                                >
                                    <p className="whitespace-pre-wrap text-sm">{message.text}</p>
                                     {message.createdAt && (
                                        <p className={cn(
                                            "text-xs mt-1",
                                            isOwnMessage ? "text-primary-foreground/70" : "text-muted-foreground/70"
                                            )}>
                                            {format(message.createdAt.toDate(), 'p')}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })
                ) : (
                <div className="text-center text-muted-foreground py-10">
                    <p>No messages yet. Start the conversation!</p>
                </div>
                )}
            </div>
             <form onSubmit={handleSendMessage} className="flex w-full items-start gap-2 pt-4 border-t px-4 pb-4">
                <Input
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type your message..."
                disabled={isSending || isLoading}
                className="flex-1"
                />
                <Button type="submit" disabled={isSending || isLoading || newMessage.trim() === ''}>
                {isSending ? '...' : 'Send'}
                </Button>
            </form>
        </div>
    )
}

export default function CommunityPage() {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    const [collegeId, setCollegeId] = useState<string | null>(null);

    useEffect(() => {
        const fetchUserCollege = async () => {
            if (user && firestore) {
                const userDocRef = doc(firestore, 'users', user.uid);
                const userDocSnap = await getDoc(userDocRef);
                if (userDocSnap.exists()) {
                    setCollegeId(userDocSnap.data().collegeId);
                }
            }
        };
        fetchUserCollege();
    }, [user, firestore]);

    return (
        <div className="px-4 py-8 sm:px-6 lg:px-8 h-[calc(100vh-65px)] flex flex-col">
            <div>
                <h1 className="text-3xl font-bold">Community Chat</h1>
                <p className="text-muted-foreground mt-1">Connect with students from your college or from around the world.</p>
            </div>
            
            <Tabs defaultValue="college" className="w-full h-full flex flex-col mt-4">
                <TabsList className="grid w-full grid-cols-2 mx-auto max-w-sm">
                    <TabsTrigger value="college">My College</TabsTrigger>
                    <TabsTrigger value="global">Global</TabsTrigger>
                </TabsList>
                <TabsContent value="college" className="mt-4 flex-1">
                    <ChatRoom chatType="college" collegeId={collegeId} />
                </TabsContent>
                <TabsContent value="global" className="mt-4 flex-1">
                    <ChatRoom chatType="global" collegeId={null} />
                </TabsContent>
            </Tabs>
        </div>
    );
}
