
'use client';

import { useUser } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { doc, getDoc, collection, query, updateDoc, increment } from 'firebase/firestore';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import type { User as AppUser } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';


export default function AdminPage() {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    const router = useRouter();
    const { toast } = useToast();
    const [isAuthorized, setIsAuthorized] = useState(false);
    const [isCheckingAuth, setIsCheckingAuth] = useState(true);
    const [tokenAmounts, setTokenAmounts] = useState<Record<string, number>>({});

    const usersQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'users'));
    }, [firestore]);

    const { data: users, isLoading: areUsersLoading } = useCollection<AppUser>(usersQuery);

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
    
    const handleAddTokens = async (userId: string) => {
        if (!firestore) return;
        const amount = tokenAmounts[userId];
        if (!amount || amount <= 0) {
            toast({
                title: "Invalid Amount",
                description: "Please enter a positive number of tokens.",
                variant: "destructive",
            });
            return;
        }

        const userDocRef = doc(firestore, 'users', userId);
        const updatePayload = {
            tokens: increment(amount),
            totalTokensEarned: increment(amount),
        };

        try {
            await updateDoc(userDocRef, updatePayload);
            toast({
                title: "Tokens Added",
                description: `Successfully added ${amount} tokens to the user.`,
            });
            setTokenAmounts(prev => ({ ...prev, [userId]: 0 }));
        } catch (error) {
            const permissionError = new FirestorePermissionError({
                path: userDocRef.path,
                operation: 'update',
                requestResourceData: updatePayload,
            });
            errorEmitter.emit('permission-error', permissionError);
        }
    };

    const handleTokenAmountChange = (userId: string, value: string) => {
        const amount = parseInt(value, 10);
        setTokenAmounts(prev => ({
            ...prev,
            [userId]: isNaN(amount) ? 0 : amount,
        }));
    };

    if (isCheckingAuth) {
        return (
            <div className="container mx-auto max-w-4xl px-4 py-12">
                <Skeleton className="h-48 w-full" />
            </div>
        )
    }

    if (!isAuthorized) {
        return null;
    }

    return (
        <div className="container mx-auto max-w-4xl px-4 py-12">
            <Card>
                <CardHeader>
                    <CardTitle>Admin Dashboard</CardTitle>
                    <CardDescription>Manage users and their token balances.</CardDescription>
                </CardHeader>
                <CardContent>
                    {areUsersLoading ? (
                         <div className="space-y-2">
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Email</TableHead>
                                    <TableHead className="text-center">Current Tokens</TableHead>
                                    <TableHead className="text-right">Add Tokens</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {users?.filter(u => u.role !== 'admin').map((appUser) => (
                                    <TableRow key={appUser.id}>
                                        <TableCell className="font-medium">{appUser.email}</TableCell>
                                        <TableCell className="text-center">{appUser.tokens}</TableCell>
                                        <TableCell className="flex items-center justify-end gap-2">
                                            <Input 
                                                type="number" 
                                                className="w-24 h-9" 
                                                placeholder="Amount"
                                                value={tokenAmounts[appUser.id] || ''}
                                                onChange={(e) => handleTokenAmountChange(appUser.id, e.target.value)}
                                            />
                                            <Button size="sm" onClick={() => handleAddTokens(appUser.id)}>Add</Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
