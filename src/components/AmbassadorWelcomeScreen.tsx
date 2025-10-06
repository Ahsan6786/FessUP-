
'use client';

import React, { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { PartyPopper } from 'lucide-react';

interface AmbassadorWelcomeScreenProps {
  show: boolean;
  name: string;
  onFinished: () => void;
}

export const AmbassadorWelcomeScreen: React.FC<AmbassadorWelcomeScreenProps> = ({ show, name, onFinished }) => {
  const [shouldRender, setShouldRender] = useState(show);

  useEffect(() => {
    if (show) {
      setShouldRender(true);
      const timer = setTimeout(() => {
        onFinished();
      }, 3000); // Total duration of the animation + display time
      return () => clearTimeout(timer);
    } else {
      const fadeOutTimer = setTimeout(() => setShouldRender(false), 500); // Duration of fade-out
      return () => clearTimeout(fadeOutTimer);
    }
  }, [show, onFinished]);

  if (!shouldRender) {
    return null;
  }

  return (
    <div
      className={cn(
        'fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background/80 backdrop-blur-sm transition-opacity duration-500',
        show ? 'opacity-100' : 'opacity-0'
      )}
    >
      {show && <Confetti />}
      <div className="text-center animate-fade-in-up">
        <PartyPopper className="mx-auto h-24 w-24 text-primary animate-bounce" style={{ animationDelay: '200ms' }} />
        <h1 className="mt-6 text-4xl md:text-5xl font-extrabold tracking-tight text-primary neon-text-primary">
          Congratulations, {name}!
        </h1>
        <p className="mt-4 text-lg md:text-xl text-muted-foreground font-semibold" style={{ animationDelay: '400ms' }}>
          Welcome to the FessUp! Ambassador Program.
        </p>
      </div>
    </div>
  );
};


const Confetti: React.FC = () => {
    const confettiCount = 100;
    const colors = ['#ff4ecd', '#8b5cf6', '#3b82f6'];
  
    return (
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {Array.from({ length: confettiCount }).map((_, i) => {
          const style = {
            left: `${Math.random() * 100}%`,
            backgroundColor: colors[Math.floor(Math.random() * colors.length)],
            animation: `fall ${Math.random() * 3 + 2}s linear ${Math.random() * 2}s infinite`,
            transform: `rotate(${Math.random() * 360}deg)`,
            opacity: Math.random() + 0.5,
            width: `${Math.random() * 8 + 4}px`,
            height: `${Math.random() * 10 + 6}px`,
          };
          return <div key={i} className="absolute top-[-10%] rounded-full" style={style} />;
        })}
        <style jsx>{`
          @keyframes fall {
            to {
              transform: translateY(100vh) rotate(720deg);
              opacity: 0;
            }
          }
        `}</style>
      </div>
    );
  };
