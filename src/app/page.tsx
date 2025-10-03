'use client';

import { useState, useEffect } from 'react';
import {
  collection,
  addDoc,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  Timestamp,
  deleteDoc,
  doc,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { Trash2 } from 'lucide-react';

interface Confession {
  id: string;
  text: string;
  createdAt: Timestamp;
  authorId: string; // Secret ID for deletion
}

interface AuthoredConfession {
  docId: string;
  authorId: string;
}

const AUTHORED_CONFESSIONS_KEY = 'authoredConfessions';

export default function Home() {
  const [confessions, setConfessions] = useState<Confession[]>([]);
  const [newConfession, setNewConfession] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authoredConfessions, setAuthoredConfessions] = useState<AuthoredConfession[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    // Load authored confessions from localStorage on component mount
    try {
      const stored = localStorage.getItem(AUTHORED_CONFESSIONS_KEY);
      if (stored) {
        setAuthoredConfessions(JSON.parse(stored));
      }
    } catch (error) {
      console.error("Could not parse authored confessions from localStorage", error);
    }

    const q = query(collection(db, 'confessions'), orderBy('createdAt', 'desc'));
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
  }, [toast]);

  const canDelete = (confessionId: string) => {
    return authoredConfessions.some(c => c.docId === confessionId);
  }

  const handleDelete = async (confessionId: string) => {
    if (!canDelete(confessionId)) {
        toast({
            title: 'Error',
            description: 'You are not authorized to delete this confession.',
            variant: 'destructive',
        });
        return;
    }

    try {
        await deleteDoc(doc(db, 'confessions', confessionId));
        
        // Remove from local storage
        const updatedAuthored = authoredConfessions.filter(c => c.docId !== confessionId);
        localStorage.setItem(AUTHORED_CONFESSIONS_KEY, JSON.stringify(updatedAuthored));
        setAuthoredConfessions(updatedAuthored);

        toast({
            title: 'Success!',
            description: 'Your confession has been deleted.',
        });
    } catch (error) {
        console.error('Error deleting document: ', error);
        toast({
            title: 'Error',
            description: 'Could not delete your confession. Check security rules.',
            variant: 'destructive',
        });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newConfession.trim().length < 10) {
      toast({
        title: 'Too short!',
        description: 'Confession must be at least 10 characters long.',
        variant: 'destructive',
      });
      return;
    }
    setIsSubmitting(true);
    try {
      // Generate a secret authorId for the new confession
      const authorId = crypto.randomUUID();

      const docRef = await addDoc(collection(db, 'confessions'), {
        text: newConfession,
        createdAt: serverTimestamp(),
        authorId: authorId,
      });

      // Store the secret in localStorage
      const currentAuthored = authoredConfessions;
      const newAuthored = [...currentAuthored, { docId: docRef.id, authorId }];
      localStorage.setItem(AUTHORED_CONFESSIONS_KEY, JSON.stringify(newAuthored));
      setAuthoredConfessions(newAuthored);
      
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
    <main className="container mx-auto max-w-2xl px-4 py-8">
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Share Your Secret</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Textarea
              value={newConfession}
              onChange={(e) => setNewConfession(e.target.value)}
              placeholder="I need to confess that..."
              rows={4}
              required
            />
            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? 'Submitting...' : 'Confess Anonymously'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-6">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Recent Confessions
        </h2>
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : confessions.length > 0 ? (
          confessions.map((confession) => (
            <Card key={confession.id} className="break-inside-avoid group relative">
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
              {canDelete(confession.id) && (
                 <Button
                    variant="ghost"
                    size="icon"
                    className="absolute top-2 right-2 h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => handleDelete(confession.id)}
                    aria-label="Delete confession"
                  >
                    <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </Card>
          ))
        ) : (
          <div className="text-center py-10">
            <p className="text-muted-foreground">No confessions yet. Be the first!</p>
          </div>
        )}
      </div>
    </main>
  );
}
