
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
      style={{ height: `${numChildren * 100}vh` }}
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center">
          {React.Children.map(children, (child, index) => {
            const start = index * segment;
            const end = start + segment;
            
            // Progress within the current child's segment (from 0 to 1)
            const childProgress = (scrollY - start) / (end - start);

            // Refined Animations
            // Opacity: Fade in for first 20%, stay at 1, fade out for last 20%
            let opacity = 0;
            if (childProgress >= 0 && childProgress <= 0.2) {
                opacity = childProgress / 0.2;
            } else if (childProgress > 0.2 && childProgress < 0.8) {
                opacity = 1;
            } else if (childProgress >= 0.8 && childProgress <= 1) {
                opacity = (1 - childProgress) / 0.2;
            }

            // Scale: Start at 0.9, grow to 1.05 at center, shrink back to 0.9
            const scale = 0.9 + (0.15 * (1 - Math.abs(childProgress - 0.5) * 2));
            
            // TranslateY: Move from +50px to -50px
            const translateY = (0.5 - childProgress) * 100;

            return (
              <div
                className="absolute inset-0 flex items-center justify-center"
                style={{
                  opacity: Math.max(0, Math.min(1, opacity)),
                  transform: `scale(${scale}) translateY(${translateY}px)`,
                  pointerEvents: scrollY >= start && scrollY < end ? 'auto' : 'none',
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
