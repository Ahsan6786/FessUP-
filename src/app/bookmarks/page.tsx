
'use client';

import { useState, useEffect } from 'react';
import { useFirestore, useUser } from '@/firebase';
import {
  collection,
  query,
  getDocs,
  doc,
  getDoc,
  Timestamp,
  deleteDoc,
  writeBatch,
  increment,
  serverTimestamp,
  addDoc,
} from 'firebase/firestore';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDistanceToNow } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heart, MessageCircle, Bookmark as BookmarkIcon, Trash2, ArrowLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { CommentSheet } from '@/components/CommentSheet';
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

interface Bookmark {
  id: string;
  confessionId: string;
  collegeId: string;
}

interface Confession {
  id: string;
  text: string;
  createdAt: Timestamp;
  authorId: string;
  categoryId: string;
  likeCount?: number;
  collegeId: string;
}

interface Category {
    id: string;
    name: string;
}

export default function BookmarksPage() {
  const [bookmarkedConfessions, setBookmarkedConfessions] = useState<Confession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const router = useRouter();
  const [selectedConfessionForComments, setSelectedConfessionForComments] = useState<Confession | null>(null);


  useEffect(() => {
    if (isUserLoading) return;
    if (!user) {
      router.push('/login');
      return;
    }

    const fetchCategories = async () => {
        if (!firestore) return;
        const categoriesQuery = query(collection(firestore, 'categories'));
        const categoriesSnapshot = await getDocs(categoriesQuery);
        setCategories(categoriesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category)));
    }

    const fetchBookmarks = async () => {
      if (!firestore || !user) return;
      setIsLoading(true);

      try {
        const bookmarksQuery = query(collection(firestore, 'users', user.uid, 'bookmarks'));
        const bookmarksSnapshot = await getDocs(bookmarksQuery);
        const bookmarks = bookmarksSnapshot.docs.map(doc => doc.data() as Omit<Bookmark, 'id'>);

        if (bookmarks.length === 0) {
            setBookmarkedConfessions([]);
            setIsLoading(false);
            return;
        }

        // Use a map to ensure we only fetch unique confessions
        const uniqueConfessionRefs = new Map<string, { confessionId: string; collegeId: string }>();
        bookmarks.forEach(bookmark => {
            if (!uniqueConfessionRefs.has(bookmark.confessionId)) {
                uniqueConfessionRefs.set(bookmark.confessionId, {
                    confessionId: bookmark.confessionId,
                    collegeId: bookmark.collegeId,
                });
            }
        });
        
        const confessionPromises = Array.from(uniqueConfessionRefs.values()).map(refInfo => {
          const confessionRef = doc(firestore, 'colleges', refInfo.collegeId, 'confessions', refInfo.confessionId);
          return getDoc(confessionRef).then(snap => ({ snap, collegeId: refInfo.collegeId }));
        });

        const confessionResults = await Promise.all(confessionPromises);

        const fetchedConfessions: Confession[] = confessionResults
          .map(({ snap, collegeId }) => {
            if (snap.exists()) {
              return {
                id: snap.id,
                ...snap.data(),
                collegeId: collegeId, // Add collegeId from bookmark
              } as Confession;
            }
            return null;
          })
          .filter((c): c is Confession => c !== null);

        setBookmarkedConfessions(fetchedConfessions);
      } catch (error) {
        console.error("Error fetching bookmarked confessions:", error);
        toast({
          title: 'Error',
          description: 'Could not fetch your bookmarked confessions.',
          variant: 'destructive',
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchCategories();
    fetchBookmarks();
  }, [user, isUserLoading, firestore, router, toast]);

  const getCategoryName = (categoryId: string) => {
    return categories.find(cat => cat.id === categoryId)?.name || 'General';
  };

  const handleRemoveBookmark = async (confessionId: string) => {
    if (!user || !firestore) return;

    try {
        // To remove a bookmark, we need to find the specific bookmark document(s)
        // that link to this confessionId and delete them.
        const bookmarksQuery = query(collection(firestore, 'users', user.uid, 'bookmarks'));
        const bookmarksSnapshot = await getDocs(bookmarksQuery);
        const batch = writeBatch(firestore);
        bookmarksSnapshot.forEach(doc => {
            if (doc.data().confessionId === confessionId) {
                batch.delete(doc.ref);
            }
        });
        await batch.commit();
        
        setBookmarkedConfessions(prev => prev.filter(c => c.id !== confessionId));
        toast({ title: 'Bookmark Removed' });
    } catch (error) {
        console.error("Error removing bookmark:", error);
        toast({ title: 'Error', description: 'Could not remove bookmark.', variant: 'destructive'});
    }
  }


  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <Button variant="ghost" onClick={() => router.back()} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" /> Back
      </Button>
      <h1 className="text-3xl font-bold mb-8">My Bookmarks</h1>
      <div className="space-y-6">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full rounded-lg" />
            <Skeleton className="h-32 w-full rounded-lg" />
          </div>
        ) : bookmarkedConfessions.length > 0 ? (
          bookmarkedConfessions.map((confession) => (
            <Card key={confession.id} className="break-inside-avoid group relative shadow-md hover:shadow-xl transition-shadow duration-300 rounded-xl">
              <CardContent className="p-6">
                <p className="text-card-foreground/90 whitespace-pre-wrap">{confession.text}</p>
                <div className="flex justify-between items-center mt-4">
                  <p className="text-xs text-muted-foreground">
                    {confession.createdAt
                      ? formatDistanceToNow(confession.createdAt.toDate(), { addSuffix: true })
                      : 'just now'}
                  </p>
                  <Badge variant="secondary">{getCategoryName(confession.categoryId)}</Badge>
                </div>
                <div className="border-t mt-4 pt-4 flex items-center justify-between text-muted-foreground">
                    <div>
                        {/* Interaction buttons can be added here if needed */}
                    </div>
                     <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10">
                                <Trash2 className="w-4 h-4" />
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                                This will permanently remove this bookmark. You can't undo this action.
                            </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleRemoveBookmark(confession.id)}>Remove</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="text-center py-16 border-2 border-dashed rounded-lg">
            <BookmarkIcon className="mx-auto h-12 w-12 text-muted-foreground" />
            <h2 className="mt-4 text-xl font-semibold">No Bookmarks Yet</h2>
            <p className="mt-2 text-muted-foreground">
              You haven't saved any confessions. Tap the bookmark icon on a confession to save it here.
            </p>
          </div>
        )}
      </div>
       {selectedConfessionForComments && (
        <CommentSheet
          confession={selectedConfessionForComments}
          collegeId={selectedConfessionForComments.collegeId}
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
