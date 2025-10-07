
'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { signInWithEmailAndPassword, sendPasswordResetEmail, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { useAuth, useFirestore } from '@/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ArrowLeft } from 'lucide-react';
import type { UserData } from '../signup/page';
import { Separator } from '@/components/ui/separator';
import { GoogleIcon } from '@/components/icons/GoogleIcon';

const ADMIN_EMAIL = "ahsan.khan@mitwpu.edu.in";

const generateReferralCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('user');
  
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const { setIsOpen: setCollegeSelectionOpen, setSignupType } = useCollegeSelection();

   useEffect(() => {
    const tab = searchParams.get('type') || 'user';
    setActiveTab(tab);
    setEmail('');
  }, [searchParams]);

  const handleSuccessfulLogin = (userData: any) => {
    if (userData.role === 'admin') {
      toast({ title: 'Admin login successful!' });
      router.push('/admin');
    } else if (userData.role === 'ambassador') {
      if (userData.status === 'approved') {
        toast({ title: 'Ambassador login successful!' });
        new Audio('/m.mp3').play();
        sessionStorage.setItem('showAmbassadorWelcome', 'true');
        sessionStorage.setItem('ambassadorName', userData.name || '');
        router.push('/ambassador');
      } else {
        toast({ title: `Application ${userData.status}`, description: `Your ambassador application is ${userData.status}.` });
        auth?.signOut();
      }
    } else {
      if (userData.collegeId) {
        toast({ title: 'Login successful!' });
        new Audio('/m.mp3').play();
        router.push(`/college/${userData.collegeId}`);
      } else {
        toast({ title: 'College not selected', description: 'Please select your college to continue.', variant: 'destructive' });
        setCollegeSelectionOpen(true);
      }
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !firestore) return;
    setIsLoading(true);
    
    const isAmbassadorLogin = activeTab === 'ambassador';
    const isAdminLogin = activeTab === 'admin';

    if (isAdminLogin && email !== ADMIN_EMAIL) {
        toast({
            title: 'Admin Login Failed',
            description: 'This email is not authorized for admin access.',
            variant: 'destructive',
        });
        setIsLoading(false);
        return;
    }

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      const userDocRef = doc(firestore, 'users', user.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (!userDocSnap.exists()) {
          throw new Error('User data not found.');
      }

      const userData = userDocSnap.data();

       if ((isAmbassadorLogin && userData.role !== 'ambassador') || (isAdminLogin && userData.role !== 'admin') || (!isAmbassadorLogin && !isAdminLogin && userData.role !== 'user')) {
         throw new Error('Please use the correct login tab for your role.');
      }
      
      handleSuccessfulLogin(userData);

    } catch (error: any) {
      toast({
        title: 'Login failed',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
        setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!auth || !firestore) return;
    setIsGoogleLoading(true);

    try {
        const provider = new GoogleAuthProvider();
        const result = await signInWithPopup(auth, provider);
        const user = result.user;

        const userDocRef = doc(firestore, 'users', user.uid);
        const userDocSnap = await getDoc(userDocRef);

        if (userDocSnap.exists()) {
            // Existing user
            handleSuccessfulLogin(userDocSnap.data());
        } else {
            // New user, prompt for college selection then create user doc
            const storedCollegeId = localStorage.getItem('selectedCollege');
            if (storedCollegeId) {
                 const referralCode = generateReferralCode();
                const photoURL = user.photoURL || `https://picsum.photos/seed/${Math.random()}/200/200`;

                const newUser: UserData = {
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
                    role: 'user',
                    collegeId: storedCollegeId,
                    createdAt: serverTimestamp(),
                };
                await setDoc(userDocRef, newUser);
                handleSuccessfulLogin(newUser);
            } else {
                toast({ title: 'Welcome!', description: 'Please select your college to complete signup.' });
                setSignupType('user');
                setCollegeSelectionOpen(true);
            }
        }
    } catch (error: any) {
        toast({ title: 'Google Sign-In Failed', description: error.message, variant: 'destructive' });
    } finally {
        setIsGoogleLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!auth) return;
    if (!email) {
      toast({
        title: 'Email required',
        description: 'Please enter your email address to reset your password.',
        variant: 'destructive',
      });
      return;
    }
    setIsLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      toast({
        title: 'Password Reset Email Sent',
        description: 'Please check your email (and spam folder) for password reset instructions.',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUpClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if(activeTab === 'user' || activeTab === 'ambassador') {
        setSignupType(activeTab);
        setCollegeSelectionOpen(true);
    } else {
        router.push(`/signup?type=${activeTab}`);
    }
  }

  const handleTabChange = (value: string) => {
      router.push(`/login?type=${value}`);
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
          <CardTitle className="text-2xl">Welcome Back!</CardTitle>
          <CardDescription>
            Select your role and enter your credentials to log in.
          </CardDescription>
        </CardHeader>
        <CardContent>
            <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="user">User</TabsTrigger>
                    <TabsTrigger value="ambassador">Ambassador</TabsTrigger>
                    <TabsTrigger value="admin">Admin</TabsTrigger>
                </TabsList>
                <div className="pt-6">
                    <Button variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={isLoading || isGoogleLoading}>
                        {isGoogleLoading ? 'Signing in...' : <GoogleIcon className="h-5 w-5" />}
                    </Button>
                </div>

                <div className="flex items-center gap-4 my-6">
                    <Separator className="flex-1" />
                    <span className="text-xs text-muted-foreground">OR</span>
                    <Separator className="flex-1" />
                </div>
                
                <form onSubmit={handleLogin} className="space-y-4">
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
                    </div>
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="password">Password</Label>
                            <Button
                                type="button"
                                variant="link"
                                className="px-0 h-auto text-xs text-primary"
                                onClick={handleForgotPassword}
                                disabled={isLoading || isGoogleLoading}
                            >
                                Forgot Password?
                            </Button>
                        </div>
                    <Input
                        id="password"
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                         disabled={isLoading || isGoogleLoading}
                    />
                    </div>
                    <Button type="submit" className="w-full" disabled={isLoading || isGoogleLoading}>
                    {isLoading ? 'Logging in...' : `Login as ${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}`}
                    </Button>
                </form>
            </Tabs>
        </CardContent>
        <CardFooter className="flex flex-col gap-4 justify-center text-sm">
            <p>
                Don't have an account?{' '}
                <Button
                    type="button"
                    variant="link"
                    className="p-0 h-auto text-primary"
                    onClick={handleSignUpClick}
                >
                    Sign Up
                </Button>
            </p>
        </CardFooter>
      </Card>
    </div>
  );
}
