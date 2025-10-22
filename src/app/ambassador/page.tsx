
'use client';

import { useEffect, useState, useMemo } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { useRouter } from 'next/navigation';
import { doc, getDoc, collection, query, where, Timestamp, getDocs, deleteDoc, updateDoc, increment, writeBatch, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Copy, Check, Users, BarChart, Trash2, LineChart, UsersRound, Wallet, Share2, Ticket, Gem, ArrowLeft, Banknote, IndianRupee, History } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { User as AppUser, PayoutRequest } from '@/lib/types';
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent } from '@/components/ui/chart';
import { Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart } from 'recharts';
import { startOfWeek, startOfMonth, format, subDays, subMonths, eachDayOfInterval, eachMonthOfInterval, add, isBefore, isEqual } from 'date-fns';
import { Input } from '@/components/ui/input';
import { AmbassadorWelcomeScreen } from '@/components/AmbassadorWelcomeScreen';
import { Badge } from '@/components/ui/badge';


interface AmbassadorData extends AppUser {
    referralCode: string;
    referredUsersCount: number;
    totalTokensEarned: number;
    collegeId: string;
    referralEarnings: number;
    upiId?: string;
}

interface ChartData {
    name: string;
    members: number;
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
    const [weeklyChartData, setWeeklyChartData] = useState<ChartData[]>([]);
    const [monthlyChartData, setMonthlyChartData] = useState<ChartData[]>([]);
    const [showWelcome, setShowWelcome] = useState(false);
    const [tokenAmounts, setTokenAmounts] = useState<Record<string, number>>({});
    const [premiumReferrals, setPremiumReferrals] = useState(0);
    const [isPayoutDialogOpen, setIsPayoutDialogOpen] = useState(false);
    const [upiId, setUpiId] = useState('');
    const [isRequestingPayout, setIsRequestingPayout] = useState(false);
    const [hasPendingPayout, setHasPendingPayout] = useState(false);

    const referredUsersQuery = useMemoFirebase(() => {
        if (!firestore || !user?.uid) return null;
        return query(collection(firestore, 'users'), where('referredBy', '==', user.uid));
    }, [firestore, user?.uid]);

    const pendingPayoutQuery = useMemoFirebase(() => {
        if (!firestore || !user?.uid) return null;
        return query(collection(firestore, 'payoutRequests'), where('userId', '==', user.uid), where('status', '==', 'pending'));
    }, [firestore, user?.uid]);

    const completedPayoutsQuery = useMemoFirebase(() => {
        if (!firestore || !user?.uid) return null;
        return query(collection(firestore, 'payoutRequests'), where('userId', '==', user.uid), where('status', '==', 'completed'), orderBy('completedAt', 'desc'));
    }, [firestore, user?.uid]);


    const { data: referredUsers, isLoading: areUsersLoading } = useCollection<AppUser>(referredUsersQuery);
    const { data: pendingPayouts } = useCollection(pendingPayoutQuery);
    const { data: completedPayouts, isLoading: arePayoutsLoading } = useCollection<PayoutRequest>(completedPayoutsQuery);


    useEffect(() => {
        if (pendingPayouts && pendingPayouts.length > 0) {
            setHasPendingPayout(true);
        } else {
            setHasPendingPayout(false);
        }
    }, [pendingPayouts]);

    useEffect(() => {
        if (isUserLoading || !firestore) return;
        if (!user) {
            router.push('/login?type=ambassador');
            return;
        }
    
        const userDocRef = doc(firestore, 'users', user.uid);
    
        const unsubscribe = onSnapshot(userDocRef, (userDocSnap) => {
            if (userDocSnap.exists()) {
                const userData = userDocSnap.data() as AmbassadorData;
                if (userData.role === 'ambassador' && userData.status === 'approved') {
                    setIsAuthorized(true);
                    setAmbassadorData(userData);
                    setUpiId(userData.upiId || ''); // Pre-fill UPI ID if it exists
    
                    if (isCheckingAuth) { // Only do this on the initial load
                        if (userData.hasSeenWelcome === false) {
                            setShowWelcome(true);
                            updateDoc(userDocRef, { hasSeenWelcome: true });
                        }
                    }
                } else if (userData.role !== 'ambassador') {
                    toast({ title: 'Access Denied', description: 'You are not registered as an ambassador.', variant: 'destructive'});
                    router.push('/');
                } else {
                    toast({ title: `Application ${userData.status}`, description: `Your ambassador account status is ${userData.status}.`, variant: 'destructive'});
                    router.push('/');
                }
            } else {
                 router.push('/');
            }
            setIsCheckingAuth(false);
        }, (error) => {
            const permissionError = new FirestorePermissionError({ operation: 'get', path: userDocRef.path });
            errorEmitter.emit('permission-error', permissionError);
            setIsCheckingAuth(false);
        });
    
        return () => unsubscribe();
    
    }, [user, isUserLoading, firestore, router, toast, isCheckingAuth]);

