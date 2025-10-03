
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
import { Plus } from 'lucide-react';


interface Confession {
  id: string;
  text: string;
  createdAt: Timestamp;
  authorId: string;
  categoryId: string;
  status?: string;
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
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (isUserLoading || !firestore) return;

    if (!user) {
        // If user is not logged in, redirect them away from any college page.
        router.push('/');
        return;
    }

    const checkUserCollege = async () => {
        const userDocRef = doc(firestore, 'users', user.uid);
        const userDocSnap = await getDoc(userDocRef);

        if (userDocSnap.exists()) {
            const userData = userDocSnap.data();
            if (userData.collegeId && userData.collegeId !== collegeId) {
                // If user has a collegeId and it doesn't match the URL, redirect them.
                toast({
                    title: 'Redirecting...',
                    description: `You can only view confessions for your registered college.`,
                });
                router.push(`/college/${userData.collegeId}`);
            } else if (!userData.collegeId) {
                // This case is unlikely if signup is done correctly, but as a fallback.
                router.push('/');
            }
        } else {
            // If user document doesn't exist, they shouldn't be here.
            router.push('/');
        }
    };

    checkUserCollege();
  }, [user, isUserLoading, firestore, collegeId, router, toast]);

  useEffect(() => {
    if (!firestore) return;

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
        setConfessions(confessionsData.filter(c => c.status === 'approved'));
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
        status: 'approved',
      });

      setNewConfession('');
      setSelectedCategory('');
      setIsFormOpen(false); // Close dialog on success
      toast({
        title: 'Published!',
        description: 'Your confession is now live!',
      });
    } catch(error) {
       console.error("Error posting confession:", error);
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

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <div className="mb-8 flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Recent Confessions
        </h2>
        {isUserLoading ? (
            <Skeleton className="h-10 w-40 rounded-lg" />
        ) : user ? (
          <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
            <DialogTrigger asChild>
                <Button>
                    <Plus className="mr-2 h-4 w-4" /> New Confession
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                 <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>Share Your Secret</DialogTitle>
                        <DialogDescription>
                            Your confession will be posted anonymously. Make it count.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="space-y-2">
                          <Label htmlFor="category" className="text-left">
                            Category
                          </Label>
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
                            className="rounded-lg"
                          />
                        </div>
                    </div>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button type="button" variant="secondary">Cancel</Button>
                        </DialogClose>
                        <Button type="submit" disabled={isSubmitting || noCategoriesExist}>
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
