
"use server";

import { z } from "zod";
import { collection, addDoc, serverTimestamp, getDocs, query, where, orderBy, writeBatch, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Category, Confession } from "@/lib/types";
import { revalidatePath } from "next/cache";

const confessionSchema = z.object({
  text: z.string().min(10, "Confession must be at least 10 characters long.").max(2000, "Confession cannot exceed 2000 characters."),
  categoryId: z.string().min(1, "Please select a category."),
});

export async function submitConfession(prevState: any, formData: FormData) {
  try {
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

    await addDoc(collection(db, "confessions"), {
      text: validatedFields.data.text,
      categoryId: validatedFields.data.categoryId,
      createdAt: serverTimestamp(),
      status: "pending",
    });
    
    revalidatePath('/');
    return { message: "Confession submitted for review! It will appear once approved.", errors: {} };
  } catch (e) {
    console.error(e);
    return { ...prevState, message: "An error occurred. Please try again." };
  }
}

export async function getCategories(): Promise<Category[]> {
    try {
        const categoriesCollection = collection(db, "categories");
        const categoriesSnapshot = await getDocs(categoriesCollection);
        
        if (categoriesSnapshot.empty) {
            console.log("No categories found, seeding default categories...");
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
    } catch (error) {
        console.error("Error fetching or seeding categories: ", error);
        return [
            { id: '1', name: 'Students' }, { id: '2', name: 'Teachers' }, { id: '3', name: 'Loved Ones' },
            { id: '4', name: 'College Life' }, { id: '5', name: 'General' }
        ];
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

    } catch (error) {
        console.error("Error fetching confessions: ", error);
        return {};
    }
}
