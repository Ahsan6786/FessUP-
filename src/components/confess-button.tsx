
"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { ConfessionForm } from './confession-form';
import { useCategories } from '@/hooks/use-firestore';
import { PenSquare } from 'lucide-react';
import { Skeleton } from './ui/skeleton';

export function ConfessButton() {
  const [open, setOpen] = useState(false);
  const { data: categories, isLoading } = useCategories({ fetchOnMount: open });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <PenSquare className="mr-2 h-4 w-4" />
          Write a Confession
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Share Your Secret</DialogTitle>
          <DialogDescription>
            Your confession is completely anonymous. It will be reviewed before publishing.
          </DialogDescription>
        </DialogHeader>
        {isLoading || !categories ? (
          <div className="space-y-4 py-4">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : (
          <ConfessionForm categories={categories} onFormSubmit={() => setOpen(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}
