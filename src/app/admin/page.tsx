
'use client';

import { useUser } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function AdminPage() {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    const router = useRouter();
    const [isAuthorized, setIsAuthorized] = useState(false);
    const [isCheckingAuth, setIsCheckingAuth] = useState(true);

    useEffect(() => {
        const checkAdmin = async () => {
            if (isUserLoading || !firestore) return;
            if (!user) {
                router.push('/login?admin=true');
                return;
            }

            const userDocRef = doc(firestore, 'users', user.uid);
            const userDocSnap = await getDoc(userDocRef);

            if (userDocSnap.exists() && userDocSnap.data().role === 'admin') {
                setIsAuthorized(true);
            } else {
                router.push('/');
            }
            setIsCheckingAuth(false);
        };
        checkAdmin();
    }, [user, isUserLoading, firestore, router]);

    if (isCheckingAuth) {
        return (
            <div className="container mx-auto max-w-4xl px-4 py-12">
                <Skeleton className="h-48 w-full" />
            </div>
        )
    }

    if (!isAuthorized) {
        return null; // or a redirect component
    }

    return (
        <div className="container mx-auto max-w-4xl px-4 py-12">
            <Card>
                <CardHeader>
                    <CardTitle>Admin Page</CardTitle>
                </CardHeader>
                <CardContent>
                    <p>This page is currently in progress.</p>
                </CardContent>
            </Card>
        </div>
    );
}

    