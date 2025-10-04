
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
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
import { ArrowLeft } from 'lucide-react';

// Helper to generate a random referral code
const generateReferralCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}


export default function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  const [collegeId, setCollegeId] = useState<string | null>(null);

  useEffect(() => {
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
  }, [router, toast]);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !firestore || !collegeId) {
        toast({
            title: 'An error occurred',
            description: 'Services not ready or college not selected.',
            variant: 'destructive',
        });
        return;
    };
    if (name.trim().length === 0) {
      toast({
        title: 'Name is required',
        description: 'Please enter your name.',
        variant: 'destructive',
      });
      return;
    }
    setIsLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Generate anonymous ID & referral code
      const anonymousId = `Mystry${Math.floor(Math.random() * 9999999) + 1}`;
      const referralCode = generateReferralCode();

      // Create a user document in Firestore with token data
      await setDoc(doc(firestore, 'users', user.uid), {
          uid: user.uid,
          name: name,
          email: user.email,
          collegeId: collegeId,
          anonymousId: anonymousId,
          tokens: 0, // Start with 0, user needs to claim initial reward
          totalTokensEarned: 0,
          totalTokensSpent: 0,
          referralCode: referralCode,
          referredBy: null,
          hasClaimedInitialReward: false,
      });

      toast({ title: 'Account created successfully!' });
      router.push(`/college/${collegeId}`);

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
      <div className="w-full max-w-sm mb-4">
        <Button variant="ghost" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>
      </div>
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Sign Up</CardTitle>
          <CardDescription>
            Create an anonymous account to join the conversation.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSignup} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                type="text"
                placeholder="John Doe"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="m@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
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
            <Button type="submit" className="w-full" disabled={isLoading || !collegeId}>
              {isLoading ? 'Creating account...' : 'Sign Up'}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex justify-center text-sm">
          <p>
            Already have an account?{' '}
            <Link href="/login" className="underline text-primary">
              Login
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}

    