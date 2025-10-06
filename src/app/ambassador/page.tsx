
'use client';

import { useEffect, useState } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { useRouter } from 'next/navigation';
import { doc, getDoc, collection, query, where, Timestamp, getDocs, deleteDoc } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Copy, Check, Users, BarChart, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { User as AppUser } from '@/lib/types';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
  } from "@/components/ui/alert-dialog"
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';


interface AmbassadorData {
    referralCode: string;
    referredUsersCount: number;
    totalTokensEarned: number;
}

export default function AmbassadorPage() {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    const router = useRouter();
    const { toast } = useToast();
    const [isAuthorized, setIsAuthorized] = useState(false);
    const [isCheckingAuth, setIsCheckingAuth] = useState(true);
    const [ambassadorData, setAmbassadorData] = useState<AmbassadorData | null>(null);
    const [isCopied, setIsCopied] = useState(false);
    const [referredThisMonth, setReferredThisMonth] = useState(0);

    const usersQuery = useMemoFirebase(() => {
        if (!firestore || !isAuthorized) return null;
        return query(collection(firestore, 'users'), where('role', '==', 'user'));
    }, [firestore, isAuthorized]);

    const { data: users, isLoading: areUsersLoading } = useCollection<AppUser>(usersQuery);

    useEffect(() => {
        const checkAmbassador = async () => {
            if (isUserLoading || !firestore) return;
            if (!user) {
                router.push('/login?type=ambassador');
                return;
            }

            const userDocRef = doc(firestore, 'users', user.uid);
            const userDocSnap = await getDoc(userDocRef);

            if (userDocSnap.exists()) {
                const userData = userDocSnap.data();
                if (userData.role === 'ambassador' && userData.status === 'approved') {
                    setIsAuthorized(true);
                    setAmbassadorData({
                        referralCode: userData.referralCode,
                        referredUsersCount: userData.referredUsersCount || 0,
                        totalTokensEarned: userData.totalTokensEarned || 0,
                    });

                    // Calculate referrals this month
                    const referredUsersQuery = query(collection(firestore, 'users'), where('referredBy', '==', user.uid));
                    const referredUsersSnapshot = await getDocs(referredUsersQuery);
                    const now = new Date();
                    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
                    
                    let count = 0;
                    referredUsersSnapshot.forEach(doc => {
                        const referredUser = doc.data();
                        // Assuming new users don't have a specific signup date field,
                        // we can't reliably filter by date. For now, we show total.
                        // To implement monthly, a `createdAt` field on the user is needed.
                    });
                     // For now, we'll just set it to 0 as we can't calculate it yet.
                    setReferredThisMonth(0);


                } else if (userData.role !== 'ambassador') {
                    toast({
                        title: 'Access Denied',
                        description: 'You are not registered as an ambassador.',
                        variant: 'destructive'
                    });
                    router.push('/');
                }
                 else {
                    toast({
                        title: 'Application Not Approved',
                        description: `Your ambassador account status is ${userData.status}.`,
                        variant: 'destructive'
                    });
                    router.push('/');
                }
            } else {
                 router.push('/');
            }
            setIsCheckingAuth(false);
        };
        checkAmbassador();
    }, [user, isUserLoading, firestore, router, toast]);

    const handleCopyReferralCode = () => {
        if (!ambassadorData?.referralCode) return;
        navigator.clipboard.writeText(ambassadorData.referralCode);
        setIsCopied(true);
        toast({ title: 'Referral code copied to clipboard!' });
        setTimeout(() => setIsCopied(false), 2000);
    };

    const handleDeleteUser = async (userId: string) => {
        if (!firestore) return;
        const userDocRef = doc(firestore, 'users', userId);
        
        try {
            await deleteDoc(userDocRef);
            toast({
                title: 'User Deleted',
                description: 'The user has been successfully deleted.',
            });
            // The useCollection hook will automatically update the UI
        } catch (error) {
            const permissionError = new FirestorePermissionError({
                path: userDocRef.path,
                operation: 'delete',
            });
            errorEmitter.emit('permission-error', permissionError);
        }
    };


    if (isCheckingAuth) {
        return (
            <div className="flex items-center justify-center min-h-[calc(100vh-80px)]">
                <Skeleton className="h-[500px] w-full max-w-7xl" />
            </div>
        )
    }

    if (!isAuthorized || !ambassadorData) {
        return null;
    }

    return (
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
             <CardHeader className="text-center mb-8">
                <CardTitle className="text-3xl font-bold">Ambassador Dashboard</CardTitle>
                <CardDescription>Welcome! Here are your tools to spread the word.</CardDescription>
            </CardHeader>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
                <div className="lg:col-span-1 space-y-6">
                    <Card className="bg-muted/50">
                        <CardHeader>
                            <CardTitle className="text-xl">Your Referral Code</CardTitle>
                        </CardHeader>
                        <CardContent>
                             <div className="flex items-center gap-4 mt-2 p-3 rounded-lg bg-background border">
                                <p className="text-2xl font-mono tracking-widest flex-1 break-all">{ambassadorData.referralCode}</p>
                                <Button size="icon" variant="ghost" onClick={handleCopyReferralCode}>
                                    {isCopied ? <Check className="text-green-500" /> : <Copy />}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-6">
                        <Card>
                             <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium">Referred Users</CardTitle>
                                <Users className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{ambassadorData.referredUsersCount}</div>
                                <p className="text-xs text-muted-foreground">
                                    +{referredThisMonth} this month
                                </p>
                            </CardContent>
                        </Card>
                         <Card>
                             <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium">Total Earnings</CardTitle>
                                <BarChart className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{ambassadorData.totalTokensEarned} Tokens</div>
                                 <p className="text-xs text-muted-foreground">
                                    Includes signup bonus and referral rewards.
                                </p>
                            </CardContent>
                        </Card>
                    </div>
                </div>
                 <div className="lg:col-span-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>User Overview</CardTitle>
                            <CardDescription>List of all registered users in the app.</CardDescription>
                        </CardHeader>
                        <CardContent>
                             {areUsersLoading ? (
                                <div className="space-y-2 mt-4">
                                    <Skeleton className="h-10 w-full" />
                                    <Skeleton className="h-10 w-full" />
                                    <Skeleton className="h-10 w-full" />
                                </div>
                            ) : (
                                <div className="w-full overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Email</TableHead>
                                            <TableHead className="text-center">Tokens</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {users?.map((appUser) => (
                                            <TableRow key={appUser.id}>
                                                <TableCell className="font-medium truncate max-w-xs">{appUser.email}</TableCell>
                                                <TableCell className="text-center">{appUser.tokens}</TableCell>
                                                <TableCell className="text-right">
                                                    <AlertDialog>
                                                        <AlertDialogTrigger asChild>
                                                             <Button variant="destructive" size="icon" className="h-8 w-8">
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </AlertDialogTrigger>
                                                        <AlertDialogContent>
                                                            <AlertDialogHeader>
                                                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                This action will permanently delete the user and all their data. This cannot be undone.
                                                            </AlertDialogDescription>
                                                            </AlertDialogHeader>
                                                            <AlertDialogFooter>
                                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                            <AlertDialogAction onClick={() => handleDeleteUser(appUser.id)}>Delete User</AlertDialogAction>
                                                            </AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
