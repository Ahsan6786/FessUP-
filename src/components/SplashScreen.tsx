'use client';

import { EyeOff } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import Image from 'next/image';

export const SplashScreen: React.FC = () => {
  const [show, setShow] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShow(false);
    }, 2000); // Duration of the splash screen
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      className={cn(
        'fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background transition-opacity duration-500',
        show ? 'opacity-100' : 'opacity-0 pointer-events-none'
      )}
    >
      <div className="animate-logo-creation">
        <Image src="/logo.png" alt="FessUp! Logo" width={96} height={96} priority />
      </div>
      <h1 className="mt-6 text-5xl font-bold tracking-tighter text-primary animate-fade-in-up">
        FessUP!
      </h1>
      <p 
        className="mt-4 text-2xl font-semibold bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 text-gradient animate-fade-in-up" 
        style={{ animationDelay: '200ms' }}
      >
        Don't stress, just fess!
      </p>
    </div>
  );
};
