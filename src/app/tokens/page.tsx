
'use client';

import { useState, useEffect } from 'react';
import { useFirestore, useUser } from '@/firebase';
import {
  doc,
  getDoc,
  updateDoc,
  increment,
  runTransaction,
  collection,
  query,
  where,
  getDocs,
  onSnapshot,
  writeBatch,
  serverTimestamp,
  addDoc,
} from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { Coins, Gift, Copy, Check, Ticket, Star, Share2, IndianRupee } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import type { User, PayoutRequest } from '@/lib/types';


interface UserData extends User {
  uid: string;
  tokens: number;
  totalTokensEarned: number;
  totalTokensSpent: number;
  referralCode: string;
  referredBy: string | null;
  hasClaimedInitialReward: boolean;
  referralEarnings: number;
  upiId?: string;
}

export default function TokensPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();

  const [userData, setUserData] = useState<UserData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCopied, setIsCopied] = useState(false);
  const [referralCodeInput, setReferralCodeInput] = useState('');
  const [isApplyingCode, setIsApplyingCode] = useState(false);
  const [isClaimingReward, setIsClaimingReward] = useState(false);
  const [isPayoutDialogOpen, setIsPayoutDialogOpen] = useState(false);
  const [upiId, setUpiId] = useState('');
  const [isRequestingPayout, setIsRequestingPayout] = useState(false);
  const [hasPendingPayout, setHasPendingPayout] = useState(false);
  const [pendingPayouts, setPendingPayouts] = useState<PayoutRequest[]>([]);

  useEffect(() => {
    if (isUserLoading) return;
    if (!user) {
      router.push('/login');
      return;
    }
    if (!firestore) return;

    const userDocRef = doc(firestore, 'users', user.uid);
    const unsubscribeUser = onSnapshot(userDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = { uid: docSnap.id, ...docSnap.data() } as UserData;
        setUserData(data);
        setUpiId(data.upiId || '');
      } else {
        toast({ title: 'Error', description: 'User data not found.', variant: 'destructive' });
      }
      setIsLoading(false);
    }, (error) => {
        console.error("Error fetching user data:", error);
        toast({ title: 'Error', description: 'Could not fetch your data.', variant: 'destructive' });
        setIsLoading(false);
    });

    const payoutQuery = query(collection(firestore, 'payoutRequests'), where('userId', '==', user.uid), where('status', '==', 'pending'));
    const unsubscribePayouts = onSnapshot(payoutQuery, (snapshot) => {
        const payouts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PayoutRequest));
        setPendingPayouts(payouts);
        setHasPendingPayout(payouts.length > 0);
    });

    return () => {
        unsubscribeUser();
        unsubscribePayouts();
    };
  }, [user, isUserLoading, firestore, router, toast]);

  const handleCopyReferralCode = () => {
    if (!userData?.referralCode) return;
    navigator.clipboard.writeText(userData.referralCode);
    setIsCopied(true);
    toast({ title: 'Copied to clipboard!' });
    setTimeout(() => setIsCopied(false), 2000);
  };
  
  const handleShareCode = async () => {
    if (!userData?.referralCode) return;

    const shareData = {
        title: "Join me on FessUp!",
        text: `Join me on FessUp! and get 30 FREE tokens. Use my referral code: ${userData.referralCode}`,
        url: window.location.origin
    };

    try {
        if (navigator.share) {
            await navigator.share(shareData);
        } else {
            // Fallback for browsers that don't support the Share API
            navigator.clipboard.writeText(`${shareData.text}\nGet the app here: ${shareData.url}`);
            toast({ title: 'Link Copied!', description: 'Share link copied to your clipboard.'});
        }
    } catch (error: any) {
        // Don't show an error if the user cancels the share dialog.
        if (error.name === 'AbortError' || error.name === 'NotAllowedError') {
          return;
        }
        console.error("Error sharing:", error);
        toast({ title: 'Could not share', description: 'There was an error trying to share.', variant: 'destructive'});
    }
  };

  const handleClaimReward = async () => {
    if (!user || !firestore || !userData || userData.hasClaimedInitialReward) return;
    setIsClaimingReward(true);
    const userDocRef = doc(firestore, 'users', user.uid);
    try {
      await updateDoc(userDocRef, {
        tokens: increment(30),
        totalTokensEarned: increment(30),
        hasClaimedInitialReward: true,
      });
      toast({ title: 'Reward Claimed!', description: '30 tokens have been added to your account.' });
    } catch (error) {
      const permissionError = new FirestorePermissionError({
          path: userDocRef.path,
          operation: 'update',
          requestResourceData: {
              tokens: increment(30),
              totalTokensEarned: increment(30),
              hasClaimedInitialReward: true,
          }
      });
      errorEmitter.emit('permission-error', permissionError);
    } finally {
        setIsClaimingReward(false);
    }
  };

  const handleApplyReferralCode = async () => {
    if (!user || !firestore || !referralCodeInput.trim()) return;
    if (userData?.referredBy) {
        toast({ title: 'Already Referred', description: 'You have already used a referral code.', variant: 'destructive' });
        return;
    }
    if (userData?.referralCode === referralCodeInput.trim()) {
        toast({ title: 'Cannot use own code', description: 'You cannot use your own referral code.', variant: 'destructive' });
        return;
    }

    setIsApplyingCode(true);
    
    const referralCode = referralCodeInput.trim();
    const usersRef = collection(firestore, 'users');
    const q = query(usersRef, where('referralCode', '==', referralCode));
    
    try {
        const querySnapshot = await getDocs(q);
        if (querySnapshot.empty) {
            toast({ title: 'Invalid Code', description: 'This referral code does not exist.', variant: 'destructive' });
            setIsApplyingCode(false);
            return;
        }

        const referrerDoc = querySnapshot.docs[0];
        const referrerId = referrerDoc.id;
        const referrerData = referrerDoc.data() as UserData;
        const referrerDocRef = doc(firestore, 'users', referrerId);
        const currentUserDocRef = doc(firestore, 'users', user.uid);
        
        await runTransaction(firestore, async (transaction) => {
            const currentUserSnap = await transaction.get(currentUserDocRef);
            if (!currentUserSnap.exists() || currentUserSnap.data().referredBy) {
                throw new Error("You have already used a referral code.");
            }

            // Give tokens to the current user
            transaction.update(currentUserDocRef, {
                tokens: increment(30),
                totalTokensEarned: increment(30),
                referredBy: referrerId,
            });

            // Give reward to referrer
            const rewardAmount = referrerData.role === 'ambassador' ? 30 : 30; // 30 tokens for both
            const earningsAmount = referrerData.role === 'ambassador' ? 0 : 5; // 5 rupees for normal user

            transaction.update(referrerDocRef, {
                tokens: increment(rewardAmount),
                totalTokensEarned: increment(rewardAmount),
                referralEarnings: increment(earningsAmount),
                referredUsersCount: increment(1),
            });
        });

        toast({ title: 'Success!', description: `You received 30 tokens. Your friend has been rewarded as well!` });
        setReferralCodeInput('');
    } catch (error) {
        const permissionError = new FirestorePermissionError({
            path: `/users/{userId}`, 
            operation: 'update',
            requestResourceData: { 
                tokens: 'increment(30)',
                referredBy: '{referrerId}',
            },
        });
        errorEmitter.emit('permission-error', permissionError);
    } finally {
        setIsApplyingCode(false);
    }
  };

  const handleRequestPayout = async () => {
    if (!user || !firestore || !userData || !upiId.trim()) {
        toast({ title: 'UPI ID is required.', variant: 'destructive' });
        return;
    }

    setIsRequestingPayout(true);
    const batch = writeBatch(firestore);
    
    const userDocRef = doc(firestore, 'users', user.uid);
    batch.update(userDocRef, { upiId: upiId.trim() });
    
    const payoutRequestRef = doc(collection(firestore, 'payoutRequests'));
    const requestData: Omit<PayoutRequest, 'id'> = {
        userId: user.uid,
        amount: userData.referralEarnings,
        upiId: upiId.trim(),
        status: 'pending',
        requestedAt: serverTimestamp() as any,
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


  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold tracking-tighter bg-gradient-to-r from-primary to-blue-400 text-transparent bg-clip-text">Tokens & Referrals</h1>
        <p className="text-muted-foreground mt-2">Manage your tokens and referral earnings.</p>
      </div>
      
      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : userData ? (
        <div className="grid gap-8 md:grid-cols-2">
            <div className="md:col-span-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-lg">
                            <Coins />
                            Token Balance
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-3 gap-4 text-center">
                        <div>
                            <p className="text-4xl font-bold">{userData.tokens}</p>
                            <p className="text-sm text-muted-foreground">Available</p>
                        </div>
                         <div>
                            <p className="text-4xl font-bold text-green-500">{userData.totalTokensEarned}</p>
                            <p className="text-sm text-muted-foreground">Total Earned</p>
                        </div>
                         <div>
                            <p className="text-4xl font-bold text-destructive">{userData.totalTokensSpent}</p>
                            <p className="text-sm text-muted-foreground">Total Spent</p>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Card className="md:col-span-2 bg-gradient-to-br from-primary to-blue-500 text-primary-foreground p-6 relative overflow-hidden flex flex-col justify-between shadow-lg">
                <div className="absolute -top-4 -right-4 w-24 h-24 bg-white/10 rounded-full"></div>
                <div className="absolute -bottom-8 -left-8 w-32 h-32 border-4 border-dashed border-white/20 rounded-full"></div>
                <div>
                    <CardTitle className="text-2xl flex items-center gap-2">
                        <Ticket /> Your Referral Voucher
                    </CardTitle>
                    <CardDescription className="text-primary-foreground/80 mt-1">Share this code. You get rewards, your friend gets 30 tokens!</CardDescription>
                </div>
                <div className="flex items-center gap-2 mt-6 p-3 rounded-lg bg-black/20 border border-dashed border-white/30">
                    <Input readOnly value={userData.referralCode} className="bg-transparent border-0 text-2xl font-mono tracking-widest flex-1 text-white placeholder:text-white/70 focus-visible:ring-0 focus-visible:ring-offset-0"/>
                    <Button size="icon" variant="ghost" className="hover:bg-white/20" onClick={handleCopyReferralCode}>
                        {isCopied ? <Check className="text-green-400" /> : <Copy />}
                    </Button>
                     <Button size="icon" variant="ghost" className="hover:bg-white/20" onClick={handleShareCode}>
                        <Share2 />
                    </Button>
                </div>
            </Card>


            <Card>
                 <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Star /> Apply Referral Code
                    </CardTitle>
                    <CardDescription>Enter a friend's code to earn 30 bonus tokens.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center gap-2">
                        <Input 
                            placeholder="Enter code" 
                            value={referralCodeInput}
                            onChange={(e) => setReferralCodeInput(e.target.value)}
                            disabled={isApplyingCode || !!userData.referredBy}
                        />
                        <Button 
                            onClick={handleApplyReferralCode} 
                            disabled={isApplyingCode || !!userData.referredBy || !referralCodeInput.trim()}
                        >
                            {isApplyingCode ? '...' : 'Apply'}
                        </Button>
                    </div>
                     {userData.referredBy && <p className="text-sm text-green-500 mt-2 font-semibold">You've already been referred!</p>}
                </CardContent>
            </Card>

            <Card className="bg-gradient-to-r from-green-500/10 to-transparent border-green-500/30">
                <CardHeader>
                     <CardTitle className="flex items-center gap-2 text-lg">
                        <Gift className="text-green-500" />
                        Welcome Reward
                    </CardTitle>
                    <CardDescription>Congratulations on joining! You have been awarded 30 tokens to get you started.</CardDescription>
                </CardHeader>
                <CardContent className="flex justify-between items-center">
                    <p className="font-bold text-green-500">+30 Tokens</p>
                    <Button 
                        disabled={true}
                        variant="secondary"
                    >
                        Claimed
                    </Button>
                </CardContent>
            </Card>
            
            <Card className="md:col-span-2">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <IndianRupee />
                        Premium Referral Earnings
                    </CardTitle>
                    <CardDescription>Earn real money when your friends buy premium!</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="text-center p-6 bg-muted rounded-xl">
                        <p className="text-muted-foreground">Available to Withdraw</p>
                        <p className="text-4xl font-extrabold text-primary">₹{userData.referralEarnings || 0}</p>
                    </div>
                     <Button
                        className="w-full"
                        size="lg"
                        onClick={() => setIsPayoutDialogOpen(true)}
                        disabled={(userData.referralEarnings || 0) < 50 || hasPendingPayout}
                    >
                        {hasPendingPayout ? 'Payout Request Pending...' : 'Request Payout'}
                    </Button>
                    <div className="text-sm text-muted-foreground space-y-1 text-center">
                        <p><span className="font-semibold text-card-foreground">How it works:</span> You earn ₹5 for every referred user who purchases Premium.</p>
                        <p><span className="font-semibold text-card-foreground">Payouts:</span> Your first payout is available once you reach ₹50. Payouts are processed by admin.</p>
                    </div>
                </CardContent>
            </Card>

        </div>
      ) : (
          <div className="text-center py-16 border-2 border-dashed rounded-lg">
            <h2 className="mt-4 text-xl font-semibold">Could not load data</h2>
            <p className="mt-2 text-muted-foreground">
              There was an issue fetching your token and referral information.
            </p>
          </div>
      )}
       <Dialog open={isPayoutDialogOpen} onOpenChange={setIsPayoutDialogOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Request Payout</DialogTitle>
                    <DialogDescription>
                        Enter your UPI ID to receive your payment of ₹{userData?.referralEarnings || 0}. The UPI ID will be saved for future requests.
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
    </div>
  );
}
