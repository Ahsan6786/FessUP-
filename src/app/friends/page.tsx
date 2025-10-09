
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useFirestore, useUser, useCollection, useMemoFirebase } from '@/firebase';
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
  orderBy,
  limit,
  startAfter,
  getDoc,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { UserPlus, UserMinus, MessageSquare, Check, X, Search, User, Users, UserRoundX } from 'lucide-react';
import type { User as AppUser } from '@/lib/types';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
  } from "@/components/ui/alert-dialog"
import { Input } from '@/components/ui/input';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';


interface FriendRequest {
    id: string;
    senderId: string;
    status: 'pending' | 'accepted' | 'rejected';
}

interface Friend extends AppUser {}

export default function FriendsPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();

  const [friends, setFriends] = useState<Friend[]>([]);
  const [friendRequests, setFriendRequests] = useState<(FriendRequest & { sender?: AppUser })[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<AppUser[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [currentUserData, setCurrentUserData] = useState<AppUser | null>(null);

  const [isLoadingFriends, setIsLoadingFriends] = useState(true);
  const [isLoadingRequests, setIsLoadingRequests] = useState(true);

  // Memoize queries
  const friendsQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return collection(firestore, 'users', user.uid, 'friends');
  }, [user, firestore]);
  
  const requestsQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return query(collection(firestore, 'users', user.uid, 'friendRequests'), where('status', '==', 'pending'));
  }, [user, firestore]);
  
  const { data: friendIds, isLoading: areFriendIdsLoading } = useCollection<{id: string}>(friendsQuery);
  const { data: requestsData, isLoading: areRequestsLoading } = useCollection<FriendRequest>(requestsQuery);

  useEffect(() => {
    if(user && firestore) {
      getDoc(doc(firestore, 'users', user.uid)).then(snap => {
        if (snap.exists()) setCurrentUserData({id: snap.id, ...snap.data()} as AppUser);
      })
    }
  }, [user, firestore]);


  useEffect(() => {
      if (areFriendIdsLoading) {
        setIsLoadingFriends(true);
        return;
      }
      if (!friendIds || !firestore) {
          setFriends([]);
          setIsLoadingFriends(false);
          return;
      };

      const fetchFriends = async () => {
          if(friendIds.length === 0) {
              setFriends([]);
              setIsLoadingFriends(false);
              return;
          }
          const friendPromises = friendIds.map(f => getDoc(doc(firestore, 'users', f.id)));
          const friendDocs = await Promise.all(friendPromises);
          const friendData = friendDocs.map(d => ({ id: d.id, ...d.data() } as Friend)).filter(f => f.email);
          setFriends(friendData);
          setIsLoadingFriends(false);
      }
      fetchFriends();
  }, [friendIds, firestore, areFriendIdsLoading]);

  useEffect(() => {
       if (areRequestsLoading) {
        setIsLoadingRequests(true);
        return;
      }
      if (!requestsData || !firestore) {
          setFriendRequests([]);
          setIsLoadingRequests(false);
          return;
      };

      const fetchSenders = async () => {
          if (requestsData.length === 0) {
              setFriendRequests([]);
              setIsLoadingRequests(false);
              return;
          }
          const senderPromises = requestsData.map(req => getDoc(doc(firestore, 'users', req.id)));
          const senderDocs = await Promise.all(senderPromises);
          
          const requestsWithSenders = requestsData.map((req, index) => {
              const sender = senderDocs[index].data() as AppUser;
              return { ...req, sender: {id: senderDocs[index].id, ...sender } };
          }).filter(r => r.sender);

          setFriendRequests(requestsWithSenders);
          setIsLoadingRequests(false);
      }

      fetchSenders();

  }, [requestsData, firestore, areRequestsLoading]);

  const handleSearch = async () => {
    if (!firestore || !currentUserData?.collegeId || !searchTerm.trim()) return;
    setIsSearching(true);
    try {
        const usersRef = collection(firestore, 'users');
        const q = query(
            usersRef, 
            where('collegeId', '==', currentUserData.collegeId),
            where('email', '>=', searchTerm.trim().toLowerCase()),
            where('email', '<=', searchTerm.trim().toLowerCase() + '\uf8ff'),
            limit(10)
        );
        const querySnapshot = await getDocs(q);
        const results = querySnapshot.docs
            .map(d => ({id: d.id, ...d.data()} as AppUser))
            .filter(u => u.id !== user?.uid); // Exclude self
        setSearchResults(results);
    } catch(e) {
        toast({ title: 'Search Error', description: 'Could not perform search.', variant: 'destructive'});
    } finally {
        setIsSearching(false);
    }
  };
  
  const handleRequestResponse = async (senderId: string, accept: boolean) => {
    if (!user || !firestore) return;
    const batch = writeBatch(firestore);
    const requestRef = doc(firestore, 'users', user.uid, 'friendRequests', senderId);
  
    if (accept) {
      // Mark request as accepted
      batch.update(requestRef, { status: 'accepted' });
      // Add to each other's friend lists
      const myFriendRef = doc(firestore, 'users', user.uid, 'friends', senderId);
      const theirFriendRef = doc(firestore, 'users', senderId, 'friends', user.uid);
      batch.set(myFriendRef, { createdAt: serverTimestamp() });
      batch.set(theirFriendRef, { createdAt: serverTimestamp() });
    } else {
      // Mark as rejected
      batch.update(requestRef, { status: 'rejected' });
    }
  
    try {
      await batch.commit();
      toast({ title: `Request ${accept ? 'Accepted' : 'Rejected'}!` });
    } catch (e) {
      errorEmitter.emit('permission-error', new FirestorePermissionError({ operation: 'write', path: `users/${user.uid}` }));
    }
  };

  const handleRemoveFriend = async (friendId: string) => {
    if (!user || !firestore) return;

    const batch = writeBatch(firestore);
    const myFriendRef = doc(firestore, 'users', user.uid, 'friends', friendId);
    const theirFriendRef = doc(firestore, 'users', friendId, 'friends', user.uid);

    batch.delete(myFriendRef);
    batch.delete(theirFriendRef);
    
    try {
        await batch.commit();
        toast({ title: 'Friend Removed' });
    } catch(e) {
        errorEmitter.emit('permission-error', new FirestorePermissionError({ operation: 'delete', path: `users/${user.uid}/friends/${friendId}` }));
    }
  };

  const handleStartChat = async (friendId: string) => {
    if (!user || !firestore) return;
    const chatQuery = query(
      collection(firestore, 'chats'),
      where('participantIds', 'in', [[user.uid, friendId], [friendId, user.uid]])
    );

    try {
        const querySnapshot = await getDocs(chatQuery);
        if (!querySnapshot.empty) {
            const chatId = querySnapshot.docs[0].id;
            router.push(`/chats/${chatId}`);
        } else {
            const newChatRef = doc(collection(firestore, 'chats'));
            const chatData = {
                participantIds: [user.uid, friendId],
                lastMessageAt: serverTimestamp(),
            };
            await setDoc(newChatRef, chatData);
            router.push(`/chats/${newChatRef.id}`);
        }
    } catch (e) {
        errorEmitter.emit('permission-error', new FirestorePermissionError({ operation: 'write', path: 'chats' }));
    }
  };
  
  const handleSendFriendRequest = async (receiverId: string) => {
    if (!user || !firestore) return;

    const requestRef = doc(firestore, 'users', receiverId, 'friendRequests', user.uid);

    try {
        const requestData = {
            senderId: user.uid,
            status: 'pending',
            createdAt: serverTimestamp(),
        };
        await setDoc(requestRef, requestData);
        toast({ title: 'Friend Request Sent!' });
    } catch (e) {
        errorEmitter.emit('permission-error', new FirestorePermissionError({ operation: 'create', path: `users/${receiverId}/friendRequests/${user.uid}`, requestResourceData: { status: 'pending' } }));
    }
  };

  const isFriendOrPending = (otherUserId: string) => {
      return friends.some(f => f.id === otherUserId) || friendRequests.some(r => r.senderId === otherUserId);
  }

  const getUserDisplayName = (targetUser: AppUser) => {
    const numericId = parseInt(targetUser.id.substring(0, 5), 36);
    return targetUser.name || `Mystry${numericId}`;
  }

  const getSenderInitial = (targetUser?: AppUser) => {
    if (!targetUser) return '?'
    const displayName = getUserDisplayName(targetUser);
    return displayName.charAt(0).toUpperCase();
  }

  const renderSkeleton = () => (
    <div className="space-y-2">
      {[...Array(3)].map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3">
          <Skeleton className="h-14 w-14 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-20" />
          </div>
          <Skeleton className="h-10 w-10 rounded-full" />
        </div>
      ))}
    </div>
  );

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold mb-8">Friends</h1>
      <Tabs defaultValue="friends" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="friends">My Friends <span className="ml-1 text-muted-foreground">({friends.length})</span></TabsTrigger>
          <TabsTrigger value="requests">Requests <span className="ml-1 text-muted-foreground">({friendRequests.length})</span></TabsTrigger>
          <TabsTrigger value="find">Find Friends</TabsTrigger>
        </TabsList>
        <TabsContent value="friends" className="mt-6">
          {isLoadingFriends ? renderSkeleton() : friends.length > 0 ? (
            <div className="flex flex-col divide-y divide-border -mx-4">
              {friends.map(friend => (
                <div key={friend.id} className="flex items-center gap-4 px-4 py-3 hover:bg-muted/50">
                  <Avatar className="h-14 w-14 flex-shrink-0">
                    <AvatarImage src={friend.photoURL} />
                    <AvatarFallback>{getSenderInitial(friend)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-card-foreground truncate">{getUserDisplayName(friend)}</p>
                    <p className="text-sm text-green-500">Online</p>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <Button variant="ghost" size="icon" className="rounded-full bg-primary/10 text-primary hover:bg-primary/20" onClick={() => handleStartChat(friend.id)}>
                        <MessageSquare className="h-5 w-5" />
                    </Button>
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="rounded-full hover:bg-destructive/10 text-destructive"><UserRoundX className="h-5 w-5" /></Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Remove Friend?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Are you sure you want to remove {getUserDisplayName(friend)} from your friends list?
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction className="bg-destructive hover:bg-destructive/90 text-destructive-foreground" onClick={() => handleRemoveFriend(friend.id)}>Remove</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 border-2 border-dashed rounded-lg">
                <Users className="mx-auto h-12 w-12 text-muted-foreground" />
                <h2 className="mt-4 text-xl font-semibold">No Friends Yet</h2>
                <p className="mt-2 text-muted-foreground">Use the 'Find Friends' tab to search for people from your college.</p>
            </div>
          )}
        </TabsContent>
        <TabsContent value="requests" className="mt-6">
          {isLoadingRequests ? renderSkeleton() : friendRequests.length > 0 ? (
            <div className="flex flex-col divide-y divide-border -mx-4">
              {friendRequests.map(req => (
                <div key={req.id} className="flex items-center gap-4 px-4 py-3 hover:bg-muted/50">
                  <Avatar className="h-14 w-14 flex-shrink-0">
                    <AvatarImage src={req.sender?.photoURL} />
                    <AvatarFallback>{getSenderInitial(req.sender)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                      <p className="font-semibold truncate">{req.sender ? getUserDisplayName(req.sender) : 'Loading...'}</p>
                      <p className="text-sm text-muted-foreground">Wants to be your friend</p>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <Button variant="ghost" size="icon" className="rounded-full bg-green-500/10 text-green-500 hover:bg-green-500/20" onClick={() => handleRequestResponse(req.id, true)}><Check className="h-5 w-5" /></Button>
                    <Button variant="ghost" size="icon" className="rounded-full bg-red-500/10 text-red-500 hover:bg-red-500/20" onClick={() => handleRequestResponse(req.id, false)}><X className="h-5 w-5" /></Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 border-2 border-dashed rounded-lg">
                <User className="mx-auto h-12 w-12 text-muted-foreground" />
                <h2 className="mt-4 text-xl font-semibold">No Pending Requests</h2>
                <p className="mt-2 text-muted-foreground">You have no new friend requests.</p>
            </div>
          )}
        </TabsContent>
        <TabsContent value="find" className="mt-6">
            <div>
                <div className="relative mb-6">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                        <Search className="text-muted-foreground" />
                    </div>
                    <Input 
                        placeholder="Find friends by email..."
                        value={searchTerm} 
                        onChange={e => setSearchTerm(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleSearch()}
                        className="w-full rounded-lg border-transparent bg-muted py-3 pl-10 pr-4 focus:border-primary focus:ring-primary"
                    />
                </div>
                {isSearching ? renderSkeleton() : searchResults.length > 0 ? (
                    <div className="flex flex-col divide-y divide-border -mx-4">
                        {searchResults.map(foundUser => (
                            <div key={foundUser.id} className="flex items-center gap-4 px-4 py-3 hover:bg-muted/50">
                                <Avatar className="h-14 w-14 flex-shrink-0">
                                    <AvatarImage src={foundUser.photoURL} />
                                    <AvatarFallback>{getSenderInitial(foundUser)}</AvatarFallback>
                                </Avatar>
                                <div className="flex-1 min-w-0">
                                    <p className="font-semibold truncate">{getUserDisplayName(foundUser)}</p>
                                </div>
                                <Button 
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleSendFriendRequest(foundUser.id)}
                                    disabled={isFriendOrPending(foundUser.id)}
                                    className="flex-shrink-0 rounded-full"
                                >
                                   {isFriendOrPending(foundUser.id) ? 'Pending/Friend' : <><UserPlus className="mr-2 h-4 w-4" /> Add Friend</>}
                                </Button>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-muted-foreground text-center pt-4">No users found. Try a different search.</p>
                )}
            </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
