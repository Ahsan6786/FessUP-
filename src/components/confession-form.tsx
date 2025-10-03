
"use client";

import { useRef } from 'react';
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
import { useActionState } from 'react';

const initialState = {
  message: '',
  errors: {},
};

export function ConfessionForm({ categories, onFormSubmit }: { categories: Category[]; onFormSubmit: () => void }) {
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  
  const [state, formAction, isPending] = useActionState(async (prevState: any, formData: FormData) => {
    const result = await submitConfession(prevState, formData);
     if (result.message) {
        if (Object.keys(result.errors ?? {}).length === 0) {
          toast({
            title: "Success!",
            description: result.message,
          });
          onFormSubmit();
          formRef.current?.reset();
        } else {
          toast({
            title: "Oops!",
            description: result.message,
            variant: "destructive",
          });
        }
      }
      return result;
  }, initialState);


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
        {state.errors?.text && <p className="text-sm font-medium text-destructive">{state.errors.text[0]}</p>}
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
        {state.errors?.categoryId && <p className="text-sm font-medium text-destructive">{state.errors.categoryId[0]}</p>}
      </div>
      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? 'Submitting...' : 'Confess Anonymously'}
      </Button>
    </form>
  );
}
