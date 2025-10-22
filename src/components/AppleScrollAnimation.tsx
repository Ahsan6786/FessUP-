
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
  const segment = 1 / numChildren;

  return (
    <div
      ref={containerRef}
      className="relative w-full"
      style={{ height: `${numChildren * 100}vh` }} // Gives enough scroll space for the effect
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center p-4">
          {React.Children.map(children, (child, index) => {
            const start = index * segment;
            const end = start + segment;
            
            let progress = 0;
            if (scrollY >= start && scrollY < end) {
                progress = (scrollY - start) / segment;
            } else if (scrollY >= end) {
                progress = 1;
            }

            // Animate In (0% to 50% of progress)
            const fadeInProgress = Math.min(progress / 0.5, 1);
            const opacity = fadeInProgress;
            const scale = 0.9 + fadeInProgress * 0.1; // Scale from 0.9 to 1
            const translateY = 100 - fadeInProgress * 100; // Slide in from bottom

            // Animate Out (50% to 100% of progress)
            const fadeOutProgress = Math.max(0, (progress - 0.5) / 0.5);
            const outOpacity = 1 - fadeOutProgress;
            const outScale = 1 - fadeOutProgress * 0.05; // Scale down to 0.95
            const outTranslateY = -fadeOutProgress * 100; // Slide out to top


            return (
              <div
                className="absolute"
                style={{
                  opacity: progress < 0.5 ? opacity : outOpacity,
                  transform: `scale(${progress < 0.5 ? scale : outScale}) translateY(${progress < 0.5 ? translateY : outTranslateY}px)`,
                  transition: 'transform 150ms ease-out, opacity 150ms ease-out',
                  zIndex: index,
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

