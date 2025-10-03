'use client';

import { useState, useEffect } from 'react';
import {
  collection,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  Timestamp,
  doc,
} from 'firebase/firestore';
import { useFirestore, useUser } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { Trash2 } from 'lucide-react';
import { addDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import Link from 'next/link';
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
} from '@/components/ui/alert-dialog';

interface Confession {
  id: string;
  text: string;
  createdAt: Timestamp;
  authorId: string;
}

export default function Home() {
  const [confessions, setConfessions] = useState<Confession[]>([]);
  const [newConfession, setNewConfession] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();

  useEffect(() => {
    if (!firestore) return;

    const q = query(collection(firestore, 'confessions'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(
      q,
      (querySnapshot) => {
        const confessionsData: Confession[] = [];
        querySnapshot.forEach((doc) => {
          confessionsData.push({ id: doc.id, ...doc.data() } as Confession);
        });
        setConfessions(confessionsData);
        setIsLoading(false);
      },
      (error) => {
        console.error('Error fetching confessions:', error);
        toast({
          title: 'Error',
          description: 'Could not fetch confessions.',
          variant: 'destructive',
        });
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [firestore, toast]);

  const handleDelete = async (confessionId: string) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'confessions', confessionId);
    deleteDocumentNonBlocking(docRef);
    toast({
      title: 'Success!',
      description: 'Your confession has been deleted.',
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast({
        title: 'Not logged in',
        description: 'You must be logged in to post a confession.',
        variant: 'destructive',
      });
      return;
    }
    if (newConfession.trim().length < 10) {
      toast({
        title: 'Too short!',
        description: 'Confession must be at least 10 characters long.',
        variant: 'destructive',
      });
      return;
    }
    setIsSubmitting(true);
    
    if (!firestore) return;

    try {
      await addDocumentNonBlocking(collection(firestore, 'confessions'), {
        text: newConfession,
        createdAt: serverTimestamp(),
        authorId: user.uid,
      });

      setNewConfession('');
      toast({
        title: 'Success!',
        description: 'Your confession has been posted.',
      });
    } catch (error) {
      console.error('Error adding document: ', error);
      toast({
        title: 'Error',
        description: 'Could not post your confession.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <Card className="mb-8 shadow-lg">
        <CardHeader>
          <CardTitle className="text-3xl font-bold text-center text-primary">Share Your Secret</CardTitle>
        </CardHeader>
        <CardContent>
          {user ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <Textarea
                value={newConfession}
                onChange={(e) => setNewConfession(e.target.value)}
                placeholder="I need to confess that..."
                rows={4}
                required
                className="rounded-lg"
              />
              <Button type="submit" disabled={isSubmitting} className="w-full rounded-lg bg-primary hover:bg-primary/90 text-white font-bold py-3">
                {isSubmitting ? 'Submitting...' : 'Confess Anonymously'}
              </Button>
            </form>
          ) : (
            <div className="text-center p-4 border-2 border-dashed rounded-lg">
                <p className="text-muted-foreground mb-4">Please log in or sign up to share a confession.</p>
                <div className="flex justify-center gap-4">
                    <Button asChild>
                        <Link href="/login">Login</Link>
                    </Button>
                    <Button asChild variant="secondary">
                        <Link href="/signup">Sign Up</Link>
                    </Button>
                </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="space-y-6">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Recent Confessions
        </h2>
        {isLoading || isUserLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-24 w-full rounded-lg" />
            <Skeleton className="h-24 w-full rounded-lg" />
            <Skeleton className="h-24 w-full rounded-lg" />
          </div>
        ) : confessions.length > 0 ? (
          confessions.map((confession) => (
            <Card key={confession.id} className="break-inside-avoid group relative shadow-md hover:shadow-xl transition-shadow duration-300 rounded-xl">
              <CardContent className="p-6">
                <p className="text-card-foreground/90 whitespace-pre-wrap">
                  {confession.text}
                </p>
                <p className="text-xs text-muted-foreground mt-4">
                  {confession.createdAt
                    ? formatDistanceToNow(confession.createdAt.toDate(), {
                        addSuffix: true,
                      })
                    : 'just now'}
                </p>
              </CardContent>
              {user && user.uid === confession.authorId && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute top-2 right-2 h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                      aria-label="Delete confession"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete your confession.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => handleDelete(confession.id)}>
                        Continue
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </Card>
          ))
        ) : (
          <div className="text-center py-10">
            <p className="text-muted-foreground">No confessions yet. Be the first!</p>
          </div>
        )}
      </div>
    </div>
  );
}
