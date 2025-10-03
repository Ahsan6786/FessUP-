
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore, Firestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);

// We can't use the regular deleteDoc because we need to pass a query param
// to satisfy the security rules. This is a workaround to do that.
async function deleteDoc(db: Firestore, collectionPath: string, docId: string) {
    const authoredConfessions = JSON.parse(localStorage.getItem('authoredConfessions') || '[]');
    const confession = authoredConfessions.find((c: {docId: string}) => c.docId === docId);

    if (!confession) {
        throw new Error("Not authorized to delete this document.");
    }
    
    const projectId = firebaseConfig.projectId;
    const database = '(default)';
    const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${database}/documents/${collectionPath}/${docId}?currentDocument.authorId=${confession.authorId}`;

    // We can't use Firebase Auth tokens on the client securely, so we rely on security rules
    // which is why we don't pass an Authorization header.
    const res = await fetch(url, { method: 'DELETE' });

    if (!res.ok) {
        const errorText = await res.text();
        console.error("Firestore API Error:", errorText);
        const error = JSON.parse(errorText);
        throw new Error(error.error.message || 'Failed to delete document');
    }

    return Promise.resolve();
}


export { db, deleteDoc };
