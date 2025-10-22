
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
      style={{ height: `${numChildren * 100}vh` }}
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <div className="absolute inset-0 flex flex-col items-center justify-start pt-20">
          {React.Children.map(children, (child, index) => {
            const startProgress = index * scrollPerCard;
            const endProgress = (index + 1) * scrollPerCard;

            // Progress within the card's own scroll section
            const cardScrollProgress = (scrollY - startProgress) / scrollPerCard;
            
            let scale = 1;
            let opacity = 0;
            let translateY = 0;
            let zIndex = 0;

            if (scrollY >= startProgress && scrollY < endProgress) {
              // Current active card
              opacity = 1;
              scale = 1;
              translateY = 0;
              zIndex = numChildren;
            } else if (scrollY >= endProgress) {
              // Card is in the stack at the top
              const stackIndex = index;
              const stackPosition = 1 - (numChildren - stackIndex) * 0.05;
              scale = stackPosition;
              opacity = 1;
              translateY = -index * 20;
              zIndex = index;
            } else {
              // Card is waiting to come into view
              opacity = 0;
              scale = 1.1; // Start slightly larger
              translateY = 50; // Start slightly lower
              zIndex = 0;
            }


            return (
              <div
                className="absolute w-full max-w-md mx-auto px-4"
                style={{
                  transform: `scale(${scale}) translateY(${translateY}px)`,
                  opacity: opacity,
                  zIndex: zIndex,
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
