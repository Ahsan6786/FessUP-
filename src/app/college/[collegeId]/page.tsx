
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
  doc,
  addDoc,
  deleteDoc,
} from 'firebase/firestore';
import { useFirestore, useUser } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';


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
  const [activeTab, setActiveTab] = useState('all');
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const router = useRouter();

   useEffect(() => {
    const storedCollege = localStorage.getItem('selectedCollege');
    if (!storedCollege || storedCollege !== collegeId) {
      // If no college is stored, or it doesn't match the URL, redirect to selection
      localStorage.removeItem('selectedCollege');
      router.push('/');
    }
  }, [collegeId, router]);

  useEffect(() => {
    if (!firestore) return;

    setAreCategoriesLoading(true);
    // Fetch categories from the top-level 'categories' collection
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
          description: 'Could not fetch categories. They may need to be created in the database.',
          variant: 'destructive',
        });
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
  }, [firestore, toast, collegeId]);

  const handleDelete = async (confessionId: string) => {
    if (!firestore || !user || !collegeId) return;

    const confessionToDelete = confessions.find(c => c.id === confessionId);
    if (confessionToDelete?.authorId !== user.uid) {
      toast({ title: "Error", description: "You can only delete your own confessions.", variant: "destructive" });
      return;
    }

    try {
      const docRef = doc(firestore, 'colleges', collegeId, 'confessions', confessionId);
      await deleteDoc(docRef);
      toast({
        title: 'Success!',
        description: 'Your confession has been deleted.',
      });
    } catch(error) {
       toast({
        title: 'Error deleting confession',
        description: (error as Error).message,
        variant: 'destructive',
      });
    }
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

    if (!firestore || !collegeId) return;

    try {
        await addDoc(collection(firestore, 'colleges', collegeId, 'confessions'), {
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
    } catch(error) {
       toast({
        title: 'Error posting confession',
        description: (error as Error).message,
        variant: 'destructive',
      });
    } finally {
        setIsSubmitting(false);
    }
  };

  const getCategoryName = (categoryId: string) => {
    return categories.find(cat => cat.id === categoryId)?.name || 'General';
  }

  const filteredConfessions = useMemo(() => {
    if (activeTab === 'all') {
      return confessions;
    }
    return confessions.filter(c => c.categoryId === activeTab);
  }, [activeTab, confessions]);

  const noCategoriesExist = !areCategoriesLoading && categories.length === 0;

  if (isUserLoading) {
    return (
       <div className="container mx-auto max-w-2xl px-4 py-8 space-y-8">
          <Skeleton className="h-48 w-full rounded-lg" />
          <Skeleton className="h-10 w-full" />
          <div className="space-y-4">
            <Skeleton className="h-24 w-full rounded-lg" />
            <Skeleton className="h-24 w-full rounded-lg" />
            <Skeleton className="h-24 w-full rounded-lg" />
          </div>
       </div>
    )
  }

  if (!user) {
      return (
      <div className="container flex items-center justify-center py-12 text-center">
          <Card className="w-full max-w-sm">
            <CardHeader>
                <CardTitle>Please Login</CardTitle>
                <CardDescription>You need to be logged in to view or post confessions.</CardDescription>
            </CardHeader>
            <CardContent>
                 <Button asChild>
                  <Link href="/login">Login</Link>
                </Button>
            </CardContent>
          </Card>
      </div>
      )
  }


  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <Card className="mb-8 shadow-lg">
        <CardHeader>
          <CardTitle className="text-3xl font-bold text-center text-primary">Share Your Secret</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Select onValueChange={setSelectedCategory} value={selectedCategory} disabled={noCategoriesExist || areCategoriesLoading}>
                <SelectTrigger id="category">
                  <SelectValue placeholder={areCategoriesLoading ? "Loading categories..." : (noCategoriesExist ? "No categories available" : "Select a category")} />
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
                <p className="text-xs text-muted-foreground">No categories found. They may need to be created in the database.</p>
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
        </CardContent>
      </Card>
      
      <div className="space-y-6">
        <h2 className="text-2xl font-bold tracking-tight text-foreground mb-4">
          Recent Confessions
        </h2>

        {areCategoriesLoading ? (
           <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-1 sm:grid-cols-2 md:grid-cols-4 h-auto">
              <TabsTrigger value="all">All</TabsTrigger>
              {categories.map((category) => (
                <TabsTrigger key={category.id} value={category.id}>
                  {category.name}
                </TabsTrigger>
              ))}
            </TabsList>

             <TabsContent value={activeTab} className="mt-6 space-y-6">
                 {isLoading ? (
                    <div className="space-y-4">
                      <Skeleton className="h-24 w-full rounded-lg" />
                      <Skeleton className="h-24 w-full rounded-lg" />
                      <Skeleton className="h-24 w-full rounded-lg" />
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
                                  This action cannot be undone. This will permanently delete your confession.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDelete(confession.id)}>
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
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
    </div>
  );
}
