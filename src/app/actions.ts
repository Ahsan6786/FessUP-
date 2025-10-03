
"use server";

import { z } from "zod";
import { collection, addDoc, serverTimestamp, getDocs, query, where, orderBy, writeBatch, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Category, Confession } from "@/lib/types";
import { revalidatePath } from "next/cache";
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError } from "@/firebase/errors";

const confessionSchema = z.object({
  text: z.string().min(10, "Confession must be at least 10 characters long.").max(2000, "Confession cannot exceed 2000 characters."),
  categoryId: z.string().min(1, "Please select a category."),
});

export async function submitConfession(prevState: any, formData: FormData) {
  const validatedFields = confessionSchema.safeParse({
    text: formData.get("text"),
    categoryId: formData.get("categoryId"),
  });

  if (!validatedFields.success) {
    return {
      message: 'Validation failed. Please check your input.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  const confessionData = {
    text: validatedFields.data.text,
    categoryId: validatedFields.data.categoryId,
    createdAt: serverTimestamp(),
    status: "pending",
  };

  try {
    const collectionRef = collection(db, "confessions");
    await addDoc(collectionRef, confessionData);
    revalidatePath('/');
  } catch (serverError: any) {
      const permissionError = new FirestorePermissionError({
        path: 'confessions',
        operation: 'create',
        requestResourceData: confessionData,
      });
      errorEmitter.emit('permission-error', permissionError);
      // Re-throw to inform the user of the failure while debugging
      throw permissionError;
  }
  
  return { message: "Confession submitted for review! It will appear once approved.", errors: {} };
}

export async function getCategories(): Promise<Category[]> {
    const categoriesCollection = collection(db, "categories");
    try {
        const categoriesSnapshot = await getDocs(categoriesCollection);
        
        if (categoriesSnapshot.empty) {
            const batch = writeBatch(db);
            const defaultCategories = [
                { name: 'Students' },
                { name: 'Teachers' },
                { name: 'Loved Ones' },
                { name: 'College Life' },
                { name: 'General' }
            ];
            defaultCategories.forEach(cat => {
                const docRef = doc(collection(db, "categories"));
                batch.set(docRef, cat);
            });
            
            await batch.commit();
            
            const newSnapshot = await getDocs(categoriesCollection);
            return newSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category));
        }
        return categoriesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category));
    } catch (error: any) {
        const operation = error.message.includes('commit') ? 'create' : 'list';
        const permissionError = new FirestorePermissionError({
            path: 'categories',
            operation: operation
        });
        errorEmitter.emit('permission-error', permissionError);
        throw permissionError;
    }
}

export async function getGroupedConfessions(): Promise<Record<string, { category: Category, confessions: Confession[] }>> {
    try {
        const categories = await getCategories();
        const confessionsQuery = query(
            collection(db, "confessions"),
            where("status", "==", "approved"),
            orderBy("createdAt", "desc")
        );
        const confessionsSnapshot = await getDocs(confessionsQuery);
        const confessions = confessionsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Confession));

        const grouped: Record<string, { category: Category, confessions: Confession[] }> = {};

        for (const category of categories) {
            grouped[category.id] = {
                category,
                confessions: []
            };
        }

        for (const confession of confessions) {
            if (grouped[confession.categoryId]) {
                grouped[confession.categoryId].confessions.push(confession);
            }
        }
        
        return Object.fromEntries(
            Object.entries(grouped).filter(([_, value]) => value.confessions.length > 0)
        );

    } catch (error: any) {
        // If the error came from getCategories, it's already been handled.
        if (error instanceof FirestorePermissionError) {
            throw error;
        }

        const permissionError = new FirestorePermissionError({
           path: 'confessions',
           operation: 'list'
        });
        errorEmitter.emit('permission-error', permissionError);
        throw permissionError;
    }
}
