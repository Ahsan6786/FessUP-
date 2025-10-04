
'use client';

import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
} from '@/components/ui/sidebar';
import { useUser, useAuth, useFirestore } from '@/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Bookmark, LogOut, Building2, User as UserIcon, MessageSquare } from 'lucide-react';
import Link from 'next/link';
import { Button } from './ui/button';

const colleges = [
    { id: 'mit-wpu', name: 'MIT-WPU' },
    { id: 'symbiosis', name: 'Symbiosis' },
    { id: 'modern-college', name: 'Modern College' },
    { id: 'bharatiya-vidyapeeth', name: 'Bharatiya Vidyapeeth' },
];

export default function AppSidebar() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const [userName, setUserName] = useState<string | null>(null);
  const [userInitial, setUserInitial] = useState<string>('');
  const [collegeName, setCollegeName] = useState<string | null>(null);

  useEffect(() => {
    const fetchUserData = async () => {
      if (user && firestore) {
        const userDocRef = doc(firestore, 'users', user.uid);
        const userDocSnap = await getDoc(userDocRef);
        if (userDocSnap.exists()) {
          const userData = userDocSnap.data();
          const name = userData.name;
          setUserName(name);
          setUserInitial(name ? name.charAt(0).toUpperCase() : '');
          const userCollege = colleges.find(c => c.id === userData.collegeId);
          setCollegeName(userCollege ? userCollege.name : null);
        }
      }
    };

    if (!isUserLoading && user) {
      fetchUserData();
    } else if (!user) {
        setUserName(null);
        setCollegeName(null);
        setUserInitial('');
    }
  }, [user, isUserLoading, firestore]);

  const handleLogout = async () => {
    if (auth) {
      await signOut(auth);
      router.push('/');
    }
  };
  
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
            <span className="font-semibold text-lg">{userName || 'User'}</span>
            {collegeName && <span className="text-sm text-muted-foreground flex items-center gap-1"><Building2 className="w-3 h-3" />{collegeName}</span>}
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="p-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild variant="default" size="default">
              <Link href="/my-confessions">
                <UserIcon />
                <span>My Confessions</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild variant="default" size="default">
              <Link href="/bookmarks">
                <Bookmark />
                <span>My Bookmarks</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
           <SidebarMenuItem>
            <SidebarMenuButton asChild variant="default" size="default">
              <Link href="/chats">
                <MessageSquare />
                <span>My Chats</span>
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
