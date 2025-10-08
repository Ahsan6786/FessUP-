'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createUserWithEmailAndPassword, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { useAuth, useFirestore } from '@/firebase';
import { doc, setDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { useCollegeSelection } from '@/app/layout';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { GoogleIcon } from '@/components/icons/GoogleIcon';

// Helper to generate a random referral code
const generateReferralCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export interface UserData {
    uid: string;
    email: string | null;
    name?: string;
    tokens: number;
    totalTokensEarned: number;
    totalTokensSpent: number;
    referralCode: string;
    referredBy: string | null;
    hasClaimedInitialReward: boolean;
    photoURL: string;
    role: 'user' | 'admin' | 'ambassador';
    collegeId: string | null;
    status?: 'pending' | 'approved' | 'rejected';
    createdAt: any;
}


export default function SignupClientPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('user');

  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [collegeId, setCollegeId] = useState<string | null>(null);
  const { setIsOpen: setCollegeSelectionOpen, setSignupType } = useCollegeSelection();


  useEffect(() => {
    const tab = searchParams.get('type') || 'user';
    setActiveTab(tab);
    setEmail('');

    const storedCollegeId = localStorage.getItem('selectedCollege');
    if (storedCollegeId) {
      setCollegeId(storedCollegeId);
    } else if (tab === 'user' || tab === 'ambassador') {
      toast({
        title: 'No College Selected',
        description: 'Please select your college before signing up.',
        variant: 'destructive',
      });
      router.push('/');
      setCollegeSelectionOpen(true);
    }
  }, [router, toast, searchParams, setCollegeSelectionOpen]);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !firestore) {
        toast({ title: 'An error occurred', description: 'Services not ready.', variant: 'destructive' });
        return;
    };
    if ((activeTab === 'user' || activeTab === 'ambassador') && !collegeId) {
        toast({ title: 'Please select a college', description: 'You must select a college to sign up.', variant: 'destructive' });
        setCollegeSelectionOpen(true);
        return;
    }
    
    if(activeTab === 'admin' && email !== 'ahsan.khan@mitwpu.edu.in') {
        toast({
            title: 'Admin Signup Failed',
            description: `This email is not authorized for admin signup.`,
            variant: 'destructive',
        });
        return;
    }

    setIsLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      const referralCode = generateReferralCode();
      const photoURL = `https://picsum.photos/seed/${Math.random()}/200/200`;

      const userData: UserData = {
          uid: user.uid,
          email: user.email,
          ...(activeTab === 'ambassador' && { name }),
          tokens: activeTab === 'admin' ? 1000 : 30,
          totalTokensEarned: activeTab === 'admin' ? 1000 : 30,
          totalTokensSpent: 0,
          referralCode: referralCode,
          referredBy: null,
          hasClaimedInitialReward: true,
          photoURL: photoURL,
          role: activeTab as 'user' | 'admin' | 'ambassador',
          collegeId: activeTab === 'admin' ? null : collegeId,
          createdAt: serverTimestamp(),
          ...(activeTab === 'ambassador' && { status: 'pending' }),
      };

      await setDoc(doc(firestore, 'users', user.uid), userData);

      if (activeTab === 'admin') {
        toast({ title: 'Admin account created successfully!' });
        router.push('/admin');
      } else if (activeTab === 'ambassador') {
        toast({ title: 'Application Submitted!', description: 'Your ambassador application is now pending review.' });
        await auth.signOut();
        router.push('/login?type=ambassador');
      } else {
        toast({ title: 'Account created successfully! 30 tokens awarded.' });
        new Audio('/m.mp3').play();
        router.push(`/college/${collegeId}`);
      }

    } catch (error: any) {
      toast({
        title: 'Signup failed',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
        setIsLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    if (!auth || !firestore) return;
    if ((activeTab === 'user' || activeTab === 'ambassador') && !collegeId) {
        toast({ title: 'Please select a college first', variant: 'destructive' });
        setCollegeSelectionOpen(true);
        return;
    }
    setIsGoogleLoading(true);
    try {
        const provider = new GoogleAuthProvider();
        const result = await signInWithPopup(auth, provider);
        const user = result.user;

        const userDocRef = doc(firestore, 'users', user.uid);
        const userDocSnap = await getDoc(userDocRef);

        if (userDocSnap.exists()) {
            toast({ title: 'Account Exists', description: 'This Google account is already registered. Please log in.', variant: 'destructive' });
            router.push('/login');
            return;
        }

        const referralCode = generateReferralCode();
        const photoURL = user.photoURL || `https://picsum.photos/seed/${Math.random()}/200/200`;

        const userData: UserData = {
            uid: user.uid,
            email: user.email,
            name: user.displayName || '',
            tokens: 30,
            totalTokensEarned: 30,
            totalTokensSpent: 0,
            referralCode: referralCode,
            referredBy: null,
            hasClaimedInitialReward: true,
            photoURL: photoURL,
            role: 'user', // Google sign up is for users only
            collegeId: collegeId,
            createdAt: serverTimestamp(),
        };

        await setDoc(userDocRef, userData);
        toast({ title: 'Account created! 30 tokens awarded.' });
        new Audio('/m.mp3').play();
        router.push(`/college/${collegeId}`);
        
    } catch(error: any) {
        toast({ title: 'Google Sign-Up Failed', description: error.message, variant: 'destructive' });
    } finally {
        setIsGoogleLoading(false);
    }
  };

  const handleTabChange = (value: string) => {
      router.push(`/signup?type=${value}`);
  }

  const handleLoginClick = (e: React.MouseEvent) => {
    e.preventDefault();
    router.push(`/login?type=${activeTab}`);
  }

  return (
    <div className="container flex flex-col items-center justify-center py-12">
        <div className="w-full max-w-sm mb-4">
            <Button variant="outline" onClick={() => router.push('/')} className="w-full">
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to Home
            </Button>
        </div>
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Create an Account</CardTitle>
          <CardDescription>
             Join as a User, Ambassador, or Admin.
          </CardDescription>
        </CardHeader>
        <CardContent>
            <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="user">User</TabsTrigger>
                    <TabsTrigger value="ambassador">Ambassador</TabsTrigger>
                    <TabsTrigger value="admin">Admin</TabsTrigger>
                </TabsList>

                {activeTab === 'user' && (
                     <div className="pt-6">
                        <Button variant="outline" className="w-full" onClick={handleGoogleSignUp} disabled={isLoading || isGoogleLoading || !collegeId}>
                           {isGoogleLoading ? 'Signing up...' : <GoogleIcon className="h-5 w-5" />}
                        </Button>
                    </div>
                )}
                 
                <div className="flex items-center gap-4 my-6">
                    <Separator className="flex-1" />
                    <span className="text-xs text-muted-foreground">OR</span>
                    <Separator className="flex-1" />
                </div>

                <form onSubmit={handleSignup} className="space-y-4">
                    {activeTab === 'ambassador' && (
                        <div className="space-y-2">
                            <Label htmlFor="name">Full Name</Label>
                            <Input
                                id="name"
                                type="text"
                                placeholder="Your full name"
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                disabled={isLoading || isGoogleLoading}
                            />
                        </div>
                    )}
                    <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                        id="email"
                        type="email"
                        placeholder="m@example.com"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={isLoading || isGoogleLoading}
                    />
                    {activeTab === 'admin' && <p className="text-xs text-muted-foreground">Only the authorized admin can register.</p>}
                    </div>
                    <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input
                        id="password"
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Must be at least 6 characters"
                        disabled={isLoading || isGoogleLoading}
                    />
                    </div>
                    <Button type="submit" className="w-full" disabled={isLoading || isGoogleLoading || ((activeTab === 'user' || activeTab === 'ambassador') && !collegeId)}>
                        {isLoading ? 'Creating account...' : `Sign Up as ${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}`}
                    </Button>
                </form>
            </Tabs>
        </CardContent>
        <CardFooter className="flex flex-col gap-2 justify-center text-sm">
            <p>
                Already have an account?{' '}
                <Button variant="link" className="p-0 h-auto text-primary" onClick={handleLoginClick}>
                    Login
                </Button>
            </p>
        </CardFooter>
      </Card>
    </div>
  );
}
