
"use server";

import { z } from "zod";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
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
    return { message: "Confession submitted for review! It will appear once approved.", errors: {} };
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
}
