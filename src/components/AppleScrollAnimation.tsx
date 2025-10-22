
'use client';

import React, { useRef, useState, useEffect, ReactElement } from 'react';
import { cn } from '@/lib/utils';

interface AppleScrollAnimationProps {
  children: ReactElement[];
}

const AppleScrollAnimation: React.FC<AppleScrollAnimationProps> = ({ children }) => {
  const [scrollY, setScrollY] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleScroll = () => {
    if (containerRef.current) {
      const { top, height } = containerRef.current.getBoundingClientRect();
      const progress = -top / (height - window.innerHeight);
      setScrollY(Math.max(0, Math.min(1, progress)));
    }
  };

  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll(); // Initial calculation
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const numChildren = React.Children.count(children);
  const scrollPerCard = 1 / numChildren;

  return (
    <div
      ref={containerRef}
      className="relative w-full"
      style={{ height: `${numChildren * 50}vh` }}
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden flex items-center">
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {React.Children.map(children, (child, index) => {
            const startProgress = index * scrollPerCard;
            const endProgress = (index + 1) * scrollPerCard;

            // Progress within the card's own scroll section
            const cardScrollProgress = Math.max(0, Math.min(1, (scrollY - startProgress) / scrollPerCard));
            
            const isVisible = scrollY >= startProgress && scrollY < endProgress;
            const hasBeenViewed = scrollY >= endProgress;
            
            let scale = 1;
            let opacity = 0;
            let translateY = 0;
            const stackOffset = 10; // Vertical distance between stacked cards

            if (isVisible) {
              // Current active card, comes up from bottom
              opacity = 1;
              scale = 1;
              translateY = (1 - cardScrollProgress) * 50;
            } else if (hasBeenViewed) {
              // Card is in the stack at the top
              const stackIndex = index;
              opacity = 1;
              scale = 1 - (numChildren - stackIndex) * 0.05;
              translateY = -stackIndex * stackOffset;
            } else {
              // Card is waiting to come into view
              opacity = 0;
              scale = 1.1; // Start slightly larger
              translateY = 50; // Start slightly lower
            }


            return (
              <div
                className="absolute w-full max-w-md mx-auto px-4"
                style={{
                  transform: `scale(${scale}) translateY(${translateY}px)`,
                  opacity: opacity,
                  transition: 'transform 500ms ease-out, opacity 500ms ease-out',
                }}
              >
                {child}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default AppleScrollAnimation;
