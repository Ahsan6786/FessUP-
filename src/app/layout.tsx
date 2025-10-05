
'use client';

import React, { createContext, useContext, useState } from 'react';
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
import { EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRouter, usePathname } from 'next/navigation';
import Image from 'next/image';

interface CollegeSelectionContextType {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

const CollegeSelectionContext = createContext<CollegeSelectionContextType | undefined>(undefined);

export function useCollegeSelection() {
  const context = useContext(CollegeSelectionContext);
  if (!context) {
    throw new Error('useCollegeSelection must be used within a CollegeSelectionProvider');
  }
  return context;
}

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


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [isCollegeSelectionOpen, setIsCollegeSelectionOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  const handleCollegeSelect = (collegeId: string) => {
    localStorage.setItem('selectedCollege', collegeId);
    setIsCollegeSelectionOpen(false);
    router.push(`/signup`);
  };

  const isAuthPage = pathname === '/login' || pathname === '/signup';
  const isLandingPage = pathname === '/';
  const showAppLayout = !isLandingPage && !isAuthPage;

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
        >
          <FirebaseClientProvider>
            <CollegeSelectionContext.Provider value={{ isOpen: isCollegeSelectionOpen, setIsOpen: setIsCollegeSelectionOpen }}>
              <SidebarProvider>
                {showAppLayout ? (
                  <>
                    <AppSidebar />
                    <div className="flex flex-col w-full">
                        <Header />
                        <main>{children}</main>
                    </div>
                  </>
                ) : (
                  <>{children}</>
                )}
              </SidebarProvider>
              <Toaster />
              <Dialog open={isCollegeSelectionOpen} onOpenChange={setIsCollegeSelectionOpen}>
                <DialogContent className="sm:max-w-[625px] w-full p-0 flex flex-col max-h-[90vh]">
                  <DialogHeader className="p-6 pb-0">
                      <DialogTitle asChild>
                      <CardHeader className="p-0 text-center">
                          <EyeOff className="mx-auto h-12 w-12 text-primary" />
                          <CardTitle className="mt-4 text-3xl font-bold">Enter the Board</CardTitle>
                      </CardHeader>
                      </DialogTitle>
                      <DialogDescription asChild>
                      <CardDescription className="text-md pt-2 text-center">
                          Please select your college to begin the sign up process.
                      </CardDescription>
                      </DialogDescription>
                  </DialogHeader>
                  <CardContent className="p-6 pt-0 overflow-y-auto">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {colleges.map((college) => (
                          <Button
                            key={college.id}
                            variant="outline"
                            size="lg"
                            onClick={() => handleCollegeSelect(college.id)}
                            className="h-20 text-lg transition-all duration-200 hover:bg-primary hover:text-primary-foreground hover:scale-105 flex items-center justify-start gap-4 rounded-xl"
                          >
                            <Image src={college.logo} alt={`${college.name} logo`} width={40} height={40} className="rounded-md" />
                            <span>{college.name}</span>
                          </Button>
                        ))}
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
