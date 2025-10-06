
'use client';

import React, { createContext, useContext, useState, useMemo, useEffect } from 'react';
import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { cn } from '@/lib/utils';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import Header from '@/components/Header';
import { ThemeProvider } from "@/components/ThemeProvider";
import { SidebarProvider } from '@/components/ui/sidebar';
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [isCollegeSelectionOpen, setIsCollegeSelectionOpen] = useState(false);
  const [signupType, setSignupType] = useState<'user' | 'ambassador'>('user');
  const [searchTerm, setSearchTerm] = useState('');
  const [isSplashLoading, setIsSplashLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const hasSeenSplash = sessionStorage.getItem('hasSeenSplash');
    if (pathname === '/' && !hasSeenSplash) {
      setIsSplashLoading(true);
      const timer = setTimeout(() => {
        setIsSplashLoading(false);
        sessionStorage.setItem('hasSeenSplash', 'true');
      }, 2000);
      return () => clearTimeout(timer);
    } else {
      setIsSplashLoading(false);
    }
  }, [pathname]);

  const handleCollegeSelect = (collegeId: string) => {
    localStorage.setItem('selectedCollege', collegeId);
    setIsCollegeSelectionOpen(false);
    setSearchTerm('');
    router.push(`/signup?type=${signupType}`);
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
  const isInfoPage = pathname === '/privacy' || pathname === '/terms';
  const isAdminPage = pathname.startsWith('/admin');
  const isAmbassadorPage = pathname.startsWith('/ambassador');
  const showAppLayout = !isLandingPage && !isAuthPage && !isInfoPage && !isAdminPage && !isAmbassadorPage;

  return (
    <html lang="en" suppressHydrationWarning>
       <head>
        <title>FessUP!</title>
        <meta name="description" content="India’s boldest college confession app 😈💋. A no-filter, anonymous space where students spill their secrets, crush confessions, 2 a.m. thoughts, and campus tea — totally unfiltered, totally you." />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@700;800;900&family=Inter:wght@400;500;600&display=swap" rel="stylesheet" />
      </head>
      <body className={cn('antialiased min-h-screen bg-background font-body overflow-x-hidden')}>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
          themes={['light', 'dark', 'theme-blue-black', 'theme-gold-black', 'theme-pink-black', 'theme-green-black', 'theme-red-black']}
        >
          <FirebaseClientProvider>
            <CollegeSelectionContext.Provider value={contextValue}>
              <SidebarProvider>
                <SplashScreen isLoading={isSplashLoading} />
                {!isSplashLoading && (
                  showAppLayout ? (
                    <>
                      <AppSidebar />
                      <div className="flex flex-col w-full">
                          <Header />
                          <main>{children}</main>
                      </div>
                    </>
                  ) : (
                    <>{children}</>
                  )
                )}
              </SidebarProvider>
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
          </FirebaseClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
