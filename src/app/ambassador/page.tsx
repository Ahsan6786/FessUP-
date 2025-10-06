
'use client';

import { useEffect, useState, useMemo } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { useRouter } from 'next/navigation';
import { doc, getDoc, collection, query, where, Timestamp, getDocs, deleteDoc, updateDoc, increment } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Copy, Check, Users, BarChart, Trash2, LineChart, UsersRound, Wallet, Share2, Ticket, Gem } from 'lucide-react';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent } from '@/components/ui/chart';
import { Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart } from 'recharts';
import { startOfWeek, startOfMonth, format, subDays, subMonths, eachDayOfInterval, eachMonthOfInterval, add } from 'date-fns';
import { Input } from '@/components/ui/input';
import { AmbassadorWelcomeScreen } from '@/components/AmbassadorWelcomeScreen';


interface AmbassadorData extends AppUser {
    referralCode: string;
    referredUsersCount: number;
    totalTokensEarned: number;
    collegeId: string;
}

interface ChartData {
    name: string;
    users: number;
    tokens: number;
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
    const [referredUsers, setReferredUsers] = useState<AppUser[]>([]);
    const [weeklyChartData, setWeeklyChartData] = useState<ChartData[]>([]);
    const [monthlyChartData, setMonthlyChartData] = useState<ChartData[]>([]);
    const [showWelcome, setShowWelcome] = useState(false);
    const [ambassadorName, setAmbassadorName] = useState('');
    const [tokenAmounts, setTokenAmounts] = useState<Record<string, number>>({});

    const usersQuery = useMemoFirebase(() => {
        if (!firestore || !ambassadorData?.collegeId) return null;
        // Fetch users from the same college as the ambassador
        return query(
            collection(firestore, 'users'), 
            where('collegeId', '==', ambassadorData.collegeId)
        );
    }, [firestore, ambassadorData?.collegeId]);

    const { data: allUsers, isLoading: areUsersLoading } = useCollection<AppUser>(usersQuery);

