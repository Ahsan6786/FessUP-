
'use client';

import { useEffect, useState } from 'react';
import { useUser, useFirestore } from '@/firebase';
import { useRouter } from 'next/navigation';
import { doc, getDoc } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Copy, Check, Users, BarChart } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface AmbassadorData {
    referralCode: string;
    // We can add more fields here later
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
                    });
                } else {
                    toast({
                        title: 'Access Denied',
                        description: 'Your ambassador account is not approved.',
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

    if (isCheckingAuth) {
        return (
            <div className="container mx-auto max-w-4xl px-4 py-12">
                <Skeleton className="h-64 w-full" />
            </div>
        )
    }

    if (!isAuthorized || !ambassadorData) {
        return null;
    }

    return (
        <div className="container mx-auto max-w-4xl px-4 py-12">
            <Card>
                <CardHeader>
                    <CardTitle className="text-3xl font-bold">Ambassador Dashboard</CardTitle>
                    <CardDescription>Welcome! Here are your tools to spread the word.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-8">
                    <Card className="bg-muted/50">
                        <CardHeader>
                            <CardTitle className="text-xl">Your Referral Code</CardTitle>
                            <CardDescription>Share this code with friends. You'll both get extra tokens when they sign up!</CardDescription>
                        </CardHeader>
                        <CardContent>
                             <div className="flex items-center gap-4 mt-2 p-3 rounded-lg bg-background border">
                                <p className="text-2xl font-mono tracking-widest flex-1">{ambassadorData.referralCode}</p>
                                <Button size="icon" variant="ghost" onClick={handleCopyReferralCode}>
                                    {isCopied ? <Check className="text-green-500" /> : <Copy />}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>

                     <div className="grid md:grid-cols-2 gap-6">
                        <Card>
                             <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium">Referred Users</CardTitle>
                                <Users className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">0</div>
                                <p className="text-xs text-muted-foreground">
                                    +0 this month
                                </p>
                            </CardContent>
                        </Card>
                         <Card>
                             <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium">Total Earnings</CardTitle>
                                <BarChart className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">0 Tokens</div>
                                 <p className="text-xs text-muted-foreground">
                                    From your referrals
                                </p>
                            </CardContent>
                        </Card>
                     </div>
                     <p className="text-sm text-center text-muted-foreground pt-4">More features and analytics coming soon!</p>
                </CardContent>
            </Card>
        </div>
    );
}

