
'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { EyeOff } from 'lucide-react';

export default function CollegeSelectionPage() {
  const router = useRouter();

  return (
    <>
      <div className="container mx-auto flex min-h-[calc(100vh-65px)] items-center justify-center p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center max-w-6xl w-full">
          <div className="text-center md:text-left">
            <h1 className="text-4xl md:text-6xl font-bold tracking-tighter text-primary animate-fade-in-down">
              Unfiltered.
            </h1>
            <p className="mt-4 text-lg md:text-xl text-muted-foreground animate-fade-in-up delay-200">
              Spill the tea. Confess your secrets. Your identity is always hidden. No names. No strings attached.
            </p>
            <div className="mt-8 flex gap-4 justify-center md:justify-start animate-fade-in-up delay-400">
              <Button size="lg" variant="outline" onClick={() => router.push('/login')}>
                Login
              </Button>
            </div>
          </div>
          <Card className="w-full max-w-md text-center shadow-2xl animate-fade-in scale-95 hover:scale-100 transition-transform duration-300">
            <CardHeader>
              <EyeOff className="mx-auto h-12 w-12 text-primary" />
              <CardTitle className="mt-4 text-3xl font-bold">Your Secret's Safe</CardTitle>
              <CardDescription className="text-md pt-2">
                What happens here, stays here. Completely anonymous.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Sign up to join the chaos.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
