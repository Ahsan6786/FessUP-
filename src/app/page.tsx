
'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { EyeOff } from 'lucide-react';
import { useState, useEffect } from 'react';
import { SplashScreen } from '@/components/SplashScreen';
import { cn } from '@/lib/utils';
import { useCollegeSelection } from '@/app/layout';

export default function CollegeSelectionPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [showContent, setShowContent] = useState(false);
  const { setIsOpen: setCollegeSelectionOpen } = useCollegeSelection();

  useEffect(() => {
    const audio = new Audio('/music2.mp3');
    let hasInteracted = false;

    const playAudioOnFirstInteraction = () => {
      if (!hasInteracted) {
        hasInteracted = true;
        audio.play().catch(error => console.error("Audio play failed:", error));
        // Clean up listeners once the audio starts playing
        document.removeEventListener('click', playAudioOnFirstInteraction);
        document.removeEventListener('keydown', playAudioOnFirstInteraction);
      }
    };

    document.addEventListener('click', playAudioOnFirstInteraction);
    document.addEventListener('keydown', playAudioOnFirstInteraction);
    
    const timer = setTimeout(() => {
      setIsLoading(false);
      // This short delay allows the fade-out animation of the splash screen to start
      // before we render the main content.
      setTimeout(() => setShowContent(true), 500);
    }, 4000);

    return () => {
      clearTimeout(timer);
      audio.pause();
      audio.currentTime = 0;
      document.removeEventListener('click', playAudioOnFirstInteraction);
      document.removeEventListener('keydown', playAudioOnFirstInteraction);
    };
  }, []);


  return (
    <>
      <SplashScreen isLoading={isLoading} onAnimationEnd={() => {}} />

      <div className={cn("transition-opacity duration-500", showContent ? 'opacity-100' : 'opacity-0')}>
        <div className="container mx-auto flex min-h-[calc(100vh-65px)] items-center justify-center p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center max-w-6xl w-full">
            <div className="text-center md:text-left">
              <h1 className="text-4xl md:text-6xl font-bold tracking-tighter text-primary animate-fade-in-down">
                Unfiltered. Unapologetic.
              </h1>
              <p className="mt-4 text-lg md:text-xl text-muted-foreground animate-fade-in-up delay-200">
                This is your space to be real. Raw, uncensored thoughts only. Your identity is a secret we keep. No names. No consequences. Just confessions.
              </p>
              <div className="mt-8 flex gap-4 justify-center md:justify-start animate-fade-in-up delay-400">
                <Button size="lg" variant="outline" onClick={() => setCollegeSelectionOpen(true)}>
                  Enter the Void
                </Button>
              </div>
            </div>
            <Card className="w-full max-w-md text-center shadow-2xl animate-fade-in scale-95 hover:scale-100 transition-transform duration-300">
              <CardHeader>
                <EyeOff className="mx-auto h-12 w-12 text-primary" />
                <CardTitle className="mt-4 text-3xl font-bold">Absolutely Anonymous</CardTitle>
                <CardDescription className="text-md pt-2">
                  What happens here, stays here. We don't track, we don't tell. Your secrets are safe.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">Ready to join the chaos? Sign up.</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
