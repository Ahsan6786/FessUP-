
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
import { doc, getDoc } from 'firebase/firestore';
import { useIsMobile } from '@/hooks/use-mobile';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useCollegeSelection } from '@/app/layout';
import Image from 'next/image';

const colleges = [
  { id: 'mit-wpu', name: 'MIT-WPU', logo: '/mit-wpu.png' },
  { id: 'symbiosis', name: 'Symbiosis', logo: '/symbiosis.png' },
  { id: 'modern-college', name: 'Modern College', logo: '/modern-college.png?v=2' },
  { id: 'bharatiya-vidyapeeth', name: 'Bharatiya Vidyapeeth', logo: '/bharatiyavidyapeet.png?v=2' },
  { id: 'coep', name: 'COEP Tech', logo: '/logo.png' },
  { id: 'dypatil', name: 'Dr. D.Y. Patil Institute', logo: '/logo.png' },
  { id: 'ict-mumbai', name: 'ICT Mumbai', logo: '/logo.png' },
  { id: 'mitaoe', name: 'MITAOE', logo: '/logo.png' },
  { id: 'pccoe', name: 'PCCOE', logo: '/logo.png' },
  { id: 'aissms', name: 'AISSMS COE', logo: '/logo.png' },
  { id: 'sinhgad', name: 'Sinhgad Institutes', logo: '/logo.png' },
  { id: 'viit', name: 'VIIT', logo: '/logo.png' },
  { id: 'vit', name: 'VIT', logo: '/logo.png' },
  { id: 'pict', name: 'PICT', logo: '/logo.png' },
  { id: 'bimm', name: 'BIMM', logo: '/logo.png' },
  { id: 'mitsoe', name: 'MITSOE', logo: '/logo.png' },
  { id: 'tmv', name: 'TMV', logo: '/logo.png' },
  { id: 'cme', name: 'CME Pune', logo: '/logo.png' },
  { id: 'iit-madras', name: 'IIT Madras', logo: '/logo.png' },
  { id: 'iit-delhi', name: 'IIT Delhi', logo: '/logo.png' },
  { id: 'iit-bombay', name: 'IIT Bombay', logo: '/logo.png' },
  { id: 'iit-kanpur', name: 'IIT Kanpur', logo: '/logo.png' },
  { id: 'iit-kharagpur', name: 'IIT Kharagpur', logo: '/logo.png' },
  { id: 'iit-roorkee', name: 'IIT Roorkee', logo: '/logo.png' },
  { id: 'iit-guwahati', name: 'IIT Guwahati', logo: '/logo.png' },
  { id: 'iit-hyderabad', name: 'IIT Hyderabad', logo: '/logo.png' },
  { id: 'iit-gandhinagar', name: 'IIT Gandhinagar', logo: '/logo.png' },
  { id: 'iit-ropar', name: 'IIT Ropar', logo: '/logo.png' },
  { id: 'iit-patna', name: 'IIT Patna', logo: '/logo.png' },
  { id: 'iit-indore', name: 'IIT Indore', logo: '/logo.png' },
  { id: 'iit-mandi', name: 'IIT Mandi', logo: '/logo.png' },
  { id: 'iit-bhubaneswar', name: 'IIT Bhubaneswar', logo: '/logo.png' },
  { id: 'iit-jodhpur', name: 'IIT Jodhpur', logo: '/logo.png' },
  { id: 'iit-palakkad', name: 'IIT Palakkad', logo: '/logo.png' },
  { id: 'iit-tirupati', name: 'IIT Tirupati', logo: '/logo.png' },
  { id: 'iit-dhanbad', name: 'IIT Dhanbad', logo: '/logo.png' },
  { id: 'iit-bhilai', name: 'IIT Bhilai', logo: '/logo.png' },
  { id: 'iit-goa', name: 'IIT Goa', logo: '/logo.png' },
  { id: 'iit-jammu', name: 'IIT Jammu', logo: '/logo.png' },
  { id: 'iit-dharwad', name: 'IIT Dharwad', logo: '/logo.png' },
  { id: 'iit-varanasi', name: 'IIT Varanasi', logo: '/logo.png' },
  { id: 'iit-bhopal', name: 'IIT Bhopal', logo: '/logo.png' },
  { id: 'iit-raipur', name: 'IIT Raipur', logo: '/logo.png' },
  { id: 'iit-rishikesh', name: 'IIT Rishikesh', logo: '/logo.png' },
  { id: 'iit-nagpur', name: 'IIT Nagpur', logo: '/logo.png' },
  { id: 'nit-trichy', name: 'NIT Trichy', logo: '/logo.png' },
  { id: 'nit-surathkal', name: 'NIT Surathkal', logo: '/logo.png' },
  { id: 'nit-warangal', name: 'NIT Warangal', logo: '/logo.png' },
  { id: 'nit-calicut', name: 'NIT Calicut', logo: '/logo.png' },
  { id: 'nit-rourkela', name: 'NIT Rourkela', logo: '/logo.png' },
  { id: 'nit-kurukshetra', name: 'NIT Kurukshetra', logo: '/logo.png' },
  { id: 'nit-durgapur', name: 'NIT Durgapur', logo: '/logo.png' },
  { id: 'nit-jamshedpur', name: 'NIT Jamshedpur', logo: '/logo.png' },
  { id: 'nit-patna', name: 'NIT Patna', logo: '/logo.png' },
  { id: 'nit-silchar', name: 'NIT Silchar', logo: '/logo.png' },
  { id: 'nit-hamirpur', name: 'NIT Hamirpur', logo: '/logo.png' },
  { id: 'nit-agartala', name: 'NIT Agartala', logo: '/logo.png' },
  { id: 'nit-srinagar', name: 'NIT Srinagar', logo: '/logo.png' },
  { id: 'nit-meghalaya', name: 'NIT Meghalaya', logo: '/logo.png' },
  { id: 'nit-nagaland', name: 'NIT Nagaland', logo: '/logo.png' },
  { id: 'nit-mizoram', name: 'NIT Mizoram', logo: '/logo.png' },
  { id: 'nit-manipur', name: 'NIT Manipur', logo: '/logo.png' },
  { id: 'nit-arunachal-pradesh', name: 'NIT Arunachal Pradesh', logo: '/logo.png' },
  { id: 'nit-goa', name: 'NIT Goa', logo: '/logo.png' },
  { id: 'nit-puducherry', name: 'NIT Puducherry', logo: '/logo.png' },
  { id: 'nit-sikkim', name: 'NIT Sikkim', logo: '/logo.png' },
  { id: 'nit-delhi', name: 'NIT Delhi', logo: '/logo.png' },
  { id: 'nit-uttarakhand', name: 'NIT Uttarakhand', logo: '/logo.png' },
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
  const [collegeLogo, setCollegeLogo] = useState<string | null>(null);
  const isMobile = useIsMobile();
  const [hasMounted, setHasMounted] = useState(false);
  const { setIsOpen: setCollegeSelectionOpen } = useCollegeSelection();

  useEffect(() => {
    setHasMounted(true);
  }, []);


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
                    setCollegeLogo(userCollege.logo);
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
        setCollegeLogo(null);
      }
    }
  }, [user, isUserLoading, firestore, pathname]);

  const handleLogout = async () => {
    if (auth) {
      await signOut(auth);
      setUserName(null);
      setCollegeId(null);
      setCollegeName(null);
      setCollegeLogo(null);
      localStorage.removeItem('selectedCollege');
      router.push('/');
    }
  };

  const isLandingPage = pathname === '/';
  if (isLandingPage && hasMounted) {
    return null; // Don't render the main header on the landing page
  }

  return (
    <>
      <header className="bg-card border-b sticky top-0 z-40">
        <div className="container mx-auto flex justify-between items-center p-4">
          <div className="flex items-center gap-2">
            {hasMounted && user && isMobile && <SidebarTrigger />}
            <Link href={user && collegeId ? `/college/${collegeId}` : "/"} className="flex items-center gap-2 text-lg sm:text-xl font-bold text-foreground">
                {collegeLogo ? (
                    <Image src={collegeLogo} alt={`${collegeName} Logo`} width={28} height={28} className="rounded-md" />
                ) : (
                    <EyeOff />
                )}
                <span className="hidden sm:inline">{collegeName || 'FessUP!'}</span>
                <span className="sm:hidden">{collegeName || 'FessUP!'}</span>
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
               hasMounted && isMobile ? (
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
                <Button onClick={() => setCollegeSelectionOpen(true)}>
                  Sign Up
                </Button>
              </div>
            )}
          </nav>
        </div>
      </header>
    </>
  );
}
