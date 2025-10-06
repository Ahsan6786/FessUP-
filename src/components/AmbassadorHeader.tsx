
'use client';

import Link from 'next/link';
import { Button } from './ui/button';
import { useUser, useAuth, useFirestore } from '@/firebase';
import { signOut } from 'firebase/auth';
import { useRouter, usePathname } from 'next/navigation';
import { LogOut, Moon, Sun, Shield, ArrowLeft } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useEffect, useState } from 'react';
import { useTheme } from "next-themes";
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import Image from 'next/image';
import { doc, getDoc } from 'firebase/firestore';
import type { User as AppUser } from '@/lib/types';

export default function AmbassadorHeader() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const { setTheme, theme } = useTheme();
  const [userData, setUserData] = useState<AppUser | null>(null);

  useEffect(() => {
    const fetchUserData = async () => {
        if (user && firestore) {
            const userDocRef = doc(firestore, 'users', user.uid);
            const userDocSnap = await getDoc(userDocRef);
            if (userDocSnap.exists()) {
                setUserData(userDocSnap.data() as AppUser);
            }
        }
    }
    if(user && firestore) {
        fetchUserData();
    }
  }, [user, firestore]);

  const handleLogout = async () => {
    if (auth) {
      await signOut(auth);
      router.push('/login?type=ambassador');
    }
  };

  const getInitial = () => {
      if(userData?.name) return userData.name.charAt(0).toUpperCase();
      if(userData?.email) return userData.email.charAt(0).toUpperCase();
      return 'A';
  }

  return (
    <header className="bg-card border-b sticky top-0 z-40 w-full">
      <div className="container mx-auto flex justify-between items-center p-4">
        <div className="flex items-center gap-2">
           <Button variant="ghost" size="icon" onClick={() => router.back()}>
              <ArrowLeft />
          </Button>
          <Link href="/ambassador" className="flex items-center gap-2 text-lg sm:text-xl font-bold text-foreground">
              <Shield className="h-7 w-7 text-primary" />
              <span className="hidden sm:inline">Ambassador Hub</span>
              <span className="sm:hidden">Ambassador</span>
          </Link>
        </div>
        <nav className="flex items-center gap-2 sm:gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            aria-label="Toggle theme"
          >
            <Sun className="h-5 w-5 sm:h-6 sm:w-6 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-5 w-5 sm:h-6 sm:w-6 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          </Button>

          {isUserLoading ? (
            <div className="h-10 w-10 bg-muted rounded-full animate-pulse" />
          ) : user && userData ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                   <Avatar className="h-10 w-10">
                    <AvatarImage src={userData.photoURL || undefined} alt={userData.name || 'User avatar'} />
                    <AvatarFallback>{getInitial()}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align='end'>
                <DropdownMenuLabel>Signed in as {userData.name || userData.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className='text-destructive cursor-pointer'>
                  <LogOut className='mr-2 h-4 w-4' />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
             <Button asChild variant="ghost">
                <Link href="/login?type=ambassador">Login</Link>
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
