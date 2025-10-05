
'use client';

import { useState, useEffect } from 'react';
import { useFirestore, useUser } from '@/firebase';
import {
  collection,
  query,
  onSnapshot,
  doc,
  writeBatch,
  getDocs,
  where,
  serverTimestamp,
  deleteDoc,
  getDoc,
  Timestamp,
  updateDoc,
  orderBy
} from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Check, X, Users, UserPlus, Clock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { formatDistanceToNow } from 'date-fns';

interface Friend {
  uid: string;
  name: string;
  anonymousId: string;
  friendedAt: Timestamp;
}

interface FriendRequest {
  id: string;
  from: string;
  to: string;
  fromName: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: Timestamp;
}

export default function FriendsPage() {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequest[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<FriendRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    if (isUserLoading) return;
    if (!user) {
      router.push('/login');
      return;
    }
    if (!firestore) return;

    setIsLoading(true);

    // Listener for friends
    const friendsRef = collection(firestore, 'users', user.uid, 'friends');
    const unsubscribeFriends = onSnapshot(query(friendsRef, orderBy('friendedAt', 'desc')), async (snapshot) => {
        const friendUids = snapshot.docs.map(doc => doc.id);
        const friendDataPromises = friendUids.map(uid => getDoc(doc(firestore, 'users', uid)));
        const friendDocs = await Promise.all(friendDataPromises);

        const friendList = friendDocs
          .filter(friendDoc => friendDoc.exists())
          .map((friendDoc, index) => {
            const friendData = friendDoc.data();
            const originalDoc = snapshot.docs.find(doc => doc.id === friendDoc.id);
            return {
                uid: friendDoc.id,
                name: friendData?.name,
                anonymousId: friendData?.anonymousId,
                friendedAt: originalDoc?.data().friendedAt,
            } as Friend;
        });

        setFriends(friendList);
        setIsLoading(false);
    });

    // Listener for friend requests
    const requestsRef = collection(firestore, 'users', user.uid, 'friendRequests');
    const unsubscribeRequests = onSnapshot(requestsRef, (snapshot) => {
      const incoming: FriendRequest[] = [];
      const outgoing: FriendRequest[] = [];
      snapshot.forEach(docSnap => {
        const request = { id: docSnap.id, ...docSnap.data() } as FriendRequest;
        if (request.to === user.uid && request.status === 'pending') {
          incoming.push(request);
        } else if (request.from === user.uid) {
          outgoing.push(request);
        }
      });
      setIncomingRequests(incoming);
      setOutgoingRequests(outgoing);
    });

    return () => {
      unsubscribeFriends();
      unsubscribeRequests();
    };
  }, [user, isUserLoading, firestore, router]);
  
  const handleRequest = async (request: FriendRequest, newStatus: 'accepted' | 'rejected') => {
    if (!user || !firestore) return;

    const batch = writeBatch(firestore);
    const requestId = request.id;

    // Update the request in both users' subcollections
    const currentUserRequestRef = doc(firestore, 'users', user.uid, 'friendRequests', requestId);
    const otherUserRequestRef = doc(firestore, 'users', request.from, 'friendRequests', requestId);

    batch.update(currentUserRequestRef, { status: newStatus });
    batch.update(otherUserRequestRef, { status: newStatus });

    if (newStatus === 'accepted') {
      const currentUserFriendRef = doc(firestore, 'users', user.uid, 'friends', request.from);
      const otherUserFriendRef = doc(firestore, 'users', request.from, 'friends', user.uid);
      
      const friendData = { friendedAt: serverTimestamp() };
      batch.set(currentUserFriendRef, friendData);
      batch.set(otherUserFriendRef, friendData);
    }
    
    try {
        await batch.commit();
        toast({ title: `Request ${newStatus}` });
    } catch(error) {
        console.error("Error handling friend request:", error);
        toast({ title: 'Error', description: 'Could not process the request.', variant: 'destructive'});
    }
  };

  const handleCancelRequest = async (request: FriendRequest) => {
    if (!user || !firestore) return;
    
    const batch = writeBatch(firestore);
    const requestId = request.id;
    
    const senderRequestRef = doc(firestore, 'users', request.from, 'friendRequests', requestId);
    const receiverRequestRef = doc(firestore, 'users', request.to, 'friendRequests', requestId);

    batch.delete(senderRequestRef);
    batch.delete(receiverRequestRef);

    try {
      await batch.commit();
      toast({ title: 'Request cancelled' });
    } catch(error) {
      console.error("Error cancelling friend request:", error);
      toast({ title: 'Error', description: 'Could not cancel the request.', variant: 'destructive'});
    }
  }


  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Friends</h1>
      <Tabs defaultValue="friends" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="friends">Friends ({friends.length})</TabsTrigger>
          <TabsTrigger value="incoming">Incoming ({incomingRequests.length})</TabsTrigger>
          <TabsTrigger value="outgoing">Outgoing ({outgoingRequests.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="friends">
            <Card>
                <CardHeader>
                    <CardTitle>My Friends</CardTitle>
                    <CardDescription>Users you can chat with.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {isLoading ? (
                        <Skeleton className="h-20 w-full" />
                    ) : friends.length > 0 ? (
                        friends.map(friend => (
                            <div key={friend.uid} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted">
                                <div className="flex items-center gap-3">
                                    <Avatar>
                                        <AvatarFallback>{friend.name?.charAt(0).toUpperCase()}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <p className="font-semibold">{`${friend.name}-${friend.anonymousId}`}</p>
                                        <p className="text-xs text-muted-foreground">
                                           Friends since {friend.friendedAt ? formatDistanceToNow(friend.friendedAt.toDate(), { addSuffix: true }) : ''}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="text-center py-10 text-muted-foreground">
                            <Users className="mx-auto h-12 w-12" />
                            <p className="mt-4">You have no friends yet.</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </TabsContent>
        <TabsContent value="incoming">
           <Card>
                <CardHeader>
                    <CardTitle>Incoming Requests</CardTitle>
                    <CardDescription>People who want to be your friend.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                     {isLoading ? (
                        <Skeleton className="h-20 w-full" />
                    ) : incomingRequests.length > 0 ? (
                        incomingRequests.map(req => (
                            <div key={req.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted">
                                <div className="flex items-center gap-3">
                                     <Avatar>
                                        <AvatarFallback>{req.fromName?.charAt(0).toUpperCase()}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <p className="font-semibold">{req.fromName}</p>
                                        <p className="text-xs text-muted-foreground">
                                           Sent {req.createdAt ? formatDistanceToNow(req.createdAt.toDate(), { addSuffix: true }) : ''}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <Button size="icon" variant="outline" className="text-green-500" onClick={() => handleRequest(req, 'accepted')}><Check /></Button>
                                    <Button size="icon" variant="outline" className="text-destructive" onClick={() => handleRequest(req, 'rejected')}><X /></Button>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="text-center py-10 text-muted-foreground">
                            <UserPlus className="mx-auto h-12 w-12" />
                            <p className="mt-4">No incoming friend requests.</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </TabsContent>
        <TabsContent value="outgoing">
           <Card>
                <CardHeader>
                    <CardTitle>Sent Requests</CardTitle>
                    <CardDescription>Requests you have sent to others.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                     {isLoading ? (
                        <Skeleton className="h-20 w-full" />
                    ) : outgoingRequests.length > 0 ? (
                        outgoingRequests.map(req => (
                            <div key={req.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted">
                                <div className="flex items-center gap-3">
                                     <Avatar>
                                        <AvatarFallback>?</AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <p className="font-semibold">Request to user {req.to.slice(0, 5)}...</p>
                                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                                            <Clock className="w-3 h-3"/>
                                            <span>{req.status}</span>
                                            <span className='mx-1'>&middot;</span>
                                            <span>Sent {req.createdAt ? formatDistanceToNow(req.createdAt.toDate(), { addSuffix: true }) : ''}</span>
                                        </p>
                                    </div>
                                </div>
                                {req.status === 'pending' && (
                                     <Button size="sm" variant="ghost" onClick={() => handleCancelRequest(req)}>Cancel</Button>
                                )}
                            </div>
                        ))
                    ) : (
                        <div className="text-center py-10 text-muted-foreground">
                            <p>You haven't sent any requests yet.</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
