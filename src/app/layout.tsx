
'use client';

import React, { createContext, useContext, useState, useMemo, useEffect } from 'react';
import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { cn } from '@/lib/utils';
import { FirebaseClientProvider, useAuth, useFirestore, useUser } from '@/firebase';
import Header from '@/components/Header';
import { ThemeProvider } from "@/components/ThemeProvider";
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRouter, usePathname } from 'next/navigation';
import Image from 'next/image';
import { colleges } from '@/lib/colleges';
import { Input } from '@/components/ui/input';
import { SplashScreen } from '@/components/SplashScreen';
import TawkToScript from '@/components/TawkToScript';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import type { UserData } from '@/app/signup/page';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from '@/components/ui/scroll-area';

interface CollegeSelectionContextType {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  setSignupType: (type: 'user' | 'ambassador') => void;
}

const CollegeSelectionContext = createContext<CollegeSelectionContextType | undefined>(undefined);

export function useCollegeSelection() {
  const context = useContext(CollegeSelectionContext);
  if (!context) {
    throw new Error('useCollegeSelection must be used within a CollegeSelectionProvider');
  }
  return context;
}

const generateReferralCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}

const AppBody = ({ children }: { children: React.ReactNode }) => {
    return (
      <SidebarProvider>
        <div className="flex w-full h-screen">
            <AppSidebar />
            <div className="flex flex-col flex-1">
                <Header />
                <ScrollArea className="flex-1">
                    <main>{children}</main>
                </ScrollArea>
            </div>
        </div>
      </SidebarProvider>
    );
};

const MainLayout = ({ children }: { children: React.ReactNode }) => {
  const [isCollegeSelectionOpen, setIsCollegeSelectionOpen] = useState(false);
  const [signupType, setSignupType] = useState<'user' | 'ambassador'>('user');
  const [searchTerm, setSearchTerm] = useState('');
  const [hasMounted, setHasMounted] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  useEffect(() => {
    setHasMounted(true);
  }, []);

  const handleCollegeSelect = async (collegeId: string) => {
    localStorage.setItem('selectedCollege', collegeId);
    setIsCollegeSelectionOpen(false);
    setSearchTerm('');

    if (user && firestore) {
        const userDocRef = doc(firestore, 'users', user.uid);
        const userDocSnap = await getDoc(userDocRef);

        if (!userDocSnap.exists()) {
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
                collegeId: collegeId,
                createdAt: serverTimestamp(),
            };
            try {
                await setDoc(userDocRef, newUser);
                toast({ title: 'Account created!', description: 'Welcome to FessUp!' });
                router.push(`/college/${collegeId}`);
            } catch (error: any) {
                toast({ title: 'Signup Error', description: error.message, variant: 'destructive' });
            }
        } else {
             router.push(`/signup?type=${signupType}`);
        }
    } else {
         router.push(`/signup?type=${signupType}`);
    }
  };

  const filteredColleges = useMemo(() => {
    return colleges.filter(college =>
      college.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [searchTerm]);
  
  const contextValue = useMemo(() => ({
    isOpen: isCollegeSelectionOpen,
    setIsOpen: setIsCollegeSelectionOpen,
    setSignupType: setSignupType,
  }), [isCollegeSelectionOpen]);

  const isAuthPage = pathname === '/login' || pathname === '/signup';
  const isLandingPage = pathname === '/';
  const isInfoPage = pathname === '/privacy' || pathname === '/terms' || pathname === '/payment';
  const isAdminPage = pathname.startsWith('/admin');
  const isAmbassadorPage = pathname.startsWith('/ambassador');
  const showAppLayout = hasMounted && !isLandingPage && !isAuthPage && !isInfoPage && !isAdminPage && !isAmbassadorPage;

  return (
    <CollegeSelectionContext.Provider value={contextValue}>
        {hasMounted && showAppLayout ? <AppBody>{children}</AppBody> : children}
        {!hasMounted && <SplashScreen />}
      <Toaster />
      <Dialog open={isCollegeSelectionOpen} onOpenChange={setIsCollegeSelectionOpen}>
        <DialogContent
          className="sm:max-w-2xl w-full p-0 flex flex-col max-h-[90vh]"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <DialogHeader className="p-6 pb-4">
              <DialogTitle asChild>
              <CardHeader className="p-0 text-center">
                  <Image src="/logo.png" alt="FessUp! Logo" width={64} height={64} className="mx-auto" />
                  <CardTitle className="mt-4 text-3xl font-bold">Select Your College</CardTitle>
              </CardHeader>
              </DialogTitle>
              <DialogDescription asChild>
              <CardDescription className="text-md pt-2 text-center">
                  Please select your college to begin the sign up process.
              </CardDescription>
              </DialogDescription>
          </DialogHeader>
           <div className="px-6 pb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Search for your college..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <CardContent className="p-6 pt-0 overflow-y-auto">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {filteredColleges.length > 0 ? filteredColleges.map((college) => (
                  <Button
                    key={college.id}
                    variant="outline"
                    onClick={() => handleCollegeSelect(college.id)}
                    className="h-auto min-h-20 text-lg p-4 transition-all duration-200 hover:bg-primary hover:text-primary-foreground hover:scale-105 flex items-center justify-start gap-4 rounded-xl text-left"
                  >
                    <Image src={college.logo} alt={`${college.name} logo`} width={40} height={40} className="rounded-md flex-shrink-0" />
                    <span className="text-sm font-medium whitespace-normal">{college.name}</span>
                  </Button>
                )) : (
                  <p className="text-muted-foreground text-center col-span-2">No colleges found.</p>
                )}
              </div>
          </CardContent>
        </DialogContent>
      </Dialog>
    </CollegeSelectionContext.Provider>
  )
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
       <head>
        <title>FessUP!</title>
        <meta name="description" content="India’s boldest college confession app 😈💋. A no-filter, anonymous space where students spill their secrets, crush confessions, 2 a.m. thoughts, and campus tea — totally unfiltered, totally you." />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@700;800;900&family=Inter:wght@400;500;600&display=swap" rel="stylesheet" />
      </head>
      <body className={cn('antialiased bg-background font-body overflow-hidden')}>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <FirebaseClientProvider>
            <MainLayout>{children}</MainLayout>
          </FirebaseClientProvider>
        </ThemeProvider>
        <TawkToScript />
      </body>
    </html>
  );
}
