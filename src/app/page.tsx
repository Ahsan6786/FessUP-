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
  getDocs,
  writeBatch,
} from 'firebase/firestore';
import { useFirestore, useUser, addDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { Trash2 } from 'lucide-react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';

interface Confession {
  id: string;
  text: string;
  createdAt: Timestamp;
  authorId: string;
  categoryId: string;
}

interface Category {
  id: string;
  name: string;
}

export default function Home() {
  const [confessions, setConfessions] = useState<Confession[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [newConfession, setNewConfession] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [areCategoriesLoading, setAreCategoriesLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();

  useEffect(() => {
    if (!firestore) return;

    const seedCategories = async () => {
      const categoriesCollection = collection(firestore, 'categories');
      const snapshot = await getDocs(categoriesCollection);
      if (snapshot.empty) {
        console.log('No categories found. Seeding default categories...');
        const batch = writeBatch(firestore);
        const defaultCategories = [
          { name: 'General', description: 'Confessions that don\'t fit other categories.' },
          { name: 'Students', description: 'Confessions from or about students.' },
          { name: 'Teachers', description: 'Confessions from or about teachers.' },
          { name: 'Loved Ones', description: 'Confessions about partners, crushes, and loved ones.' }
        ];
        defaultCategories.forEach(category => {
          const docRef = doc(categoriesCollection);
          batch.set(docRef, { ...category, createdAt: serverTimestamp() });
        });
        try {
          await batch.commit();
          toast({ title: 'Success', description: 'Default categories have been created.' });
        } catch (error) {
          console.error('Error seeding categories:', error);
          toast({
            title: 'Error',
            description: 'Could not automatically create categories. An admin may need to create them manually.',
            variant: 'destructive',
          });
        }
      }
    };
    
    seedCategories();

    setAreCategoriesLoading(true);
    const categoriesQuery = query(collection(firestore, 'categories'), orderBy('name', 'asc'));
    const unsubscribeCategories = onSnapshot(categoriesQuery,
      (snapshot) => {
        const categoriesData: Category[] = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category));
        setCategories(categoriesData);
        setAreCategoriesLoading(false);
      },
      (error) => {
        console.error('Error fetching categories:', error);
        toast({
          title: 'Error',
          description: 'Could not fetch categories. Please ensure they are created in the database.',
          variant: 'destructive',
        });
        setAreCategoriesLoading(false);
      }
    );

    setIsLoading(true);
    const confessionsQuery = query(collection(firestore, 'confessions'), orderBy('createdAt', 'desc'));
    const unsubscribeConfessions = onSnapshot(
      confessionsQuery,
      (querySnapshot) => {
        const confessionsData: Confession[] = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Confession));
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

    return () => {
      unsubscribeCategories();
      unsubscribeConfessions();
    };
  }, [firestore, toast]);

  const handleDelete = async (confessionId: string) => {
    if (!firestore || !user) return;

    const confessionToDelete = confessions.find(c => c.id === confessionId);
    if (confessionToDelete?.authorId !== user.uid) {
      toast({ title: "Error", description: "You can only delete your own confessions.", variant: "destructive" });
      return;
    }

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
    if (!selectedCategory) {
      toast({
        title: 'No category selected',
        description: 'Please select a category for your confession.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);

    if (!firestore) return;

    try {
      addDocumentNonBlocking(collection(firestore, 'confessions'), {
        text: newConfession,
        createdAt: serverTimestamp(),
        authorId: user.uid,
        categoryId: selectedCategory,
      });

      setNewConfession('');
      setSelectedCategory('');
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

  const getCategoryName = (categoryId: string) => {
    return categories.find(cat => cat.id === categoryId)?.name || 'General';
  }

  const noCategoriesExist = !areCategoriesLoading && categories.length === 0;

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <Card className="mb-8 shadow-lg">
        <CardHeader>
          <CardTitle className="text-3xl font-bold text-center text-primary">Share Your Secret</CardTitle>
        </CardHeader>
        <CardContent>
          {user ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Select onValueChange={setSelectedCategory} value={selectedCategory} disabled={noCategoriesExist || areCategoriesLoading}>
                  <SelectTrigger id="category">
                    <SelectValue placeholder={areCategoriesLoading ? "Loading categories..." : "Select a category"} />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {noCategoriesExist && (
                  <p className="text-xs text-muted-foreground">No categories found. An admin needs to create them in the database.</p>
                )}
              </div>
              <Textarea
                value={newConfession}
                onChange={(e) => setNewConfession(e.target.value)}
                placeholder="I need to confess that..."
                rows={4}
                required
                className="rounded-lg"
              />
              <Button type="submit" disabled={isSubmitting || noCategoriesExist} className="w-full rounded-lg bg-primary hover:bg-primary/90 text-white font-bold py-3">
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
                <div className="flex justify-between items-center mt-4">
                  <p className="text-xs text-muted-foreground">
                    {confession.createdAt
                      ? formatDistanceToNow(confession.createdAt.toDate(), {
                        addSuffix: true,
                      })
                      : 'just now'}
                  </p>
                  <Badge variant="secondary">{getCategoryName(confession.categoryId)}</Badge>
                </div>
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
                        This action cannot be undone. This will permanently delete your confession. Do you really want to delete it?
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
