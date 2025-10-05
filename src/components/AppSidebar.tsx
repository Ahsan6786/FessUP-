
'use client';

import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  useSidebar,
} from '@/components/ui/sidebar';
import { useUser, useAuth, useFirestore } from '@/firebase';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Bookmark, LogOut, Building2, User as UserIcon, MessageSquare, Coins, Home, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { Button } from './ui/button';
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
];

export default function AppSidebar() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const { isMobile, setOpenMobile } = useSidebar();
  const [anonymousId, setAnonymousId] = useState<string | null>(null);
  const [userInitial, setUserInitial] = useState<string>('');
  const [collegeId, setCollegeId] = useState<string | null>(null);
  const [collegeName, setCollegeName] = useState<string | null>(null);
  const [collegeLogo, setCollegeLogo] = useState<string | null>(null);
  const [userTokens, setUserTokens] = useState<number | null>(null);

  useEffect(() => {
    if (isUserLoading || !user || !firestore) {
      if (!isUserLoading && !user) {
        setAnonymousId(null);
        setCollegeName(null);
        setUserInitial('');
        setCollegeLogo(null);
        setCollegeId(null);
        setUserTokens(null);
      }
      return;
    }

    const userDocRef = doc(firestore, 'users', user.uid);
    const unsubscribe = onSnapshot(userDocRef, (userDocSnap) => {
      if (userDocSnap.exists()) {
        const userData = userDocSnap.data();
        const anonId = userData.anonymousId;
        setAnonymousId(anonId);
        setUserInitial(anonId ? anonId.charAt(0).toUpperCase() : 'U');
        setCollegeId(userData.collegeId);
        setUserTokens(userData.tokens);
        const userCollege = colleges.find(c => c.id === userData.collegeId);
        setCollegeName(userCollege ? userCollege.name : null);
        setCollegeLogo(userCollege ? userCollege.logo : null);
      }
    });

    return () => unsubscribe();
  }, [user, isUserLoading, firestore]);

  const handleLogout = async () => {
    if (auth) {
      handleMobileNav();
      await signOut(auth);
      router.push('/');
    }
  };

  const handleMobileNav = () => {
    if (isMobile) {
        setOpenMobile(false);
    }
  }
  
  if (!user) {
    return null;
  }

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10">
            <AvatarFallback>{userInitial}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col">
            <span className="font-semibold text-lg">{anonymousId || 'User'}</span>
            {collegeName && (
                <div className="text-sm text-muted-foreground flex items-center gap-2">
                    {collegeLogo && <Image src={collegeLogo} alt={`${collegeName} logo`} width={16} height={16} className="rounded-sm" />}
                    <span>{collegeName}</span>
                </div>
            )}
            {userTokens !== null && (
                 <div className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                    <Coins className="w-4 h-4 text-primary"/>
                    <span>{userTokens} Tokens</span>
                </div>
            )}
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="p-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild variant="default" size="default" onClick={handleMobileNav}>
              <Link href="/">
                <Sparkles />
                <span>Welcome Page</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild variant="default" size="default" onClick={handleMobileNav}>
              <Link href={collegeId ? `/college/${collegeId}` : '/'}>
                <Home />
                <span>Home</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild variant="default" size="default" onClick={handleMobileNav}>
              <Link href="/my-confessions">
                <UserIcon />
                <span>My Confessions</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild variant="default" size="default" onClick={handleMobileNav}>
              <Link href="/bookmarks">
                <Bookmark />
                <span>My Bookmarks</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild variant="default" size="default" onClick={handleMobileNav}>
              <Link href="/tokens">
                <Coins />
                <span>Tokens & Referrals</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter className="p-4">
        <Button variant="ghost" onClick={handleLogout} className="justify-start gap-2">
          <LogOut />
          <span>Logout</span>
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
