
'use client';

import Link from 'next/link';
import { Button } from './ui/button';
import { useUser, useAuth, useFirestore } from '@/firebase';
import { signOut } from 'firebase/auth';
import { useRouter, usePathname } from 'next/navigation';
import { EyeOff, LogOut, Moon, Sun, Bookmark, CircleUserRound, Building2 } from 'lucide-react';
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { doc, getDoc } from 'firebase/firestore';
import { useIsMobile } from '@/hooks/use-mobile';
import { SidebarTrigger } from '@/components/ui/sidebar';


const colleges = [
  { id: 'mit-wpu', name: 'MIT-WPU' },
  { id: 'symbiosis', name: 'Symbiosis' },
  { id: 'modern-college', name: 'Modern College' },
  { id: 'bharatiya-vidyapeeth', name: 'Bharatiya Vidyapeeth' },
];

export default function Header() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const pathname = usePathname();
  const { setTheme, theme } = useTheme()
  const [userName, setUserName] = useState<string | null>(null);
  const [collegeId, setCollegeId] = useState<string | null>(null);
  const [collegeName, setCollegeName] = useState<string | null>(null);
  const [isCollegeSelectionOpen, setIsCollegeSelectionOpen] = useState(false);
  const isMobile = useIsMobile();


  useEffect(() => {
    const fetchUserData = async () => {
        if (user && firestore) {
            const userDocRef = doc(firestore, 'users', user.uid);
            const userDocSnap = await getDoc(userDocRef);
            if (userDocSnap.exists()) {
                const userData = userDocSnap.data();
                setCollegeId(userData.collegeId);
                setUserName(userData.name);
                const userCollege = colleges.find(c => c.id === userData.collegeId);
                if (userCollege) {
                    setCollegeName(userCollege.name);
                }
            }
        }
    }
    
    if (!isUserLoading) {
      if (user) {
        fetchUserData();
      } else {
        setUserName(null);
        setCollegeId(null);
        setCollegeName(null);
      }
    }
  }, [user, isUserLoading, firestore, pathname]);

  const handleLogout = async () => {
    if (auth) {
      await signOut(auth);
      setUserName(null);
      setCollegeId(null);
      setCollegeName(null);
      localStorage.removeItem('selectedCollege');
      router.push('/');
    }
  };

  const handleCollegeSelect = (collegeId: string) => {
    localStorage.setItem('selectedCollege', collegeId);
    setIsCollegeSelectionOpen(false);
    router.push(`/signup`);
  };

  return (
    <>
      <header className="bg-card border-b sticky top-0 z-40">
        <div className="container mx-auto flex justify-between items-center p-4">
          <div className="flex items-center gap-2">
            {user && isMobile && <SidebarTrigger />}
            <Link href={user && collegeId ? `/college/${collegeId}` : "/"} className="flex items-center gap-2 text-lg sm:text-xl font-bold text-primary">
                <EyeOff />
                <span className="hidden sm:inline">College Confessions</span>
                <span className="sm:hidden">Confessions</span>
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
            ) : user ? (
               isMobile ? (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                        <CircleUserRound className="h-5 w-5 sm:h-6 sm:w-6" />
                    </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align='end'>
                    <DropdownMenuLabel>Signed in as {userName || user.email}</DropdownMenuLabel>
                    {collegeName && (
                        <DropdownMenuItem disabled className="text-muted-foreground focus:bg-transparent focus:text-muted-foreground">
                            <Building2 className='mr-2 h-4 w-4' />
                            {collegeName}
                        </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild className="cursor-pointer">
                        <Link href="/bookmarks">
                            <Bookmark className='mr-2 h-4 w-4' />
                            My Bookmarks
                        </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleLogout} className='text-destructive cursor-pointer'>
                        <LogOut className='mr-2 h-4 w-4' />
                        Logout
                    </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
               ) : null
            ) : (
              <div className="flex gap-2">
                <Button asChild variant="ghost">
                  <Link href="/login">Login</Link>
                </Button>
                <Button onClick={() => setIsCollegeSelectionOpen(true)}>
                  Sign Up
                </Button>
              </div>
            )}
          </nav>
        </div>
      </header>

      <Dialog open={isCollegeSelectionOpen} onOpenChange={setIsCollegeSelectionOpen}>
        <DialogContent className="sm:max-w-[625px] w-full p-0">
          <Card className="w-full text-center border-0 shadow-none">
            <DialogHeader className="p-6">
              <DialogTitle asChild>
                <CardHeader>
                    <EyeOff className="mx-auto h-12 w-12 text-primary" />
                    <CardTitle className="mt-4 text-3xl font-bold">Enter the Board</CardTitle>
                </CardHeader>
              </DialogTitle>
              <DialogDescription asChild>
                <CardDescription className="text-md pt-2">
                  Please select your college to begin the sign up process.
                </CardDescription>
              </DialogDescription>
            </DialogHeader>
            <CardContent className="p-6 pt-0">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {colleges.map((college) => (
                  <Button
                    key={college.id}
                    variant="outline"
                    size="lg"
                    onClick={() => handleCollegeSelect(college.id)}
                    className="h-16 text-lg transition-all duration-200 hover:bg-primary hover:text-primary-foreground hover:scale-105"
                  >
                    {college.name}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        </DialogContent>
      </Dialog>
    </>
  );
}
