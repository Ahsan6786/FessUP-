
'use client';

import Link from 'next/link';
import { Button } from './ui/button';
import { useUser, useAuth } from '@/firebase';
import { signOut } from 'firebase/auth';
import { useRouter, useParams, usePathname } from 'next/navigation';
import { Ghost, LogOut, Moon, Sun } from 'lucide-react';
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


export default function Header() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const router = useRouter();
  const params = useParams();
  const pathname = usePathname();
  const { setTheme, theme } = useTheme()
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

  const getCollegeName = (id: string | null) => {
    if (!id) return '';
    if (id === 'mit-wpu') return 'MIT-WPU';
    if (id === 'symbiosis') return 'Symbiosis';
    if (id === 'modern') return 'Modern College';
    if (id === 'bharatiya-vidyapeeth') return 'Bharatiya Vidyapeeth';
    return '';
  }

  return (
    <header className="bg-card border-b sticky top-0 z-50">
      <div className="container mx-auto flex justify-between items-center p-4">
        <Link href={user && college ? `/college/${college}` : "/"} className="flex items-center gap-2 text-xl font-bold text-primary">
          <Ghost />
          <span>College Confessions</span>
        </Link>
        <nav className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            aria-label="Toggle theme"
          >
            <Sun className="h-6 w-6 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-6 w-6 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          </Button>

          {isUserLoading ? (
            <div className="h-10 w-24 bg-muted rounded-md animate-pulse" />
          ) : user ? (
             <DropdownMenu>
              <DropdownMenuTrigger asChild>
                 <Button variant="outline">
                    {user.email || "My Account"}
                 </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align='end'>
                <DropdownMenuLabel>Signed in as {user.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className='text-destructive cursor-pointer'>
                  <LogOut className='mr-2 h-4 w-4' />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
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
