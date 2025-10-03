
"use client";

import { useState, useTransition, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { submitConfession } from '@/app/actions';
import type { Category } from '@/lib/types';
import { Label } from './ui/label';

const initialState = {
  message: '',
  errors: {},
};

function SubmitButton() {
  const [isPending, startTransition] = useTransition();
  return (
    <Button type="submit" className="w-full" disabled={isPending}>
      {isPending ? 'Submitting...' : 'Confess Anonymously'}
    </Button>
  );
}

export function ConfessionForm({ categories, onFormSubmit }: { categories: Category[]; onFormSubmit: () => void }) {
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const [isPending, startTransition] = useTransition();
  const [errors, setErrors] = useState<any>({});

  const handleSubmit = async (formData: FormData) => {
    startTransition(async () => {
      const result = await submitConfession(null, formData);
      if (result.message) {
        if (Object.keys(result.errors ?? {}).length === 0) {
          toast({
            title: "Success!",
            description: result.message,
          });
          onFormSubmit();
          formRef.current?.reset();
          setErrors({});
        } else {
          toast({
            title: "Oops!",
            description: result.message,
            variant: "destructive",
          });
          setErrors(result.errors);
        }
      }
    });
  };

  return (
    <form ref={formRef} action={handleSubmit} className="grid gap-4 py-4">
      <div className="grid gap-2">
        <Label htmlFor="text">Your Confession</Label>
        <Textarea
          id="text"
          name="text"
          placeholder="I need to confess that..."
          rows={5}
          required
        />
        {errors?.text && <p className="text-sm font-medium text-destructive">{errors.text[0]}</p>}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="categoryId">Category</Label>
        <Select name="categoryId" required>
          <SelectTrigger id="categoryId">
            <SelectValue placeholder="Select a category" />
          </SelectTrigger>
          <SelectContent>
            {categories.map((category) => (
              <SelectItem key={category.id} value={category.id}>
                {category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors?.categoryId && <p className="text-sm font-medium text-destructive">{errors.categoryId[0]}</p>}
      </div>
      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? 'Submitting...' : 'Confess Anonymously'}
      </Button>
    </form>
  );
}
