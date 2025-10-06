
'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { useAuth, useFirestore } from '@/firebase';
import { doc, setDoc } from 'firebase/firestore';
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

const ADMIN_EMAIL = "ahsan.khan@mitwpu.edu.in";

// Helper to generate a random referral code
const generateReferralCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}

interface UserData {
    uid: string;
    email: string | null;
    anonymousId: string;
    tokens: number;
    totalTokensEarned: number;
    totalTokensSpent: number;
    referralCode: string;
    referredBy: string | null;
    hasClaimedInitialReward: boolean;
    photoURL: string;
    role: 'user' | 'admin';
    collegeId: string | null;
}


export default function SignupPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAdminSignup, setIsAdminSignup] = useState(false);
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [collegeId, setCollegeId] = useState<string | null>(null);

  useEffect(() => {
    const isAdmin = searchParams.get('admin') === 'true';
    setIsAdminSignup(isAdmin);

    if (!isAdmin) {
        const storedCollegeId = localStorage.getItem('selectedCollege');
        if (!storedCollegeId) {
          toast({
            title: 'No College Selected',
            description: 'Please select a college before signing up.',
            variant: 'destructive',
          });
          router.push('/');
        } else {
          setCollegeId(storedCollegeId);
        }
    }
  }, [router, toast, searchParams]);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !firestore) {
        toast({ title: 'An error occurred', description: 'Services not ready.', variant: 'destructive' });
        return;
    };
     if (!isAdminSignup && !collegeId) {
        toast({ title: 'An error occurred', description: 'College not selected.', variant: 'destructive' });
        return;
    }
    
    if(isAdminSignup && email !== ADMIN_EMAIL) {
        toast({
            title: 'Admin Signup Failed',
            description: `Only ${ADMIN_EMAIL} can sign up as an admin.`,
            variant: 'destructive',
        });
        return;
    }

    setIsLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      const anonymousId = `Mystry${Math.floor(Math.random() * 9999999) + 1}`;
      const referralCode = generateReferralCode();
      const photoURL = `https://picsum.photos/seed/${Math.random()}/200/200`;

      const userData: UserData = {
          uid: user.uid,
          email: user.email,
          anonymousId: anonymousId,
          tokens: isAdminSignup ? 1000 : 30,
          totalTokensEarned: isAdminSignup ? 1000 : 30,
          totalTokensSpent: 0,
          referralCode: referralCode,
          referredBy: null,
          hasClaimedInitialReward: true,
          photoURL: photoURL,
          role: isAdminSignup ? 'admin' : 'user',
          collegeId: isAdminSignup ? null : collegeId,
      };

      await setDoc(doc(firestore, 'users', user.uid), userData);

      if (isAdminSignup) {
        toast({ title: 'Admin account created successfully!' });
        router.push('/admin');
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
      setIsLoading(false);
    }
  };

  return (
    <div className="container flex flex-col items-center justify-center py-12">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">{isAdminSignup ? 'Admin Sign Up' : 'Sign Up'}</CardTitle>
          <CardDescription>
            {isAdminSignup ? `Create the admin account for ${ADMIN_EMAIL}.` : 'Create an anonymous account to join the conversation.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSignup} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="m@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isAdminSignup && email !== '' && email !== ADMIN_EMAIL}
              />
               {isAdminSignup && <p className="text-xs text-muted-foreground">Only {ADMIN_EMAIL} can be registered as an admin.</p>}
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
              />
            </div>
            <Button type="submit" className="w-full" disabled={isLoading || (!isAdminSignup && !collegeId)}>
              {isLoading ? 'Creating account...' : 'Sign Up'}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col gap-2 justify-center text-sm">
            <p>
                Already have an account?{' '}
                <Link href={isAdminSignup ? "/login?admin=true" : "/login"} className="underline text-primary">
                Login
                </Link>
            </p>
             <p>
                {isAdminSignup ? 'Not an admin? ' : 'Are you an admin? '}
                <Link href={isAdminSignup ? "/signup" : "/signup?admin=true"} className="underline text-primary">
                    {isAdminSignup ? 'Sign up as User' : 'Sign up as Admin'}
                </Link>
             </p>
        </CardFooter>
      </Card>
    </div>
  );
}
