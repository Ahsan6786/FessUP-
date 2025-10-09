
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
import { formatDistanceToNow } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import type { User as AppUser, ChatMessage as ChatMessageType } from '@/lib/types';
import { PremiumBadge } from '@/components/PremiumBadge';
import { Send } from 'lucide-react';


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
        <div className="h-full flex flex-col">
            <div ref={scrollAreaRef} className="flex-1 overflow-y-auto space-y-4 px-4 pt-4 pb-24">
                {isLoading ? (
                <div className="space-y-4">
                    {[...Array(3)].map((_, i) => (
                        <div key={i} className="flex gap-3 items-start">
                            <Skeleton className="h-10 w-10 rounded-full" />
                            <div className="space-y-2 flex-1">
                                <Skeleton className="h-4 w-32" />
                                <Skeleton className="h-8 w-3/4" />
                            </div>
                        </div>
                    ))}
                </div>
                ) : messages.length > 0 ? (
                messages.map((message) => {
                    const isOwnMessage = message.senderId === user?.uid;
                    return (
                        <div key={message.id} className={cn('flex gap-3 items-start', isOwnMessage ? 'flex-row-reverse' : '')}>
                             <Avatar className={cn('h-10 w-10')}>
                                <AvatarImage src={message.senderPhotoURL} />
                                <AvatarFallback>{getSenderInitial(message)}</AvatarFallback>
                            </Avatar>
                            <div className={cn('flex flex-col gap-1 w-fit max-w-xs sm:max-w-md', isOwnMessage ? 'items-end' : '')}>
                                <div className={cn("text-xs text-muted-foreground px-1 flex items-center gap-1.5", isOwnMessage ? "flex-row-reverse" : "")}>
                                    <span className="font-bold text-card-foreground">{getUserDisplayName(message)}</span>
                                    {message.isPremium && <PremiumBadge badge={message.premiumBadge} />}
                                </div>
                                <div
                                    className={cn(
                                    'rounded-xl p-3',
                                    isOwnMessage
                                        ? 'bg-primary text-primary-foreground rounded-br-none'
                                        : 'bg-muted rounded-bl-none'
                                    )}
                                >
                                    <p className="whitespace-pre-wrap text-sm">{message.text}</p>
                                </div>
                                {message.createdAt && (
                                    <p className="text-xs text-muted-foreground/80 px-1">
                                        {formatDistanceToNow(message.createdAt.toDate(), { addSuffix: true })}
                                    </p>
                                )}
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
             <div className="fixed bottom-0 left-0 right-0 bg-background/80 backdrop-blur-sm border-t">
                <form onSubmit={handleSendMessage} className="flex w-full items-center gap-2 p-4 container mx-auto">
                    <Input
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type your message..."
                    disabled={isSending || isLoading}
                    className="flex-1"
                    />
                    <Button type="submit" disabled={isSending || isLoading || newMessage.trim() === ''} size="icon">
                        <Send className="h-5 w-5"/>
                    </Button>
                </form>
             </div>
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
        <div className="h-[calc(100vh-65px)] flex flex-col">
            <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-sm px-4">
                <div className="flex items-center py-4">
                    <h1 className="flex-1 text-center text-lg font-bold">Community</h1>
                </div>
                <Tabs defaultValue="college" className="w-full">
                    <TabsList className="grid w-full grid-cols-2 bg-transparent p-0 rounded-none">
                        <TabsTrigger value="college" className="rounded-none data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary pb-3 text-muted-foreground">
                            My College
                        </TabsTrigger>
                        <TabsTrigger value="global" className="rounded-none data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary pb-3 text-muted-foreground">
                            Global
                        </TabsTrigger>
                    </TabsList>
                    <TabsContent value="college" className="mt-0 flex-1">
                        <ChatRoom chatType="college" collegeId={collegeId} />
                    </TabsContent>
                    <TabsContent value="global" className="mt-0 flex-1">
                        <ChatRoom chatType="global" collegeId={null} />
                    </TabsContent>
                </Tabs>
            </header>
        </div>
    );
}

    