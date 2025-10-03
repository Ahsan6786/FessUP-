
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Ghost } from 'lucide-react';
import { useUser } from '@/firebase';

const colleges = [
  { id: 'mit-wpu', name: 'MIT-WPU' },
  { id: 'symbiosis', name: 'Symbiosis' },
  { id: 'modern', name: 'Modern College' },
  { id: 'bharatiya-vidyapeeth', name: 'Bharatiya Vidyapeeth' },
];

export default function CollegeSelectionPage() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const [selectedCollege, setSelectedCollege] = useState<string | null>(null);

  useEffect(() => {
    const storedCollege = localStorage.getItem('selectedCollege');
    if (storedCollege) {
      setSelectedCollege(storedCollege);
      // If college is selected and user is logged in, redirect to confessions
      if (user) {
        router.push(`/confessions`);
      }
    }
  }, [user, router]);

  const handleCollegeSelect = (collegeId: string) => {
    localStorage.setItem('selectedCollege', collegeId);
    if (user) {
      router.push('/confessions');
    } else {
      router.push('/login');
    }
  };

  if (isUserLoading || selectedCollege) {
    return (
        <div className="flex flex-col items-center justify-center min-h-screen">
            <Ghost className="mx-auto h-16 w-16 text-primary animate-pulse" />
            <p className="mt-4 text-lg text-muted-foreground">Loading...</p>
        </div>
    );
  }

  return (
    <div className="container mx-auto flex min-h-[calc(100vh-80px)] items-center justify-center">
      <Card className="w-full max-w-md text-center shadow-xl">
        <CardHeader>
          <Ghost className="mx-auto h-12 w-12 text-primary" />
          <CardTitle className="mt-4 text-3xl font-bold">Welcome!</CardTitle>
          <CardDescription className="text-md pt-2">
            Please select your college to enter the confession board.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {colleges.map((college) => (
              <Button
                key={college.id}
                variant="outline"
                size="lg"
                onClick={() => handleCollegeSelect(college.id)}
                className="h-14 text-lg"
              >
                {college.name}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