    useEffect(() => {
        const checkAmbassadorAndFetchData = async () => {
            if (isUserLoading || !firestore) return;
            if (!user) {
                router.push('/login?type=ambassador');
                return;
            }

            const userDocRef = doc(firestore, 'users', user.uid);
            const userDocSnap = await getDoc(userDocRef);

            if (userDocSnap.exists()) {
                const userData = userDocSnap.data() as AmbassadorData;
                if (userData.role === 'ambassador' && userData.status === 'approved') {
                    setIsAuthorized(true);
                    setAmbassadorData(userData);
                    setAmbassadorName(userData.name || '');

                    // Check if the welcome animation should be shown
                    if (userData.hasSeenWelcome === false) {
                        setShowWelcome(true);
                        // Update the flag in Firestore so it doesn't show again
                        updateDoc(userDocRef, { hasSeenWelcome: true });
                    }

                    // Fetch users referred by this ambassador for analytics
                    const referredUsersQuery = query(collection(firestore, 'users'), where('referredBy', '==', user.uid));
                    const referredUsersSnapshot = await getDocs(referredUsersQuery);
                    const fetchedReferredUsers = referredUsersSnapshot.docs.map(d => ({id: d.id, ...d.data()} as AppUser));
                    setReferredUsers(fetchedReferredUsers);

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
        };
        checkAmbassadorAndFetchData();
    }, [user, isUserLoading, firestore, router, toast]);

    useEffect(() => {
        if (referredUsers.length === 0) return;

        // Process Weekly Data
        const today = new Date();
        const last7Days = eachDayOfInterval({ start: subDays(today, 6), end: today });
        const weeklyData = last7Days.map(day => {
            const dayStr = format(day, 'MMM d');
            const usersOnDay = referredUsers.filter(u => u.createdAt && format(u.createdAt.toDate(), 'yyyy-MM-dd') === format(day, 'yyyy-MM-dd'));
            return {
                name: dayStr,
                users: usersOnDay.length,
                tokens: usersOnDay.length * 30, // 30 tokens per referral
            };
        });
        setWeeklyChartData(weeklyData);

        // Process Monthly Data
        const last6Months = eachMonthOfInterval({ start: subMonths(today, 5), end: today });
         const monthlyData = last6Months.map(month => {
            const monthStr = format(month, 'MMM');
            const usersInMonth = referredUsers.filter(u => u.createdAt && format(u.createdAt.toDate(), 'yyyy-MM') === format(month, 'yyyy-MM'));
            return {
                name: monthStr,
                users: usersInMonth.length,
                tokens: usersInMonth.length * 30,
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

    const handlePremiumToggle = async (targetUser: AppUser) => {
        if (!firestore) return;
        const isCurrentlyPremium = targetUser.premiumEndDate && targetUser.premiumEndDate.toDate() > new Date();
        if (isCurrentlyPremium) return; // Ambassadors can only grant, not revoke

        const userDocRef = doc(firestore, 'users', targetUser.id);
        const now = new Date();
        const endDate = add(now, { months: 1 });

        const updatePayload = {
            premiumStartDate: Timestamp.fromDate(now),
            premiumEndDate: Timestamp.fromDate(endDate),
            tokens: increment(150),
            totalTokensEarned: increment(150),
        };

        updateDoc(userDocRef, updatePayload)
        .then(() => {
            toast({
                title: "Premium Granted!",
                description: `${targetUser.email} is now a premium member and has received 150 tokens.`,
            });
        })
        .catch(error => {
            const permissionError = new FirestorePermissionError({
                path: userDocRef.path,
                operation: 'update',
                requestResourceData: updatePayload,
            });
            errorEmitter.emit('permission-error', permissionError);
        });
    }

    const chartConfig = {
      users: {
        label: "Users",
        color: "hsl(var(--primary))",
      },
      tokens: {
        label: "Tokens",
        color: "hsl(var(--secondary))",
      },
    } satisfies import('recharts').LegendPayload[];

    return (
        <>
            <AmbassadorWelcomeScreen show={showWelcome} name={ambassadorName} onFinished={() => setShowWelcome(false)} />
            
            {/* Don't render the main content if the welcome screen is showing */}
            {!showWelcome && (
                <div className="w-full px-4 sm:px-6 lg:px-8 py-12">
                    {isCheckingAuth || !isAuthorized || !ambassadorData ? (
                        <div className="w-full min-h-[calc(100vh-80px)] flex items-center justify-center">
                            <Skeleton className="h-[500px] w-full" />
                        </div>
                    ) : (
                    <>
                    <header className="text-center mb-10">
                        <h1 className="text-4xl font-extrabold tracking-tighter text-pink-500">Ambassador Dashboard</h1>
                        <p className="text-blue-400 mt-2">Your hub for growth and earnings.</p>
                    </header>
                    
                    <Tabs defaultValue="dashboard" className="w-full">
                        <TabsList className="grid w-full grid-cols-4 max-w-3xl mx-auto rounded-xl">
                            <TabsTrigger value="dashboard" className="data-[state=active]:text-pink-500 font-semibold">Dashboard</TabsTrigger>
                            <TabsTrigger value="analytics" className="data-[state=active]:text-blue-500 font-semibold">Analytics</TabsTrigger>
                            <TabsTrigger value="users" className="data-[state=active]:text-pink-500 font-semibold">User Management</TabsTrigger>
                            <TabsTrigger value="premium" className="data-[state=active]:text-blue-500 font-semibold">Premium</TabsTrigger>
                        </TabsList>
                        <TabsContent value="dashboard" className="mt-8">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <Card className="md:col-span-2 bg-gradient-to-br from-pink-500 to-blue-500 text-primary-foreground p-6 relative overflow-hidden flex flex-col justify-between shadow-lg rounded-2xl">
                                    <div className="absolute -top-4 -right-4 w-24 h-24 bg-white/10 rounded-full"></div>
                                    <div className="absolute -bottom-8 -left-8 w-32 h-32 border-4 border-dashed border-white/20 rounded-full"></div>
                                    <div>
                                        <CardTitle className="text-2xl flex items-center gap-2">
                                            <Ticket /> Your Referral Voucher
                                        </CardTitle>
                                        <CardDescription className="text-primary-foreground/80 mt-1">Share this code with friends. You'll both get 30 tokens!</CardDescription>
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
                                        <div className="text-3xl font-bold text-primary">{ambassadorData.referredUsersCount}</div>
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                                        <CardTitle className="text-sm font-medium text-muted-foreground">Total Tokens Earned</CardTitle>
                                        <Wallet className="h-4 w-4 text-muted-foreground" />
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-3xl font-bold text-primary">{ambassadorData.totalTokensEarned}</div>
                                    </CardContent>
                                </Card>
                            </div>
                        </TabsContent>
                        <TabsContent value="analytics" className="mt-8">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-pink-500">Growth & Earnings</CardTitle>
                                    <CardDescription className="text-blue-400">Track your referral performance over time.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <Tabs defaultValue="weekly">
                                        <TabsList>
                                            <TabsTrigger value="weekly" className="data-[state=active]:text-pink-500 font-medium">Weekly</TabsTrigger>
                                            <TabsTrigger value="monthly" className="data-[state=active]:text-blue-500 font-medium">Monthly</TabsTrigger>
                                        </TabsList>
                                        <TabsContent value="weekly" className="pt-4">
                                            {weeklyChartData.length > 0 ? (
                                                <ChartContainer config={chartConfig} className="min-h-[250px] w-full">
                                                    <AreaChart data={weeklyChartData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                                                        <defs>
                                                            <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                                                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                                                            </linearGradient>
                                                            <linearGradient id="colorTokens" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="5%" stopColor="hsl(var(--secondary))" stopOpacity={0.8}/>
                                                            <stop offset="95%" stopColor="hsl(var(--secondary))" stopOpacity={0}/>
                                                            </linearGradient>
                                                        </defs>
                                                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                                        <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} />
                                                        <YAxis yAxisId="left" orientation="left" stroke="hsl(var(--primary))" />
                                                        <YAxis yAxisId="right" orientation="right" stroke="hsl(var(--secondary))" />
                                                        <Tooltip content={<ChartTooltipContent />} />
                                                        <Legend content={<ChartLegendContent />} />
                                                        <Area yAxisId="left" type="monotone" dataKey="users" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorUsers)" />
                                                        <Area yAxisId="right" type="monotone" dataKey="tokens" stroke="hsl(var(--secondary))" fillOpacity={1} fill="url(#colorTokens)" />
                                                    </AreaChart>
                                                </ChartContainer>
                                            ) : (
                                                <div className="text-center text-muted-foreground py-10">No referral data yet to display.</div>
                                            )}
                                        </TabsContent>
                                        <TabsContent value="monthly" className="pt-4">
                                             {monthlyChartData.length > 0 ? (
                                                <ChartContainer config={chartConfig} className="min-h-[250px] w-full">
                                                    <AreaChart data={monthlyChartData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                                                        <defs>
                                                            <linearGradient id="colorUsersMonth" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                                                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                                                            </linearGradient>
                                                            <linearGradient id="colorTokensMonth" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="5%" stopColor="hsl(var(--secondary))" stopOpacity={0.8}/>
                                                            <stop offset="95%" stopColor="hsl(var(--secondary))" stopOpacity={0}/>
                                                            </linearGradient>
                                                        </defs>
                                                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                                        <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} />
                                                        <YAxis yAxisId="left" orientation="left" stroke="hsl(var(--primary))" />
                                                        <YAxis yAxisId="right" orientation="right" stroke="hsl(var(--secondary))" />
                                                        <Tooltip content={<ChartTooltipContent />} />
                                                        <Legend content={<ChartLegendContent />} />
                                                        <Area yAxisId="left" type="monotone" dataKey="users" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorUsersMonth)" />
                                                        <Area yAxisId="right" type="monotone" dataKey="tokens" stroke="hsl(var(--secondary))" fillOpacity={1} fill="url(#colorTokensMonth)" />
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
                        <TabsContent value="users" className="mt-8">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-pink-500">User Overview</CardTitle>
                                    <CardDescription className="text-blue-400">List of registered users in your college.</CardDescription>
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
                                                {allUsers?.filter(u => u.role === 'user').map((appUser) => (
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
                                                                    <Button variant="destructive" size="icon" className="h-8 w-8 bg-pink-500 hover:bg-pink-600 text-white">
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
                         <TabsContent value="premium" className="mt-8">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-pink-500">Premium Management</CardTitle>
                                    <CardDescription className="text-blue-400">Grant premium status to users in your college.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                     {areUsersLoading ? (
                                        <div className="space-y-2 mt-4">
                                            <Skeleton className="h-10 w-full" />
                                        </div>
                                    ) : (
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>Email</TableHead>
                                                    <TableHead className="text-center">Premium Status</TableHead>
                                                    <TableHead className="text-right">Action</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {allUsers?.filter(u => u.role === 'user').map((appUser) => {
                                                    const isPremium = appUser.premiumEndDate && appUser.premiumEndDate.toDate() > new Date();
                                                    return (
                                                    <TableRow key={appUser.id}>
                                                        <TableCell className="font-medium">{appUser.email}</TableCell>
                                                        <TableCell className="text-center">
                                                           {isPremium ? <div className="flex flex-col items-center"><Gem className="h-5 w-5 text-yellow-500 inline" /> <span className="text-xs text-muted-foreground">Expires {appUser.premiumEndDate?.toDate().toLocaleDateString()}</span></div> : 'Standard'}
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            <AlertDialog>
                                                                <AlertDialogTrigger asChild>
                                                                    <Button size="sm" disabled={isPremium}>
                                                                        {isPremium ? 'Already Premium' : 'Make Premium'}
                                                                    </Button>
                                                                </AlertDialogTrigger>
                                                                <AlertDialogContent>
                                                                    <AlertDialogHeader>
                                                                    <AlertDialogTitle>Grant Premium?</AlertDialogTitle>
                                                                    <AlertDialogDescription>
                                                                        Are you sure you want to grant a 1-month premium subscription to {appUser.email}? This will give them 150 bonus tokens.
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
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>
                    </>
                    )}
                </div>
            )}
        </>
    );
}

    

    