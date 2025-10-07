
'use client';

import { useState, useEffect } from 'react';
import { useFirestore, useUser } from '@/firebase';
import { doc, onSnapshot, updateDoc, increment, Timestamp } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { Gem, CheckCircle, Crown, Star, Sparkles, Ghost, Shield, LifeBuoy, Paintbrush, Camera, Flame, Heart } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import type { User } from '@/lib/types';
import { PremiumBadge } from '@/components/PremiumBadge';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { differenceInSeconds } from 'date-fns';


const badges = [
    { id: 'crown', icon: <Crown className="w-8 h-8" />, label: 'Royalty' },
    { id: 'star', icon: <Star className="w-8 h-8" />, label: 'Star' },
    { id: 'sparkles', icon: <Sparkles className="w-8 h-8" />, label: 'Sparkler' },
    { id: 'ghost', icon: <Ghost className="w-8 h-8" />, label: 'Spooky' },
    { id: 'shield', icon: <Shield className="w-8 h-8" />, label: 'Guardian' },
    { id: 'gem', icon: <Gem className="w-8 h-8" />, label: 'Gem' },
    { id: 'flame', icon: <Flame className="w-8 h-8" />, label: 'Fiery' },
    { id: 'heart', icon: <Heart className="w-8 h-8" />, label: 'Heart' },
];

const Countdown = ({ expiryDate }: { expiryDate: Date }) => {
    const [timeLeft, setTimeLeft] = useState({
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 0,
    });

    useEffect(() => {
        const interval = setInterval(() => {
            const now = new Date();
            const totalSeconds = differenceInSeconds(expiryDate, now);

            if (totalSeconds <= 0) {
                setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
                clearInterval(interval);
                return;
            }

            const days = Math.floor(totalSeconds / (3600 * 24));
            const hours = Math.floor((totalSeconds % (3600 * 24)) / 3600);
            const minutes = Math.floor((totalSeconds % 3600) / 60);
            const seconds = Math.floor(totalSeconds % 60);
            setTimeLeft({ days, hours, minutes, seconds });
        }, 1000);

        return () => clearInterval(interval);
    }, [expiryDate]);

    return (
        <div className="flex justify-center gap-4 text-center">
            <div>
                <p className="text-2xl font-bold">{String(timeLeft.days).padStart(2, '0')}</p>
                <p className="text-xs text-muted-foreground">Days</p>
            </div>
            <div>
                <p className="text-2xl font-bold">{String(timeLeft.hours).padStart(2, '0')}</p>
                <p className="text-xs text-muted-foreground">Hours</p>
            </div>
            <div>
                <p className="text-2xl font-bold">{String(timeLeft.minutes).padStart(2, '0')}</p>
                <p className="text-xs text-muted-foreground">Minutes</p>
            </div>
            <div>
                <p className="text-2xl font-bold">{String(timeLeft.seconds).padStart(2, '0')}</p>
                <p className="text-xs text-muted-foreground">Seconds</p>
            </div>
        </div>
    );
};


