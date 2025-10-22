
'use client';

import { useUser } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useMemo } from 'react';
import { doc, getDoc, collection, query, updateDoc, increment, where, getDocs, Timestamp, writeBatch, serverTimestamp, orderBy } from 'firebase/firestore';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import type { User as AppUser, PayoutRequest as PayoutRequestType } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { colleges } from '@/lib/colleges';
import { Gem, ArrowLeft, CheckCircle, Clock } from 'lucide-react';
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
import { add } from 'date-fns';
import { Badge } from '@/components/ui/badge';


export default function AdminPage() {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    const router = useRouter();
    const { toast } = useToast();
    const [isAuthorized, setIsAuthorized] = useState(false);
    const [isCheckingAuth, setIsCheckingAuth] = useState(true);
    const [tokenAmounts, setTokenAmounts] = useState<Record<string, number>>({});
    const [collegeNames, setCollegeNames] = useState<Record<string, string>>({});
    const [payoutRequestDetails, setPayoutRequestDetails] = useState<(PayoutRequestType & { user?: AppUser })[]>([]);


    const usersQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'users')); // Fetch all users for admin
    }, [firestore]);

    const ambassadorsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'users'), where('role', '==', 'ambassador'), where('status', '==', 'pending'));
    }, [firestore]);

    const payoutRequestsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'payoutRequests'), orderBy('requestedAt', 'desc'));
    }, [firestore]);

    const { data: users, isLoading: areUsersLoading } = useCollection<AppUser>(usersQuery);
    const { data: ambassadors, isLoading: areAmbassadorsLoading } = useCollection<AppUser>(ambassadorsQuery);
    const { data: payoutRequests, isLoading: arePayoutsLoading } = useCollection<PayoutRequestType>(payoutRequestsQuery);

    useEffect(() => {
        if (!payoutRequests || !firestore) {
            setPayoutRequestDetails([]);
            return;
        };

        const fetchUserDetails = async () => {
            const requestsWithDetails = await Promise.all(
                payoutRequests.map(async (req) => {
                    const userDoc = await getDoc(doc(firestore, 'users', req.userId));
                    return { ...req, user: userDoc.exists() ? {id: userDoc.id, ...userDoc.data()} as AppUser : undefined };
                })
            );
            setPayoutRequestDetails(requestsWithDetails);
        }
        fetchUserDetails();
    }, [payoutRequests, firestore]);

     useEffect(() => {
        const collegeNameMap: Record<string, string> = {};
        colleges.forEach(c => {
            collegeNameMap[c.id] = c.name;
        });
        setCollegeNames(collegeNameMap);
    }, []);

    useEffect(() => {
        const checkAdmin = async () => {
            if (isUserLoading || !firestore) return;
            if (!user) {
                router.push('/login?type=admin');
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

        updateDoc(userDocRef, updatePayload)
            .then(() => {
                 toast({
                    title: "Tokens Added",
                    description: `Successfully added ${amount} tokens to the user.`,
                });
                setTokenAmounts(prev => ({ ...prev, [userId]: 0 }));
            })
            .catch(error => {
                const permissionError = new FirestorePermissionError({
                    path: userDocRef.path,
                    operation: 'update',
                    requestResourceData: updatePayload,
                });
                errorEmitter.emit('permission-error', permissionError);
            })
    };

    const handleTokenAmountChange = (userId: string, value: string) => {
        const amount = parseInt(value, 10);
        setTokenAmounts(prev => ({
            ...prev,
            [userId]: isNaN(amount) ? 0 : amount,
        }));
    };

    const handleAmbassadorRequest = async (ambassadorId: string, newStatus: 'approved' | 'rejected') => {
        if (!firestore) return;
    
        const ambassadorDocRef = doc(firestore, 'users', ambassadorId);
        // When approving, set hasSeenWelcome to false to trigger the animation on first login
        const updatePayload = newStatus === 'approved' 
            ? { status: newStatus, hasSeenWelcome: false }
            : { status: newStatus };
    
        updateDoc(ambassadorDocRef, updatePayload)
            .then(() => {
                toast({
                    title: "Request Updated",
                    description: `Ambassador has been ${newStatus}.`,
                });
            })
            .catch(error => {
                const permissionError = new FirestorePermissionError({
                    path: ambassadorDocRef.path,
                    operation: 'update',
                    requestResourceData: updatePayload,
                });
                errorEmitter.emit('permission-error', permissionError);
            });
    };

    const handlePremiumToggle = async (targetUser: AppUser) => {
        if (!firestore) return;
    
        const userDocRef = doc(firestore, 'users', targetUser.id);
        const isCurrentlyPremium = targetUser.premiumEndDate && targetUser.premiumEndDate.toDate() > new Date();
        const batch = writeBatch(firestore);

        if (isCurrentlyPremium) { // Revoke premium
            batch.update(userDocRef, { premiumEndDate: Timestamp.fromDate(new Date(0)) }); // Set to epoch
        } else { // Grant premium
            const now = new Date();
            const endDate = add(now, { months: 1 });
            const premiumPayload: any = { 
                premiumStartDate: Timestamp.fromDate(now),
                premiumEndDate: Timestamp.fromDate(endDate),
                tokens: increment(150),
                totalTokensEarned: increment(150),
            };
            batch.update(userDocRef, premiumPayload);

            // If user was referred, credit the referrer
            if (targetUser.referredBy) {
                const referrerDocRef = doc(firestore, 'users', targetUser.referredBy);
                const referrerDoc = await getDoc(referrerDocRef);
                if (referrerDoc.exists()) {
                    const referrerData = referrerDoc.data() as AppUser;
                    // Ambassadors get 10, regular users get 5
                    const earnings = referrerData.role === 'ambassador' ? 10 : 5;
                     batch.update(referrerDocRef, {
                        referralEarnings: increment(earnings)
                    });
                }
            }
        }
    
        try {
            await batch.commit();
            toast({
                title: "Premium Status Updated",
                description: `${targetUser.email} is ${!isCurrentlyPremium ? 'now a premium member for 1 month' : 'no longer a premium member'}.`,
            });
        } catch (error) {
             const permissionError = new FirestorePermissionError({
                path: userDocRef.path,
                operation: 'update',
                requestResourceData: { premiumToggle: true }, // Simplified payload
            });
            errorEmitter.emit('permission-error', permissionError);
        }
    };

    const handleMarkAsPaid = async (request: PayoutRequestType) => {
        if (!firestore) return;
        const batch = writeBatch(firestore);

        const requestRef = doc(firestore, 'payoutRequests', request.id);
        batch.update(requestRef, {
            status: 'completed',
            completedAt: serverTimestamp(),
        });

        const userRef = doc(firestore, 'users', request.userId);
        batch.update(userRef, {
            referralEarnings: increment(-request.amount),
        });

        try {
            await batch.commit();
            toast({
                title: 'Payout Completed',
                description: `Request has been marked as paid.`,
            });
        } catch (error) {
            const permissionError = new FirestorePermissionError({
                path: requestRef.path,
                operation: 'update',
                requestResourceData: { status: 'completed' },
            });
            errorEmitter.emit('permission-error', permissionError);
        }
    }


    if (isCheckingAuth) {
        return (
            <div className="px-4 py-12 sm:px-6 lg:px-8">
                <Skeleton className="h-96 w-full" />
            </div>
        )
    }

    if (!isAuthorized) {
        return null;
    }

    return (
        <div className="px-4 py-12 sm:px-6 lg:px-8">
             <Button variant="outline" onClick={() => router.back()} className="mb-4">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Go Back
            </Button>
            <Card>
                <CardHeader>
                    <CardTitle>Admin Dashboard</CardTitle>
                    <CardDescription>Manage users, ambassadors, and application features.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Tabs defaultValue="users">
                        <TabsList className="grid w-full grid-cols-1 sm:grid-cols-4">
                            <TabsTrigger value="users">Manage Users</TabsTrigger>
                            <TabsTrigger value="ambassadors">Requests ({ambassadors?.length ?? 0})</TabsTrigger>
                            <TabsTrigger value="premium">Premium</TabsTrigger>
                            <TabsTrigger value="payouts">Payouts ({payoutRequests?.filter(p => p.status === 'pending').length ?? 0})</TabsTrigger>
                        </TabsList>
                        <TabsContent value="users" className="mt-4">
                            {areUsersLoading ? (
                                <div className="space-y-2 mt-4">
                                    <Skeleton className="h-10 w-full" />
                                    <Skeleton className="h-10 w-full" />
                                    <Skeleton className="h-10 w-full" />
                                </div>
                            ) : (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Email</TableHead>
                                            <TableHead>Role</TableHead>
                                            <TableHead className="text-center">Current Tokens</TableHead>
                                            <TableHead className="text-right">Add Tokens</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {users?.map((appUser) => (
                                            <TableRow key={appUser.id}>
                                                <TableCell className="font-medium">{appUser.email}</TableCell>
                                                <TableCell className="capitalize">{appUser.role}</TableCell>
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
                        </TabsContent>
                        <TabsContent value="ambassadors" className="mt-4">
                             {areAmbassadorsLoading ? (
                                <div className="space-y-2 mt-4">
                                    <Skeleton className="h-10 w-full" />
                                </div>
                            ) : ambassadors && ambassadors.length > 0 ? (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Name</TableHead>
                                            <TableHead>Email</TableHead>
                                            <TableHead>College</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {ambassadors.map((ambassador) => (
                                            <TableRow key={ambassador.id}>
                                                <TableCell className="font-medium">{ambassador.name}</TableCell>
                                                <TableCell>{ambassador.email}</TableCell>
                                                <TableCell>{collegeNames[ambassador.collegeId ?? ''] || ambassador.collegeId}</TableCell>
                                                <TableCell className="flex items-center justify-end gap-2">
                                                    <Button size="sm" variant="outline" className="text-green-600 border-green-600 hover:bg-green-100 hover:text-green-700" onClick={() => handleAmbassadorRequest(ambassador.id, 'approved')}>Approve</Button>
                                                    <Button size="sm" variant="destructive" onClick={() => handleAmbassadorRequest(ambassador.id, 'rejected')}>Reject</Button>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            ) : (
                                <p className="text-muted-foreground text-center py-8">No pending ambassador requests.</p>
                            )}
                        </TabsContent>
                        <TabsContent value="premium" className="mt-4">
                            {areUsersLoading ? (
                                <div className="space-y-2 mt-4">
                                    <Skeleton className="h-10 w-full" />
                                </div>
                            ) : (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Email</TableHead>
                                            <TableHead>Role</TableHead>
                                            <TableHead className="text-center">Premium Status</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {users?.filter(u => u.role === 'user').map((appUser) => {
                                            const isPremium = appUser.premiumEndDate && appUser.premiumEndDate.toDate() > new Date();
                                            return (
                                            <TableRow key={appUser.id}>
                                                <TableCell className="font-medium">{appUser.email}</TableCell>
                                                <TableCell className="capitalize">{appUser.role}</TableCell>
                                                <TableCell className="text-center">
                                                    {isPremium ? <div className="flex flex-col items-center"><Gem className="h-5 w-5 text-yellow-500 inline" /> <span className="text-xs text-muted-foreground">Expires {appUser.premiumEndDate?.toDate().toLocaleString()}</span></div> : 'Standard'}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <AlertDialog>
                                                        <AlertDialogTrigger asChild>
                                                            <Button size="sm" variant={isPremium ? 'destructive' : 'default'}>
                                                                {isPremium ? 'Revoke Premium' : 'Grant Premium'}
                                                            </Button>
                                                        </AlertDialogTrigger>
                                                        <AlertDialogContent>
                                                            <AlertDialogHeader>
                                                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                You are about to {isPremium ? 'revoke' : 'grant'} premium status for {appUser.email}.
                                                                {isPremium ? '' : ' This will grant a 1-month subscription and 150 tokens. If the user was referred, the referrer will earn a reward.'}
                                                            </AlertDialogDescription>
                                                            </AlertDialogHeader>
                                                            <AlertDialogFooter>
                                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                            <AlertDialogAction onClick={() => handlePremiumToggle(appUser)}>Confirm</AlertDialogAction>
                                                            </AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </TableCell>
                                            </TableRow>
                                        )})}
                                    </TableBody>
                                </Table>
                            )}
                        </TabsContent>
                         <TabsContent value="payouts" className="mt-4">
                            {arePayoutsLoading ? (
                                <div className="space-y-2 mt-4">
                                    <Skeleton className="h-10 w-full" />
                                </div>
                            ) : payoutRequestDetails.length > 0 ? (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>User</TableHead>
                                            <TableHead>UPI ID</TableHead>
                                            <TableHead>Amount</TableHead>
                                            <TableHead>Requested On</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {payoutRequestDetails.map((req) => (
                                            <TableRow key={req.id}>
                                                <TableCell className="font-medium">{req.user?.name || req.user?.email}</TableCell>
                                                <TableCell>{req.upiId}</TableCell>
                                                <TableCell>₹{req.amount}</TableCell>
                                                <TableCell>{req.requestedAt?.toDate().toLocaleDateString()}</TableCell>
                                                <TableCell>
                                                    <Badge variant={req.status === 'pending' ? 'destructive' : 'secondary'}>
                                                        {req.status === 'pending' ? <Clock className="mr-1 h-3 w-3" /> : <CheckCircle className="mr-1 h-3 w-3" />}
                                                        {req.status}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {req.status === 'pending' && (
                                                        <AlertDialog>
                                                            <AlertDialogTrigger asChild>
                                                                <Button size="sm">Mark as Paid</Button>
                                                            </AlertDialogTrigger>
                                                            <AlertDialogContent>
                                                                <AlertDialogHeader>
                                                                    <AlertDialogTitle>Confirm Payout</AlertDialogTitle>
                                                                    <AlertDialogDescription>
                                                                        Have you completed the manual payment of ₹{req.amount} to {req.user?.name}? This action will deduct the amount from their earnings balance and cannot be undone.
                                                                    </AlertDialogDescription>
                                                                </AlertDialogHeader>
                                                                <AlertDialogFooter>
                                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                    <AlertDialogAction onClick={() => handleMarkAsPaid(req)}>Yes, I have paid</AlertDialogAction>
                                                                </AlertDialogFooter>
                                                            </AlertDialogContent>
                                                        </AlertDialog>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            ) : (
                                <p className="text-muted-foreground text-center py-8">No payout requests.</p>
                            )}
                        </TabsContent>
                    </Tabs>
                </CardContent>
            </Card>
        </div>
    );
}
