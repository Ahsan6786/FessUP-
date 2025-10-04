
'use client';

import { EyeOff } from 'lucide-react';
import React from 'react';
import { cn } from '@/lib/utils';

interface SplashScreenProps {
  onAnimationEnd: () => void;
  isLoading: boolean;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ isLoading }) => {

  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex flex-col items-center justify-center bg-background transition-opacity duration-500',
        isLoading ? 'opacity-100' : 'opacity-0 pointer-events-none'
      )}
    >
      <div className="animate-logo-creation">
        <EyeOff className="h-24 w-24 text-primary" />
      </div>
      <h1 className="mt-6 text-5xl font-bold tracking-tighter text-primary animate-fade-in-up">
        FessUP!
      </h1>
      <p className="mt-2 text-lg text-muted-foreground animate-fade-in-up delay-300">
        Confess something
      </p>
    </div>
  );
};
