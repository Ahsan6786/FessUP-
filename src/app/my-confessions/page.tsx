
'use client';

import { useState, useEffect } from 'react';
import { useFirestore, useUser } from '@/firebase';
import {
  collection,
  query,
  getDocs,
  where,
  Timestamp,
  orderBy,
  doc,
  getDoc,
} from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDistanceToNow } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heart, MessageCircle, ArrowLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { CommentSheet } from '@/components/CommentSheet';

interface Confession {
  id: string;
  text: string;
  createdAt: Timestamp;
  authorId: string;
  categoryId: string;
  likeCount?: number;
  commentCount?: number;
  collegeId: string;
}

interface Category {
  id: string;
  name: string;
}

export default function MyConfessionsPage() {
  const [myConfessions, setMyConfessions] = useState<Confession[]>([]);
  const [totalStats, setTotalStats] = useState({ likes: 0, comments: 0 });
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
    if (!firestore) return;

    const fetchCategories = async () => {
      const categoriesQuery = query(collection(firestore, 'categories'));
      const categoriesSnapshot = await getDocs(categoriesQuery);
      setCategories(categoriesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category)));
    };

    const fetchMyConfessions = async () => {
      setIsLoading(true);
      try {
        const userDocRef = doc(firestore, 'users', user.uid);
        const userDocSnap = await getDoc(userDocRef);

        if (!userDocSnap.exists()) {
            setIsLoading(false);
            return;
        }

        const userCollegeId = userDocSnap.data().collegeId;
        if (!userCollegeId) {
             setIsLoading(false);
             return;
        }

        const confessionsQuery = query(
          collection(firestore, 'colleges', userCollegeId, 'confessions'),
          where('authorId', '==', user.uid)
        );

        const confessionsSnapshot = await getDocs(confessionsQuery);
        const fetchedConfessions: Confession[] = confessionsSnapshot.docs.map(doc => ({
          id: doc.id,
          collegeId: userCollegeId,
          ...doc.data()
        } as Confession));

        // Sort on the client to avoid composite index requirement
        fetchedConfessions.sort((a, b) => {
            const dateA = a.createdAt?.toDate()?.getTime() || 0;
            const dateB = b.createdAt?.toDate()?.getTime() || 0;
            return dateB - dateA;
        });

        // Calculate total stats
        const totals = fetchedConfessions.reduce(
            (acc, confession) => {
              acc.likes += confession.likeCount || 0;
              acc.comments += confession.commentCount || 0;
              return acc;
            },
            { likes: 0, comments: 0 }
          );
        setTotalStats(totals);
        setMyConfessions(fetchedConfessions);

      } catch (error) {
        console.error("Error fetching my confessions:", error);
        toast({
          title: 'Error',
          description: 'Could not fetch your confessions.',
          variant: 'destructive',
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchCategories();
    fetchMyConfessions();
  }, [user, isUserLoading, firestore, router, toast]);

  const getCategoryName = (categoryId: string) => {
    return categories.find(cat => cat.id === categoryId)?.name || 'General';
  };

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <Button variant="ghost" onClick={() => router.back()} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" /> Back
      </Button>
      <h1 className="text-3xl font-bold mb-6">My Confessions</h1>

      <Card className="mb-8">
        <CardHeader>
            <CardTitle className="text-lg">Your Stats</CardTitle>
        </CardHeader>
        <CardContent>
            {isLoading ? (
                <div className="flex gap-8">
                    <Skeleton className="h-8 w-24" />
                    <Skeleton className="h-8 w-24" />
                </div>
            ) : (
                <div className="flex items-center gap-8 text-lg">
                    <div className="flex items-center gap-2">
                        <Heart className="w-5 h-5 text-destructive" />
                        <span className="font-bold">{totalStats.likes}</span>
                        <span className="text-muted-foreground">Likes</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <MessageCircle className="w-5 h-5 text-primary" />
                        <span className="font-bold">{totalStats.comments}</span>
                        <span className="text-muted-foreground">Comments</span>
                    </div>
                </div>
            )}
        </CardContent>
      </Card>


      <div className="space-y-6">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full rounded-lg" />
            <Skeleton className="h-32 w-full rounded-lg" />
          </div>
        ) : myConfessions.length > 0 ? (
          myConfessions.map((confession) => (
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
                <div className="border-t mt-4 pt-4 flex items-center justify-start gap-6 text-muted-foreground">
                    <div className="flex items-center gap-2">
                        <Heart className="w-4 h-4 text-destructive" />
                        <span>{confession.likeCount || 0} Likes</span>
                    </div>
                     <div className="flex items-center gap-2">
                        <MessageCircle className="w-4 h-4 text-primary" />
                        <span>{confession.commentCount || 0} Comments</span>
                    </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="text-center py-16 border-2 border-dashed rounded-lg">
            <h2 className="mt-4 text-xl font-semibold">You Haven't Confessed Yet</h2>
            <p className="mt-2 text-muted-foreground">
              Your posted confessions will appear here.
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
