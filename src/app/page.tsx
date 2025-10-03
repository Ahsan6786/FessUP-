
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Ghost, Zap } from 'lucide-react';

const colleges = [
  { id: 'mit-wpu', name: 'MIT-WPU' },
  { id: 'symbiosis', name: 'Symbiosis' },
  { id: 'modern-college', name: 'Modern College' },
  { id: 'bharatiya-vidyapeeth', name: 'Bharatiya Vidyapeeth' },
];

export default function CollegeSelectionPage() {
  const router = useRouter();
  const [isCollegeSelectionOpen, setIsCollegeSelectionOpen] = useState(false);

  const handleCollegeSelect = (collegeId: string) => {
    localStorage.setItem('selectedCollege', collegeId);
    setIsCollegeSelectionOpen(false);
    router.push(`/signup`);
  };

  return (
    <>
      <div className="container mx-auto flex min-h-[calc(100vh-65px)] items-center justify-center p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center max-w-6xl w-full">
          <div className="text-center md:text-left">
            <h1 className="text-4xl md:text-6xl font-bold tracking-tighter text-primary animate-fade-in-down">
              College Confessions
            </h1>
            <p className="mt-4 text-lg md:text-xl text-muted-foreground animate-fade-in-up delay-200">
              Select your campus. Share your stories. Stay anonymous.
            </p>
            <div className="mt-8 flex gap-4 justify-center md:justify-start animate-fade-in-up delay-400">
              <Button size="lg" className="gap-2" onClick={() => setIsCollegeSelectionOpen(true)}>
                <Zap className="h-5 w-5" />
                Get Started
              </Button>
              <Button size="lg" variant="outline">
                Learn More
              </Button>
            </div>
          </div>
          <Card className="w-full max-w-md text-center shadow-2xl animate-fade-in scale-95 hover:scale-100 transition-transform duration-300">
            <CardHeader>
              <Ghost className="mx-auto h-12 w-12 text-primary" />
              <CardTitle className="mt-4 text-3xl font-bold">Join the Conversation</CardTitle>
              <CardDescription className="text-md pt-2">
                Your anonymous confessions are just a click away.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Click 'Get Started' to select your college and begin.</p>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={isCollegeSelectionOpen} onOpenChange={setIsCollegeSelectionOpen}>
        <DialogContent className="sm:max-w-[625px] w-full p-0">
          <Card className="w-full text-center border-0 shadow-none">
            <DialogHeader className="p-6">
              <DialogTitle asChild>
                <CardHeader>
                    <Ghost className="mx-auto h-12 w-12 text-primary" />
                    <CardTitle className="mt-4 text-3xl font-bold">Enter the Board</CardTitle>
                </CardHeader>
              </DialogTitle>
              <DialogDescription asChild>
                <CardDescription className="text-md pt-2">
                  Please select your college to view and post confessions.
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
