
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  collection,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  Timestamp,
  addDoc,
  doc,
  getDoc,
  writeBatch,
  increment,
  deleteDoc,
  runTransaction,
  getDocs,
  where,
  updateDoc,
  setDoc,
} from 'firebase/firestore';
import { useFirestore, useUser } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Heart, MessageCircle, Bookmark, ArrowLeft, Eye, Mail, Coins, UserPlus } from 'lucide-react';
import { CommentSheet } from '@/components/CommentSheet';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';


interface Confession {
  id: string;
  text: string;
  createdAt: Timestamp;
  authorId: string;
  categoryId: string;
  status?: string;
  likeCount?: number;
  commentCount?: number;
  viewCount?: number;
}

interface Category {
  id: string;
  name: string;
}

interface UserLike {
    id: string;
}

interface UserData {
    tokens: number;
    collegeId: string;
    name: string;
    anonymousId: string;
}

interface Friend {
    uid: string;
}

export default function CollegeConfessionsPage() {
  const params = useParams();
  const collegeId = params.collegeId as string;
  const [confessions, setConfessions] = useState<Confession[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [newConfession, setNewConfession] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [areCategoriesLoading, setAreCategoriesLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [selectedConfessionForComments, setSelectedConfessionForComments] = useState<Confession | null>(null);
  const [userBookmarks, setUserBookmarks] = useState<string[]>([]);
  const [userLikes, setUserLikes] = useState<string[]>([]);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [friends, setFriends] = useState<string[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<string[]>([]);

  const { toast } = useToast();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  const categoryThemes = useMemo(() => {
    const themes: Record<string, string> = {};
    const relationshipCat = categories.find(cat => cat.name === 'Relationship');
    const academicsCat = categories.find(cat => cat.name === 'Academics');
    const teachersCat = categories.find(cat => cat.name === 'Teachers');
    
    if (relationshipCat) themes[relationshipCat.id] = 'love-birds-theme';
    if (academicsCat) themes[academicsCat.id] = 'academics-theme';
    if (teachersCat) themes[teachersCat.id] = 'teachers-theme';
    
    return themes;
  }, [categories]);

  useEffect(() => {
    const themeClass = categoryThemes[activeTab];
    
    // Remove all possible theme classes first
    Object.values(categoryThemes).forEach(className => {
      document.documentElement.classList.remove(className);
    });

    // Add the active theme class if it exists
    if (themeClass) {
      document.documentElement.classList.add(themeClass);
    }
    
    // Cleanup on component unmount or when activeTab changes
    return () => {
      if (themeClass) {
        document.documentElement.classList.remove(themeClass);
      }
    }
  }, [activeTab, categoryThemes]);

  useEffect(() => {
    if (isUserLoading || !firestore) return;

    if (!user) {
        return;
    }

    const userDocRef = doc(firestore, 'users', user.uid);
    const unsubscribeUser = onSnapshot(userDocRef, (docSnap) => {
        if (docSnap.exists()) {
            const fetchedUserData = docSnap.data() as UserData;
            setUserData(fetchedUserData);
            if (fetchedUserData.collegeId && fetchedUserData.collegeId !== collegeId) {
                toast({
                    title: 'Redirecting...',
                    description: `You can only view confessions for your registered college.`,
                });
                router.push(`/college/${fetchedUserData.collegeId}`);
            }
        } else {
            router.push('/');
        }
    },
    (error) => {
        const contextualError = new FirestorePermissionError({
            operation: 'get',
            path: userDocRef.path,
        });
        errorEmitter.emit('permission-error', contextualError);
    });


    // Listen to friends
    const friendsRef = collection(firestore, 'users', user.uid, 'friends');
    const unsubscribeFriends = onSnapshot(friendsRef, (snapshot) => {
      const friendsUids = snapshot.docs.map(doc => doc.id);
      setFriends(friendsUids);
    });

    // Listen to outgoing friend requests
    const requestsRef = collection(firestore, 'users', user.uid, 'friendRequests');
    const unsubscribeRequests = onSnapshot(query(requestsRef, where('from', '==', user.uid)), (snapshot) => {
        const sentToUids = snapshot.docs.map(docData => docData.data().to);
        setOutgoingRequests(sentToUids);
    });


    return () => {
        unsubscribeUser();
        unsubscribeFriends();
        unsubscribeRequests();
    };
  }, [user, isUserLoading, firestore, collegeId, router, toast]);

  useEffect(() => {
    if (!firestore) return;

    setAreCategoriesLoading(true);
    const categoriesQuery = query(collection(firestore, 'categories'), orderBy('name', 'asc'));
    const unsubscribeCategories = onSnapshot(categoriesQuery,
      (snapshot) => {
        const categoriesData: Category[] = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category));
        setCategories(categoriesData);
        if (categoriesData.length > 0 && !selectedCategory) {
            setSelectedCategory(categoriesData[0].id);
        }
        setAreCategoriesLoading(false);
      },
      (error) => {
        const contextualError = new FirestorePermissionError({ operation: 'list', path: 'categories' });
        errorEmitter.emit('permission-error', contextualError);
        setAreCategoriesLoading(false);
      }
    );

    if (!collegeId) return;
    setIsLoading(true);
    const confessionsQuery = query(collection(firestore, 'colleges', collegeId, 'confessions'), orderBy('createdAt', 'desc'));
    const unsubscribeConfessions = onSnapshot(
      confessionsQuery,
      (querySnapshot) => {
        const confessionsData: Confession[] = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Confession));
        setConfessions(confessionsData.filter(c => c.status === 'approved'));
        setIsLoading(false);
      },
      (error) => {
        const contextualError = new FirestorePermissionError({ operation: 'list', path: `colleges/${collegeId}/confessions` });
        errorEmitter.emit('permission-error', contextualError);
        setIsLoading(false);
      }
    );

    let unsubscribeBookmarks: () => void = () => {};
    let unsubscribeLikes: () => void = () => {};

    if (user) {
        const bookmarksQuery = collection(firestore, 'users', user.uid, 'bookmarks');
        unsubscribeBookmarks = onSnapshot(bookmarksQuery, (snapshot) => {
            const bookmarksData = snapshot.docs.map(doc => doc.data().confessionId);
            setUserBookmarks(bookmarksData);
        },
        (error) => {
             const contextualError = new FirestorePermissionError({ operation: 'list', path: `users/${user.uid}/bookmarks` });
             errorEmitter.emit('permission-error', contextualError);
        });

        const likesQuery = collection(firestore, 'users', user.uid, 'likes');
        unsubscribeLikes = onSnapshot(likesQuery, (snapshot) => {
            const likesData = snapshot.docs.map(doc => doc.id);
            setUserLikes(likesData);
        },
        (error) => {
            const contextualError = new FirestorePermissionError({ operation: 'list', path: `users/${user.uid}/likes` });
            errorEmitter.emit('permission-error', contextualError);
        });
    }


    return () => {
      unsubscribeCategories();
      unsubscribeConfessions();
      unsubscribeBookmarks();
      unsubscribeLikes();
    };
  }, [firestore, collegeId, user, selectedCategory]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !firestore || !collegeId) {
      toast({ title: 'Not logged in', description: 'You must be logged in to post a confession.', variant: 'destructive' });
      return;
    }
    if ((userData?.tokens ?? 0) < 5) {
        toast({ title: 'Insufficient Tokens', description: 'You need at least 5 tokens to post a confession.', variant: 'destructive' });
        return;
    }
    if (newConfession.trim().length < 10) {
      toast({ title: 'Too short!', description: 'Confession must be at least 10 characters long.', variant: 'destructive' });
      return;
    }
    if (!selectedCategory) {
      toast({ title: 'No category selected', description: 'Please select a category for your confession.', variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);

    const userDocRef = doc(firestore, 'users', user.uid);

    try {
        await runTransaction(firestore, async (transaction) => {
            const userDoc = await transaction.get(userDocRef);
            if (!userDoc.exists() || userDoc.data().tokens < 5) {
                throw new Error("Insufficient tokens.");
            }

            const confessionRef = doc(collection(firestore, 'colleges', collegeId, 'confessions'));
            transaction.set(confessionRef, {
                text: newConfession,
                createdAt: serverTimestamp(),
                authorId: user.uid,
                categoryId: selectedCategory,
                status: 'approved',
                likeCount: 0,
                commentCount: 0,
                viewCount: 0,
            });

            transaction.update(userDocRef, { 
                tokens: increment(-5),
                totalTokensSpent: increment(5),
            });
        });

      setNewConfession('');
      setSelectedCategory('');
      setIsFormOpen(false);
      toast({ title: 'Published!', description: 'Your confession is now live! 5 tokens were used.' });
      
      new Audio('/music.mp3').play();

    } catch(error) {
        const contextualError = new FirestorePermissionError({
            operation: 'write',
            path: `colleges/${collegeId}/confessions`,
            requestResourceData: { text: newConfession },
        });
        errorEmitter.emit('permission-error', contextualError);
    } finally {
        setIsSubmitting(false);
    }
  };

  const handleLike = async (confessionId: string) => {
    if (!user || !firestore || !collegeId) {
      toast({ title: 'Please log in', description: 'You need to be logged in to like a confession.', variant: 'destructive' });
      return;
    }
    const likeRef = doc(firestore, 'users', user.uid, 'likes', confessionId);
    const confessionRef = doc(firestore, 'colleges', collegeId, 'confessions', confessionId);

    try {
        await runTransaction(firestore, async (transaction) => {
            const likeSnap = await transaction.get(likeRef);
            const confessionSnap = await transaction.get(confessionRef);

            if (!confessionSnap.exists()) {
                throw "Confession does not exist!";
            }

            const newLikeCount = (confessionSnap.data().likeCount || 0) + (likeSnap.exists() ? -1 : 1);

            if (likeSnap.exists()) {
                transaction.delete(likeRef);
            } else {
                transaction.set(likeRef, { confessionId, collegeId, createdAt: serverTimestamp() });
            }
             transaction.update(confessionRef, { likeCount: newLikeCount });
        });
    } catch (error) {
        const contextualError = new FirestorePermissionError({
            operation: 'write',
            path: `users/${user.uid}/likes/${confessionId}`,
        });
        errorEmitter.emit('permission-error', contextualError);
    }
  };


  const handleBookmark = async (confession: Confession) => {
    if (!user || !firestore) {
        toast({ title: 'Please log in', description: 'You need to be logged in to bookmark a confession.', variant: 'destructive' });
        return;
    }
    
    const bookmarksQuery = query(collection(firestore, 'users', user.uid, 'bookmarks'), where('confessionId', '==', confession.id));
    
    try {
        const bookmarksSnapshot = await getDocs(bookmarksQuery);
        const existingBookmarkDoc = bookmarksSnapshot.docs[0];

        if (existingBookmarkDoc) {
            await deleteDoc(existingBookmarkDoc.ref);
            toast({ title: 'Bookmark removed' });
        } else {
            await addDoc(collection(firestore, 'users', user.uid, 'bookmarks'), {
                confessionId: confession.id,
                collegeId: collegeId,
                createdAt: serverTimestamp()
            });
            toast({ title: 'Bookmarked!' });
        }
    } catch (error) {
        const contextualError = new FirestorePermissionError({
            operation: 'write',
            path: `users/${user.uid}/bookmarks`,
        });
        errorEmitter.emit('permission-error', contextualError);
    }
  };

  const handleStartChat = async (confession: Confession) => {
    if (!user || !firestore) {
        toast({ title: 'Please log in', description: 'You need to be logged in to start a chat.', variant: 'destructive' });
        return;
    }
    if (user.uid === confession.authorId) {
        toast({ title: "Can't chat with yourself", description: 'You cannot start a chat about your own confession.', variant: 'destructive' });
        return;
    }
     if (!friends.includes(confession.authorId)) {
        toast({ title: 'Not Friends', description: 'You can only chat with your friends.', variant: 'destructive' });
        return;
    }

    const participantIds = [user.uid, confession.authorId].sort();
    const chatId = participantIds.join('_');
    const chatRef = doc(firestore, 'chats', chatId);
    const chatSnap = await getDoc(chatRef);

    if (chatSnap.exists()) {
        router.push(`/chats/${chatId}`);
    } else {
        try {
            await setDoc(chatRef, {
                participantIds,
                lastMessage: 'Chat started!',
                lastMessageAt: serverTimestamp(),
            });
            router.push(`/chats/${chatRef.id}`);
        } catch (error) {
            const contextualError = new FirestorePermissionError({
                operation: 'create',
                path: `chats/${chatId}`,
                requestResourceData: { participantIds }
            });
            errorEmitter.emit('permission-error', contextualError);
        }
    }
  };

  const handleAddFriend = async (authorId: string) => {
      if (!user || !firestore || !userData) return;
      if (user.uid === authorId) {
          toast({ title: "Can't add yourself", description: 'You cannot add yourself as a friend.', variant: 'destructive' });
          return;
      }
      
      const requestId = [user.uid, authorId].sort().join('_');
      const senderRequestRef = doc(firestore, 'users', user.uid, 'friendRequests', requestId);
      const receiverRequestRef = doc(firestore, 'users', authorId, 'friendRequests', requestId);
      
      const batch = writeBatch(firestore);
      const requestData = {
          from: user.uid,
          to: authorId,
          fromName: `${userData.name}-${userData.anonymousId}`,
          status: 'pending',
          createdAt: serverTimestamp()
      }

      batch.set(senderRequestRef, requestData);
      batch.set(receiverRequestRef, requestData);
      
      try {
          await batch.commit();
          toast({ title: 'Friend Request Sent!' });
      } catch (error) {
           const contextualError = new FirestorePermissionError({
                operation: 'write',
                path: `users/${user.uid}/friendRequests/${requestId}`,
                requestResourceData: requestData
            });
            errorEmitter.emit('permission-error', contextualError);
      }
  };


  const getCategoryName = (categoryId: string) => {
    const category = categories.find(cat => cat.id === categoryId);
    if (category?.name === 'Relationship') {
        return 'Love birds';
    }
    return category?.name || 'General';
  }

  const filteredConfessions = useMemo(() => {
    if (activeTab === 'all') {
      return confessions;
    }
    return confessions.filter(c => c.categoryId === activeTab);
  }, [activeTab, confessions]);

  const noCategoriesExist = !areCategoriesLoading && categories.length === 0;

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <div className="mb-8 flex flex-col sm:flex-row justify-end items-center gap-4">
        {isUserLoading ? (
            <Skeleton className="h-10 w-40 rounded-lg" />
        ) : user ? (
          <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
            <DialogTrigger asChild>
                <Button className="rounded-full">
                    <Plus className="mr-2 h-4 w-4" /> New Confession
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] rounded-2xl">
                 <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>Share Your Secret</DialogTitle>
                        <DialogDescription>
                            Your confession will be posted anonymously. This will cost 5 tokens.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="space-y-2">
                          <Label htmlFor="category" className="text-left">
                            Category
                          </Label>
                          <Select onValueChange={setSelectedCategory} value={selectedCategory} disabled={noCategoriesExist || areCategoriesLoading}>
                            <SelectTrigger id="category" className="rounded-xl">
                              <SelectValue placeholder={areCategoriesLoading ? "Loading categories..." : (noCategoriesExist ? "No categories available" : "Select a category")} />
                            </SelectTrigger>
                            <SelectContent>
                              {categories.map((category) => (
                                <SelectItem key={category.id} value={category.id}>
                                  {category.name === 'Relationship' ? 'Love birds' : category.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {noCategoriesExist && (
                            <p className="text-xs text-muted-foreground">No categories found. They may need to be created in the database.</p>
                          )}
                        </div>
                        <div className="space-y-2">
                           <Label htmlFor="confession-text" className="text-left">
                            Confession
                          </Label>
                          <Textarea
                            id="confession-text"
                            value={newConfession}
                            onChange={(e) => setNewConfession(e.target.value)}
                            placeholder="I need to confess that..."
                            rows={6}
                            required
                            className="rounded-xl"
                          />
                        </div>
                    </div>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button type="button" variant="secondary" className="rounded-full">Cancel</Button>
                        </DialogClose>
                        <Button type="submit" disabled={isSubmitting || noCategoriesExist || (userData?.tokens ?? 0) < 5} className="rounded-full mt-2 sm:mt-0">
                          {isSubmitting ? 'Submitting...' : 'Confess Anonymously'}
                        </Button>
                    </DialogFooter>
                 </form>
            </DialogContent>
          </Dialog>
        ) : (
            <Button asChild>
              <Link href="/login">Login to Post</Link>
            </Button>
        )}
      </div>

      {!user && (
         <Card className="mb-8 text-center">
            <CardHeader>
                <CardTitle>Want to post a confession?</CardTitle>
                <CardDescription>You need to be logged in to share your own secrets.</CardDescription>
            </CardHeader>
            <CardContent>
                 <Button asChild>
                  <Link href="/login">Login to Post</Link>
                </Button>
            </CardContent>
          </Card>
      )}
      
      <div className="space-y-6">
        {areCategoriesLoading ? (
           <div className="flex gap-2">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-24" />
          </div>
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="h-auto p-0 bg-transparent gap-2 flex-wrap">
              <TabsTrigger value="all" className="px-3 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm">All</TabsTrigger>
              {categories.map((category) => (
                <TabsTrigger key={category.id} value={category.id} className="px-3 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm">
                  {category.name === 'Relationship' ? 'Love birds' : category.name}
                </TabsTrigger>
              ))}
            </TabsList>

             <TabsContent value={activeTab} className="mt-6 space-y-6">
                 {isLoading ? (
                    <div className="space-y-4">
                      <Skeleton className="h-32 w-full rounded-lg" />
                      <Skeleton className="h-32 w-full rounded-lg" />
                      <Skeleton className="h-32 w-full rounded-lg" />
                    </div>
                  ) : filteredConfessions.length > 0 ? (
                    filteredConfessions.map((confession) => (
                      <Card key={confession.id} className="break-inside-avoid group relative shadow-md hover:shadow-xl transition-shadow duration-300 rounded-xl">
                        <CardContent className="p-6">
                          <p className="text-card-foreground/90 whitespace-pre-wrap">
                            {confession.text}
                          </p>
                          <div className="flex justify-between items-center mt-4">
                            <p className="text-xs text-muted-foreground">
                              {confession.createdAt
                                ? formatDistanceToNow(confession.createdAt.toDate(), { addSuffix: true })
                                : 'just now'}
                            </p>
                            <Badge variant="secondary">{getCategoryName(confession.categoryId)}</Badge>
                          </div>
                            <div className="border-t mt-4 pt-4 flex items-center flex-wrap gap-x-6 gap-y-2 text-muted-foreground">
                                <Button variant="ghost" size="sm" className="flex items-center gap-2" onClick={() => handleLike(confession.id)}>
                                    <Heart className={`w-4 h-4 ${userLikes.includes(confession.id) ? 'fill-current text-destructive' : ''}`} />
                                    <span>{confession.likeCount || 0}</span>
                                </Button>
                                <Button variant="ghost" size="sm" className="flex items-center gap-2" onClick={() => setSelectedConfessionForComments(confession)}>
                                    <MessageCircle className="w-4 h-4" />
                                    <span>{confession.commentCount || 0}</span>
                                </Button>
                                <Button variant="ghost" size="sm" className="flex items-center gap-2" disabled>
                                    <Eye className="w-4 h-4" />
                                    <span>{confession.viewCount || 0}</span>
                                </Button>
                                <div className="flex-grow"></div>
                                {user && user.uid !== confession.authorId && (
                                    <>
                                        {friends.includes(confession.authorId) ? (
                                             <Button variant="ghost" size="sm" className="flex items-center gap-2" onClick={() => handleStartChat(confession)}>
                                                <Mail className="w-4 h-4" />
                                                <span>Chat</span>
                                            </Button>
                                        ) : (
                                             <Button variant="ghost" size="sm" className="flex items-center gap-2" onClick={() => handleAddFriend(confession.authorId)} disabled={outgoingRequests.includes(confession.authorId)}>
                                                <UserPlus className="w-4 h-4" />
                                                <span>{outgoingRequests.includes(confession.authorId) ? 'Pending' : 'Add Friend'}</span>
                                            </Button>
                                        )}
                                    </>
                                )}
                                <Button variant="ghost" size="sm" className="flex items-center gap-2" onClick={() => handleBookmark(confession)}>
                                    <Bookmark className={`w-4 h-4 ${userBookmarks.includes(confession.id) ? 'fill-current text-primary' : ''}`} />
                                </Button>
                            </div>
                        </CardContent>
                      </Card>
                    ))
                  ) : (
                    <div className="text-center py-10">
                      <p className="text-muted-foreground">
                        No confessions in this category yet.
                      </p>
                    </div>
                  )}
             </TabsContent>
          </Tabs>
        )}
      </div>

       {selectedConfessionForComments && (
        <CommentSheet
          confession={selectedConfessionForComments}
          collegeId={collegeId}
          open={!!selectedConfessionForComments}
          onOpenChange={(isOpen) => {
            if (!isOpen) {
              setSelectedConfessionForComments(null);
            }
          }}
        />
      )}
    </div>
  );
}
    
    
