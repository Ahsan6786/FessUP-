
'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { useAuth, useFirestore } from '@/firebase';
import { doc, getDoc } from 'firebase/firestore';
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

const ADMIN_EMAIL = "ahsan.khan@mitwpu.edu.in";

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAdminLogin, setIsAdminLogin] = useState(false);
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const { setIsOpen: setCollegeSelectionOpen } = useCollegeSelection();

  useEffect(() => {
    setIsAdminLogin(searchParams.get('admin') === 'true');
  }, [searchParams]);


  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !firestore) return;
    setIsLoading(true);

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

      if (userDocSnap.exists()) {
        const userData = userDocSnap.data();

        if (isAdminLogin) {
            if (userData.role === 'admin') {
                toast({ title: 'Admin login successful!' });
                router.push('/admin');
            } else {
                toast({ title: 'Login failed', description: 'You are not an admin.', variant: 'destructive'});
                await auth.signOut();
                setIsLoading(false);
            }
        } else {
            if(userData.collegeId) {
                toast({ title: 'Login successful!' });
                new Audio('/m.mp3').play();
                router.push(`/college/${userData.collegeId}`);
            } else {
                toast({
                    title: 'Login failed',
                    description: 'Could not find your registered college.',
                    variant: 'destructive',
                });
                await auth.signOut();
                setIsLoading(false);
            }
        }
      } else {
          toast({
                title: 'Login failed',
                description: 'User data not found.',
                variant: 'destructive',
            });
            await auth.signOut();
            setIsLoading(false);
      }

    } catch (error: any) {
      toast({
        title: 'Login failed',
        description: error.message,
        variant: 'destructive',
      });
      setIsLoading(false);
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
        description: 'Please check your email (and spam section) for password reset instructions.',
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
    if(isAdminLogin) {
        router.push('/signup?admin=true');
    } else {
        setCollegeSelectionOpen(true);
    }
  }

  return (
    <div className="container flex flex-col items-center justify-center py-12">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">{isAdminLogin ? 'Admin Login' : 'Login'}</CardTitle>
          <CardDescription>
            {isAdminLogin ? 'Enter your admin credentials.' : "Enter your credentials to access your college's confession board."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder={isAdminLogin ? ADMIN_EMAIL : "m@example.com"}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    {!isAdminLogin && (
                        <Button
                            type="button"
                            variant="link"
                            className="px-0 h-auto text-xs text-primary"
                            onClick={handleForgotPassword}
                            disabled={isLoading}
                        >
                            Forgot Password?
                        </Button>
                    )}
                </div>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Logging in...' : 'Login'}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col gap-2 justify-center text-sm">
            {!isAdminLogin && (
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
            )}
             <p>
                {isAdminLogin ? 'Not an admin? ' : 'Are you an admin? '}
                <Link href={isAdminLogin ? "/login" : "/login?admin=true"} className="underline text-primary">
                    {isAdminLogin ? 'Sign in as User' : 'Sign in as Admin'}
                </Link>
             </p>
        </CardFooter>
      </Card>
    </div>
  );
}

    