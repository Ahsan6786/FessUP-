
'use client';

import Link from 'next/link';
import { Button } from './ui/button';
import { useUser, useAuth } from '@/firebase';
import { signOut } from 'firebase/auth';
import { useRouter, useParams, usePathname } from 'next/navigation';
import { Ghost, LogOut } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useEffect, useState } from 'react';


export default function Header() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const router = useRouter();
  const params = useParams();
  const pathname = usePathname();
  const [college, setCollege] = useState<string | null>(null);

  useEffect(() => {
    const collegeIdFromParams = params.collegeId as string;
    const collegeIdFromStorage = localStorage.getItem('selectedCollege');

    if (collegeIdFromParams) {
      setCollege(collegeIdFromParams);
      if (collegeIdFromParams !== collegeIdFromStorage) {
         localStorage.setItem('selectedCollege', collegeIdFromParams);
      }
    } else {
       setCollege(collegeIdFromStorage);
    }
  }, [pathname, params.collegeId, user]);

  const handleLogout = async () => {
    if (auth) {
      await signOut(auth);
      localStorage.removeItem('selectedCollege');
      router.push('/');
    }
  };

  const handleChangeCollege = () => {
    localStorage.removeItem('selectedCollege');
    router.push('/');
  }

  const getCollegeName = (id: string | null) => {
    if (!id) return '';
    if (id === 'mit-wpu') return 'MIT-WPU';
    if (id === 'symbiosis') return 'Symbiosis';
    if (id === 'modern') return 'Modern College';
    if (id === 'bharatiya-vidyapeeth') return 'Bharatiya Vidyapeeth';
    return '';
  }

  return (
    <header className="bg-card border-b">
      <div className="container mx-auto flex justify-between items-center p-4">
        <Link href={user && college ? `/college/${college}` : "/"} className="flex items-center gap-2 text-xl font-bold text-primary">
          <Ghost />
          <span>College Confessions</span>
        </Link>
        <nav>
          {isUserLoading ? (
            <div className="h-10 w-24 bg-muted rounded-md animate-pulse" />
          ) : user ? (
            <div className="flex items-center gap-4">
               <DropdownMenu>
                <DropdownMenuTrigger asChild>
                   <Button variant="outline">
                      {getCollegeName(college) || "Select College"}
                   </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end'>
                  <DropdownMenuLabel>Signed in as {user.email}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleChangeCollege}>
                    Change College
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleLogout} className='text-destructive'>
                    <LogOut className='mr-2 h-4 w-4' />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : (
            <div className="flex gap-2">
              <Button asChild variant="ghost">
                <Link href="/login">Login</Link>
              </Button>
              <Button asChild>
                <Link href="/signup">Sign Up</Link>
              </Button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