export default function PremiumPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();

  const [userData, setUserData] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [selectedBadge, setSelectedBadge] = useState<string | undefined>(undefined);

  const isPremium = userData?.premiumEndDate && userData.premiumEndDate.toDate() > new Date();

  useEffect(() => {
    if (isUserLoading) return;
    if (!user) {
      router.push('/login');
      return;
    }
    if (!firestore) return;

    const userDocRef = doc(firestore, 'users', user.uid);
    const unsubscribe = onSnapshot(userDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as User;
        setUserData(data);
        setSelectedBadge(data.premiumBadge);
      } else {
        toast({ title: 'Error', description: 'User data not found.', variant: 'destructive' });
      }
      setIsLoading(false);
    }, (error) => {
        const contextualError = new FirestorePermissionError({operation: 'get', path: userDocRef.path});
        errorEmitter.emit('permission-error', contextualError);
        setIsLoading(false);
    });

    return () => unsubscribe();
  }, [user, isUserLoading, firestore, router, toast]);

  const handleUpgradeClick = () => {
    router.push('/payment');
  }

  const handleSelectBadge = async (badgeId: string) => {
      if (!user || !firestore || !isPremium) return;
      setSelectedBadge(badgeId);
      const userDocRef = doc(firestore, 'users', user.uid);
      try {
          await updateDoc(userDocRef, { premiumBadge: badgeId });
          toast({ title: 'Badge Updated!', description: `You are now rocking the ${badgeId} badge.`});
      } catch(error) {
          const contextualError = new FirestorePermissionError({operation: 'update', path: userDocRef.path, requestResourceData: {premiumBadge: badgeId}});
          errorEmitter.emit('permission-error', contextualError);
          setSelectedBadge(userData?.premiumBadge); // Revert on error
      }
  }

  if (isLoading) {
      return (
          <div className="px-4 py-8 sm:px-6 lg:px-8">
              <Skeleton className="h-96 w-full" />
          </div>
      )
  }

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <header className="text-center mb-10">
        <h1 className="text-4xl font-extrabold tracking-tighter bg-gradient-to-r from-yellow-400 via-yellow-500 to-orange-500 text-transparent bg-clip-text">
            FessUp! Premium
        </h1>
        <p className="text-muted-foreground mt-2 max-w-xl mx-auto">Unlock exclusive features, get more tokens, and stand out from the crowd.</p>
      </header>

      {isPremium && userData?.premiumEndDate ? (
        <div className="space-y-8">
            <Card className="max-w-3xl mx-auto">
                <CardHeader className="text-center">
                    <CardTitle className="text-2xl flex items-center justify-center gap-2">
                        <CheckCircle className="text-green-500"/>
                        You are a Premium Member!
                    </CardTitle>
                    <CardDescription>
                        Your subscription is active. Time remaining:
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Countdown expiryDate={userData.premiumEndDate.toDate()} />
                </CardContent>
            </Card>

            <Card className="max-w-3xl mx-auto">
                <CardHeader className="text-center">
                    <h3 className="text-2xl font-bold">Choose Your Badge</h3>
                    <p className="text-muted-foreground">Select a badge to show off your premium status.</p>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        {badges.map(badge => (
                            <div 
                                key={badge.id}
                                onClick={() => handleSelectBadge(badge.id)}
                                className={cn(
                                    'relative p-4 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all duration-300 rounded-xl border-2',
                                    'bg-card hover:border-primary/50',
                                    selectedBadge === badge.id 
                                        ? 'border-primary ring-4 ring-primary/30' 
                                        : 'border-transparent'
                                )}
                            >
                                <div className="text-yellow-400 p-4 bg-gradient-to-br from-yellow-400/10 to-transparent rounded-full">
                                    {badge.icon}
                                </div>
                                <p className="font-semibold text-lg">{badge.label}</p>
                                {selectedBadge === badge.id && (
                                    <div className="absolute top-2 right-2 p-1 bg-primary rounded-full text-primary-foreground">
                                        <CheckCircle className="w-4 h-4"/>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        </div>
      ) : (
        <Card className="max-w-3xl mx-auto overflow-hidden shadow-2xl">
            <div className="p-8 bg-gradient-to-br from-gray-900 to-black text-white">
                <h2 className="text-3xl font-bold mb-2">Upgrade to Premium</h2>
                <p className="text-5xl font-extrabold mb-4">₹99 <span className="text-lg font-normal text-muted-foreground">/ month</span></p>
                <p className="text-muted-foreground mb-6">Get a lifetime of premium benefits with a single purchase.</p>
                <ul className="space-y-4">
                    <li className="flex items-center gap-3">
                        <Gem className="text-yellow-400 w-5 h-5"/>
                        <span><span className="font-bold">150 Bonus Tokens</span> Instantly</span>
                    </li>
                    <li className="flex items-center gap-3">
                        <CheckCircle className="text-yellow-400 w-5 h-5"/>
                        <span>Exclusive <span className="font-bold">Premium Badge</span> next to your name</span>
                    </li>
                     <li className="flex items-center gap-3">
                        <Camera className="text-yellow-400 w-5 h-5"/>
                        <span>Confess with <span className="font-bold">Photos</span></span>
                    </li>
                    <li className="flex items-center gap-3">
                        <Paintbrush className="text-yellow-400 w-5 h-5"/>
                        <span>Exclusive <span className="font-bold">App Themes</span></span>
                    </li>
                    <li className="flex items-center gap-3">
                        <Shield className="text-yellow-400 w-5 h-5"/>
                        <span>Become eligible for the <span className="font-bold">College Ambassador</span> role</span>
                    </li>
                    <li className="flex items-center gap-3">
                        <LifeBuoy className="text-yellow-400 w-5 h-5"/>
                        <span><span className="font-bold">Priority Support</span></span>
                    </li>
                     <li className="flex items-center gap-3">
                        <Sparkles className="text-yellow-400 w-5 h-5"/>
                        <span>More features coming soon!</span>
                    </li>
                </ul>
            </div>
            <div className="p-8 bg-card">
                <Button 
                    size="lg" 
                    className="w-full font-bold text-lg bg-yellow-500 text-black hover:bg-yellow-600"
                    onClick={handleUpgradeClick}
                    disabled={isUpgrading}
                >
                    {isUpgrading ? 'Upgrading...' : 'Upgrade Now & Get 150 Tokens'}
                </Button>
            </div>
        </Card>
      )}
    </div>
  );
}

    