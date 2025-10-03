
"use client";

import { useActionState, useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';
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
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? 'Submitting...' : 'Confess Anonymously'}
    </Button>
  );
}

export function ConfessionForm({ categories, onFormSubmit }: { categories: Category[]; onFormSubmit: () => void }) {
  const [state, formAction] = useActionState(submitConfession, initialState);
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.message) {
      if (Object.keys(state.errors ?? {}).length === 0) {
        toast({
          title: "Success!",
          description: state.message,
        });
        onFormSubmit();
        formRef.current?.reset();
      } else {
        toast({
          title: "Oops!",
          description: state.message,
          variant: "destructive",
        });
      }
    }
  }, [state, toast, onFormSubmit]);

  return (
    <form ref={formRef} action={formAction} className="grid gap-4 py-4">
      <div className="grid gap-2">
        <Label htmlFor="text">Your Confession</Label>
        <Textarea
          id="text"
          name="text"
          placeholder="I need to confess that..."
          rows={5}
          required
        />
        {state?.errors?.text && <p className="text-sm font-medium text-destructive">{state.errors.text[0]}</p>}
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
        {state?.errors?.categoryId && <p className="text-sm font-medium text-destructive">{state.errors.categoryId[0]}</p>}
      </div>
      <SubmitButton />
    </form>
  );
}
