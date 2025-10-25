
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
import { useUser, useAuth, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Bookmark, LogOut, Building2, User as UserIcon, Coins, Home, Sparkles, Trophy, Users, MessageCircle, Gem, Shield, Settings, Shuffle } from 'lucide-react';
import Link from 'next/link';
import { Button } from './ui/button';
import Image from 'next/image';
import { colleges } from '@/lib/colleges';
import { PremiumBadge } from './PremiumBadge';
import type { User as AppUser } from '@/lib/types';


export default function AppSidebar() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const { isMobile, setOpenMobile } = useSidebar();
  
  const userDocQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return doc(firestore, 'users', user.uid);
  }, [user, firestore]);

  const { data: userData, isLoading: isUserDataLoading } = useDoc<AppUser>(userDocQuery);

  const enrichedUserData = useMemoFirebase(() => {
    if (!userData) return null;
    const college = colleges.find(c => c.id === userData.collegeId);
    return {
        ...userData,
        collegeName: college?.name,
        collegeLogo: college?.logo,
    };
  }, [userData]);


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

  const isPremium = enrichedUserData?.premiumEndDate && enrichedUserData.premiumEndDate.toDate() > new Date();
  
  if (!user) {
    return null;
  }

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10 flex-shrink-0">
            <AvatarImage src={enrichedUserData?.photoURL || '/logo.png'} alt={enrichedUserData?.name || enrichedUserData?.email || 'User avatar'} />
            <AvatarFallback>{enrichedUserData?.name ? enrichedUserData.name.charAt(0).toUpperCase() : enrichedUserData?.email ? enrichedUserData.email.charAt(0).toUpperCase() : 'U'}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2">
                <span className="font-semibold text-lg truncate">{enrichedUserData?.name || enrichedUserData?.email || 'User'}</span>
                {isPremium && <PremiumBadge badge={enrichedUserData.premiumBadge} />}
            </div>
            {isPremium && (
                <p className="text-xs font-semibold text-yellow-500">Premium Member</p>
            )}
            {enrichedUserData?.collegeName && (
                <div className="text-sm text-muted-foreground flex items-center gap-2 truncate mt-1">
                    {enrichedUserData.collegeLogo && <Image src={enrichedUserData.collegeLogo} alt={`${enrichedUserData.collegeName} logo`} width={16} height={16} className="rounded-sm" />}
                    <span>{enrichedUserData.collegeName}</span>
                </div>
            )}
            {enrichedUserData?.tokens !== null && (
                 <div className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                    <Coins className="w-4 h-4 text-primary"/>
                    <span>{enrichedUserData?.tokens} Tokens</span>
                </div>
            )}
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="p-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild variant="default" size="default" onClick={handleMobileNav}>
              <Link href={enrichedUserData?.collegeId ? `/college/${enrichedUserData.collegeId}` : '/'}>
                <Home />
                <span>Home</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
           <SidebarMenuItem>
            <SidebarMenuButton asChild variant="default" size="default" onClick={handleMobileNav}>
              <Link href="/leaderboard">
                <Trophy />
                <span>Leaderboard</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild variant="default" size="default" onClick={handleMobileNav}>
              <Link href="/community">
                <Users />
                <span>Community</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild variant="default" size="default" onClick={handleMobileNav}>
              <Link href="/omegle">
                <Shuffle />
                <span>Random Chat</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
           <SidebarMenuItem>
            <SidebarMenuButton asChild variant="default" size="default" onClick={handleMobileNav}>
              <Link href="/chats">
                <MessageCircle />
                <span>Chats</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
           <SidebarMenuItem>
            <SidebarMenuButton asChild variant="default" size="default" onClick={handleMobileNav}>
              <Link href="/friends">
                <Users />
                <span>Friends</span>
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
           <SidebarMenuItem>
            <SidebarMenuButton asChild variant="default" size="default" onClick={handleMobileNav}>
              <Link href="/premium">
                <Gem className="text-yellow-400" />
                <span>Premium</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
           <SidebarMenuItem>
            <SidebarMenuButton asChild variant="default" size="default" onClick={handleMobileNav}>
              <Link href="/become-ambassador">
                <Shield className="text-blue-400" />
                <span>Become an Ambassador</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
           <SidebarMenuItem>
            <SidebarMenuButton asChild variant="default" size="default" onClick={handleMobileNav}>
              <Link href="/settings">
                <Settings />
                <span>Settings</span>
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
    
