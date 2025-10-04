
'use client';

import { useState, useEffect } from 'react';
import { useFirestore, useUser } from '@/firebase';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, Timestamp, doc, runTransaction, increment } from 'firebase/firestore';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from './ui/scroll-area';

interface Confession {
  id: string;
  text: string;
}

interface Comment {
  id: string;
  text: string;
  createdAt: Timestamp;
  authorId: string;
}

interface CommentSheetProps {
  confession: Confession;
  collegeId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const viewedConfessions = new Set<string>();

export function CommentSheet({ confession, collegeId, open, onOpenChange }: CommentSheetProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();

  useEffect(() => {
    if (!firestore || !collegeId || !confession.id) return;

    if (open && !viewedConfessions.has(confession.id)) {
        const confessionRef = doc(firestore, 'colleges', collegeId, 'confessions', confession.id);
        runTransaction(firestore, async (transaction) => {
            transaction.update(confessionRef, { viewCount: increment(1) });
        }).then(() => {
            viewedConfessions.add(confession.id);
        }).catch(err => console.error("Failed to increment view count", err));
    }


    setIsLoading(true);
    const commentsQuery = query(
      collection(firestore, 'colleges', collegeId, 'confessions', confession.id, 'comments'),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(
      commentsQuery,
      (snapshot) => {
        const commentsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Comment));
        setComments(commentsData);
        setIsLoading(false);
      },
      (error) => {
        console.error('Error fetching comments:', error);
        toast({ title: 'Error', description: 'Could not fetch comments.', variant: 'destructive' });
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [firestore, collegeId, confession.id, toast, open]);

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast({ title: 'Not logged in', description: 'You must be logged in to comment.', variant: 'destructive' });
      return;
    }
    if (newComment.trim().length === 0) {
      toast({ title: 'Empty comment', description: 'Comment cannot be empty.', variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);
    if (!firestore) return;
    
    const confessionRef = doc(firestore, 'colleges', collegeId, 'confessions', confession.id);
    const commentsColRef = collection(confessionRef, 'comments');

    try {
        await runTransaction(firestore, async (transaction) => {
             // Add the new comment
            transaction.set(doc(commentsColRef), {
                text: newComment,
                authorId: user.uid,
                createdAt: serverTimestamp(),
            });
            // Update the comment count on the confession
            transaction.update(confessionRef, { commentCount: increment(1) });
        });
      setNewComment('');
    } catch (error) {
      console.error('Error adding comment:', error);
      toast({ title: 'Error', description: 'Could not post your comment.', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex flex-col">
        <SheetHeader>
          <SheetTitle>Comments</SheetTitle>
          <SheetDescription className="line-clamp-3">{confession.text}</SheetDescription>
        </SheetHeader>
        <ScrollArea className="flex-1 pr-4 -mr-6">
          <div className="space-y-4 py-4">
            {isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : comments.length > 0 ? (
              comments.map((comment) => (
                <div key={comment.id} className="rounded-lg border bg-card p-3 text-sm">
                  <p className="whitespace-pre-wrap">{comment.text}</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {comment.createdAt ? formatDistanceToNow(comment.createdAt.toDate(), { addSuffix: true }) : 'just now'}
                  </p>
                </div>
              ))
            ) : (
              <div className="text-center text-muted-foreground py-10">
                <p>No comments yet. Be the first!</p>
              </div>
            )}
          </div>
        </ScrollArea>
        <SheetFooter>
          {user ? (
            <form onSubmit={handleCommentSubmit} className="flex w-full items-start gap-2 pt-4">
              <Textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Add a comment..."
                rows={2}
                disabled={isSubmitting}
              />
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? '...' : 'Post'}
              </Button>
            </form>
          ) : (
            <p className="text-sm text-muted-foreground text-center w-full pt-4">Please log in to comment.</p>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