    useEffect(() => {
        if (!referredUsers) return;

        const premiumCount = referredUsers.filter(u => u.premiumEndDate && u.premiumEndDate.toDate() > new Date()).length;
        setPremiumReferrals(premiumCount);

        if (referredUsers.length === 0) {
            setWeeklyChartData([]);
            setMonthlyChartData([]);
            return;
        };
        const today = new Date();
        const last7Days = eachDayOfInterval({ start: subDays(today, 6), end: today });
        const weeklyData = last7Days.map(day => {
            const usersUpToDay = referredUsers.filter(u => 
                u.createdAt && (isBefore(u.createdAt.toDate(), day) || isEqual(u.createdAt.toDate(), day))
            );
            return {
                name: format(day, 'MMM d'),
                members: usersUpToDay.length,
            };
        });
        setWeeklyChartData(weeklyData);

        const last6Months = eachMonthOfInterval({ start: subMonths(today, 5), end: today });
        const monthlyData = last6Months.map(month => {
            const endOfMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0);
             const usersUpToMonth = referredUsers.filter(u => 
                u.createdAt && (isBefore(u.createdAt.toDate(), endOfMonth) || isEqual(u.createdAt.toDate(), endOfMonth))
            );
            return {
                name: format(month, 'MMM yyyy'),
                members: usersUpToMonth.length,
            };
        });
        setMonthlyChartData(monthlyData);

    }, [referredUsers]);

    const handleCopyReferralCode = () => {
        if (!ambassadorData?.referralCode) return;
        navigator.clipboard.writeText(ambassadorData.referralCode);
        setIsCopied(true);
        toast({ title: 'Referral code copied to clipboard!' });
        setTimeout(() => setIsCopied(false), 2000);
    };

    const handleShareCode = async () => {
        if (!ambassadorData?.referralCode) return;
    
        const shareData = {
            title: "Join me on FessUp!",
            text: `Join me on FessUp! and get 30 FREE tokens. Use my referral code: ${ambassadorData.referralCode}`,
            url: window.location.origin
        };
    
        try {
            if (navigator.share) {
                await navigator.share(shareData);
            } else {
                navigator.clipboard.writeText(`${shareData.text}\nGet the app here: ${shareData.url}`);
                toast({ title: 'Link Copied!', description: 'Share link copied to your clipboard.'});
            }
        } catch (error: any) {
            if (error.name === 'AbortError' || error.name === 'NotAllowedError') return;
            console.error("Error sharing:", error);
            toast({ title: 'Could not share', description: 'There was an error trying to share.', variant: 'destructive'});
        }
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
        } catch (error) {
            const permissionError = new FirestorePermissionError({
                path: userDocRef.path,
                operation: 'delete',
            });
            errorEmitter.emit('permission-error', permissionError);
        }
    };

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

    const handleRequestPayout = async () => {
        if (!user || !firestore || !ambassadorData || !upiId.trim()) {
            toast({ title: 'UPI ID is required.', variant: 'destructive' });
            return;
        }

        setIsRequestingPayout(true);
        const batch = writeBatch(firestore);

        // 1. Update user profile with UPI ID for future use
        const userDocRef = doc(firestore, 'users', user.uid);
        batch.update(userDocRef, { upiId: upiId.trim() });
        
        // 2. Create the payout request
        const payoutRequestRef = doc(collection(firestore, 'payoutRequests'));
        const requestData = {
            userId: user.uid,
            amount: ambassadorData.referralEarnings,
            upiId: upiId.trim(),
            status: 'pending',
            requestedAt: serverTimestamp(),
        };
        batch.set(payoutRequestRef, requestData);

        try {
            await batch.commit();
            toast({
                title: 'Payout Request Submitted!',
                description: 'Your request is being reviewed. You will be notified upon completion.'
            });
            setIsPayoutDialogOpen(false);
        } catch (error) {
             const permissionError = new FirestorePermissionError({
                path: payoutRequestRef.path,
                operation: 'create',
                requestResourceData: requestData
            });
            errorEmitter.emit('permission-error', permissionError);
        } finally {
            setIsRequestingPayout(false);
        }
    };


    const chartConfig = {
      members: {
        label: "Total Members",
        color: "hsl(var(--chart-1))",
      },
    } satisfies import('recharts').LegendPayload[];

    return (
        <>
            <AmbassadorWelcomeScreen show={showWelcome} name={ambassadorData?.name || ''} onFinished={() => setShowWelcome(false)} />
            
            {!showWelcome && (
                <div className="w-full px-4 sm:px-6 lg:px-8 py-12">
                    {isCheckingAuth || !isAuthorized || !ambassadorData ? (
                        <div className="w-full min-h-[calc(100vh-80px)] flex items-center justify-center">
                            <Skeleton className="h-[500px] w-full" />
                        </div>
                    ) : (
                    <>
                    <header className="text-center mb-10">
                        <h1 className="text-4xl font-extrabold tracking-tighter text-primary">Ambassador Dashboard</h1>
                        <p className="text-blue-400 mt-2">Your hub for growth and earnings.</p>
                    </header>
                    
                    <Tabs defaultValue="dashboard" className="w-full">
                        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 max-w-4xl mx-auto rounded-xl">
                            <TabsTrigger value="dashboard" className="data-[state=active]:text-primary font-semibold">Dashboard</TabsTrigger>
                            <TabsTrigger value="analytics" className="data-[state=active]:text-blue-500 font-semibold">Analytics</TabsTrigger>
                            <TabsTrigger value="earnings" className="data-[state=active]:text-primary font-semibold">Earnings</TabsTrigger>
                            <TabsTrigger value="users" className="data-[state=active]:text-blue-500 font-semibold">Users</TabsTrigger>
                        </TabsList>
                        <TabsContent value="dashboard" className="mt-8">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <Card className="md:col-span-3 bg-gradient-to-br from-primary to-blue-500 text-primary-foreground p-6 relative overflow-hidden flex flex-col justify-between shadow-lg rounded-2xl">
                                    <div className="absolute -top-4 -right-4 w-24 h-24 bg-white/10 rounded-full"></div>
                                    <div className="absolute -bottom-8 -left-8 w-32 h-32 border-4 border-dashed border-white/20 rounded-full"></div>
                                    <div>
                                        <CardTitle className="text-2xl flex items-center gap-2">
                                            <Ticket /> Your Referral Voucher
                                        </CardTitle>
                                        <CardDescription className="text-primary-foreground/80 mt-1">Share this code with friends. You get rewards, they get 30 tokens!</CardDescription>
                                    </div>
                                    <div className="flex items-center gap-2 mt-6 p-1.5 rounded-lg bg-black/20 border border-dashed border-white/30">
                                        <Input readOnly value={ambassadorData.referralCode} className="bg-transparent border-0 text-xl font-mono tracking-widest flex-1 text-white placeholder:text-white/70 focus-visible:ring-0 focus-visible:ring-offset-0 h-auto"/>
                                        <Button size="icon" variant="ghost" className="hover:bg-white/20" onClick={handleCopyReferralCode}>
                                            {isCopied ? <Check className="text-green-400" /> : <Copy />}
                                        </Button>
                                        <Button size="icon" variant="ghost" className="hover:bg-white/20" onClick={handleShareCode}>
                                            <Share2 />
                                        </Button>
                                    </div>
                                </Card>

                                <Card>
                                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                                        <CardTitle className="text-sm font-medium text-muted-foreground">Total Referred Users</CardTitle>
                                        <UsersRound className="h-4 w-4 text-muted-foreground" />
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-3xl font-bold text-primary">{referredUsers?.length ?? 0}</div>
                                    </CardContent>
                                </Card>
                                
                                <Card>
                                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                                        <CardTitle className="text-sm font-medium text-muted-foreground">Premium Referrals</CardTitle>
                                        <Gem className="h-4 w-4 text-muted-foreground" />
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-3xl font-bold text-primary">{premiumReferrals}</div>
                                    </CardContent>
                                </Card>
                                
                                <Card>
                                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                                        <CardTitle className="text-sm font-medium text-muted-foreground">Total Earnings</CardTitle>
                                        <Banknote className="h-4 w-4 text-muted-foreground" />
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-3xl font-bold text-primary">₹{ambassadorData.referralEarnings || 0}</div>
                                    </CardContent>
                                </Card>
                            </div>
                        </TabsContent>
                        <TabsContent value="analytics" className="mt-8">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-primary">Member Growth</CardTitle>
                                    <CardDescription className="text-blue-400">Track your cumulative referral growth over time.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <Tabs defaultValue="weekly">
                                        <TabsList>
                                            <TabsTrigger value="weekly" className="data-[state=active]:text-primary font-medium">Weekly</TabsTrigger>
                                            <TabsTrigger value="monthly" className="data-[state=active]:text-blue-500 font-medium">Monthly</TabsTrigger>
                                        </TabsList>
                                        <TabsContent value="weekly" className="pt-4">
                                            {weeklyChartData.length > 0 ? (
                                                <ChartContainer config={chartConfig} className="min-h-[250px] w-full">
                                                    <AreaChart data={weeklyChartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                                         <defs>
                                                            <linearGradient id="colorMembers" x1="0" y1="0" x2="0" y2="1">
                                                                <stop offset="5%" stopColor="var(--color-members)" stopOpacity={0.8}/>
                                                                <stop offset="95%" stopColor="var(--color-members)" stopOpacity={0}/>
                                                            </linearGradient>
                                                        </defs>
                                                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                                        <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} />
                                                        <YAxis />
                                                        <Tooltip content={<ChartTooltipContent />} />
                                                        <Legend content={<ChartLegendContent />} />
                                                        <Area type="monotone" dataKey="members" stroke="var(--color-members)" fillOpacity={1} fill="url(#colorMembers)" />
                                                    </AreaChart>
                                                </ChartContainer>
                                            ) : (
                                                <div className="text-center text-muted-foreground py-10">No referral data yet to display.</div>
                                            )}
                                        </TabsContent>
                                        <TabsContent value="monthly" className="pt-4">
                                             {monthlyChartData.length > 0 ? (
                                                <ChartContainer config={chartConfig} className="min-h-[250px] w-full">
                                                    <AreaChart data={monthlyChartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                                        <defs>
                                                            <linearGradient id="colorMembersMonth" x1="0" y1="0" x2="0" y2="1">
                                                                <stop offset="5%" stopColor="var(--color-members)" stopOpacity={0.8}/>
                                                                <stop offset="95%" stopColor="var(--color-members)" stopOpacity={0}/>
                                                            </linearGradient>
                                                        </defs>
                                                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                                        <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} />
                                                        <YAxis />
                                                        <Tooltip content={<ChartTooltipContent />} />
                                                        <Legend content={<ChartLegendContent />} />
                                                        <Area type="monotone" dataKey="members" stroke="var(--color-members)" fillOpacity={1} fill="url(#colorMembersMonth)" />
                                                    </AreaChart>
                                                </ChartContainer>
                                             ) : (
                                                <div className="text-center text-muted-foreground py-10">No referral data yet to display.</div>
                                             )}
                                        </TabsContent>
                                    </Tabs>
                                </CardContent>
                            </Card>
                        </TabsContent>
                         <TabsContent value="earnings" className="mt-8">
                            <Tabs defaultValue="withdraw">
                                <TabsList className="grid w-full grid-cols-2">
                                    <TabsTrigger value="withdraw">Withdraw</TabsTrigger>
                                    <TabsTrigger value="history">History</TabsTrigger>
                                </TabsList>
                                <TabsContent value="withdraw" className="mt-4">
                                    <Card>
                                        <CardHeader>
                                            <CardTitle className="text-primary">Referral Earnings</CardTitle>
                                            <CardDescription className="text-blue-400">Track and withdraw your earnings from premium referrals.</CardDescription>
                                        </CardHeader>
                                        <CardContent className="space-y-6">
                                            <div className="text-center p-8 bg-muted rounded-xl">
                                                <p className="text-muted-foreground">Available to Withdraw</p>
                                                <p className="text-5xl font-extrabold text-primary">₹{ambassadorData.referralEarnings || 0}</p>
                                            </div>
                                            <Button
                                                className="w-full"
                                                size="lg"
                                                onClick={() => setIsPayoutDialogOpen(true)}
                                                disabled={(ambassadorData.referralEarnings || 0) < 100 || hasPendingPayout}
                                            >
                                                {hasPendingPayout ? 'Payout Request Pending...' : 'Request Payout'}
                                            </Button>
                                            <Card>
                                                <CardHeader>
                                                    <CardTitle className="text-lg">How it works</CardTitle>
                                                </CardHeader>
                                                <CardContent className="text-muted-foreground space-y-2">
                                                    <p><span className="font-semibold text-primary">Earn ₹10</span> for every referred user who upgrades to Premium.</p>
                                                    <p><span className="font-semibold text-primary">First Payout at ₹100.</span> You can withdraw your earnings once you reach ₹100.</p>
                                                    <p>Payout requests are processed by admins within 3-5 business days.</p>
                                                </CardContent>
                                            </Card>
                                        </CardContent>
                                    </Card>
                                </TabsContent>
                                <TabsContent value="history" className="mt-4">
                                    <Card>
                                        <CardHeader>
                                            <CardTitle>Payout History</CardTitle>
                                            <CardDescription>A record of all your completed payouts.</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            {arePayoutsLoading ? (
                                                <Skeleton className="h-24 w-full" />
                                            ) : completedPayouts && completedPayouts.length > 0 ? (
                                                <Table>
                                                    <TableHeader>
                                                        <TableRow>
                                                            <TableHead>Date</TableHead>
                                                            <TableHead>Amount</TableHead>
                                                            <TableHead>UPI ID</TableHead>
                                                            <TableHead>Status</TableHead>
                                                        </TableRow>
                                                    </TableHeader>
                                                    <TableBody>
                                                        {completedPayouts.map(payout => (
                                                            <TableRow key={payout.id}>
                                                                <TableCell>{payout.completedAt?.toDate().toLocaleDateString()}</TableCell>
                                                                <TableCell>₹{payout.amount}</TableCell>
                                                                <TableCell>{payout.upiId}</TableCell>
                                                                <TableCell>
                                                                    <Badge variant="secondary">{payout.status}</Badge>
                                                                </TableCell>
                                                            </TableRow>
                                                        ))}
                                                    </TableBody>
                                                </Table>
                                            ) : (
                                                <div className="text-center py-10 text-muted-foreground">
                                                    <History className="mx-auto h-10 w-10" />
                                                    <p className="mt-2">No completed payouts yet.</p>
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                </TabsContent>
                            </Tabs>
                         </TabsContent>
                        <TabsContent value="users" className="mt-8">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-primary">Referred Users</CardTitle>
                                    <CardDescription className="text-blue-400">Manage users you have referred.</CardDescription>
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
                                                    <TableHead>Add Tokens</TableHead>
                                                    <TableHead className="text-right">Actions</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {referredUsers?.filter(u => u.role === 'user').map((appUser) => (
                                                    <TableRow key={appUser.id}>
                                                        <TableCell className="font-medium truncate max-w-xs">{appUser.email}</TableCell>
                                                        <TableCell className="text-center">{appUser.tokens}</TableCell>
                                                         <TableCell className="flex items-center gap-2">
                                                            <Input 
                                                                type="number" 
                                                                className="w-24 h-9" 
                                                                placeholder="Amount"
                                                                value={tokenAmounts[appUser.id] || ''}
                                                                onChange={(e) => handleTokenAmountChange(appUser.id, e.target.value)}
                                                            />
                                                            <Button size="sm" onClick={() => handleAddTokens(appUser.id)}>Add</Button>
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            <AlertDialog>
                                                                <AlertDialogTrigger asChild>
                                                                    <Button variant="destructive" size="icon" className="h-8 w-8 bg-primary hover:bg-primary/90 text-white">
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
                        </TabsContent>
                    </Tabs>
                    </>
                    )}
                </div>
            )}
            <Dialog open={isPayoutDialogOpen} onOpenChange={setIsPayoutDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Request Payout</DialogTitle>
                        <DialogDescription>
                            Enter your UPI ID to receive your payment of ₹{ambassadorData?.referralEarnings || 0}. The UPI ID will be saved for future requests.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="upiId">UPI ID</Label>
                            <Input
                                id="upiId"
                                placeholder="yourname@bank"
                                value={upiId}
                                onChange={(e) => setUpiId(e.target.value)}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="outline" disabled={isRequestingPayout}>Cancel</Button>
                        </DialogClose>
                        <Button onClick={handleRequestPayout} disabled={isRequestingPayout || !upiId.trim()}>
                            {isRequestingPayout ? "Requesting..." : "Confirm & Request Payout"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
