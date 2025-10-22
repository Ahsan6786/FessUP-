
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
      // Calculate scroll progress within the component.
      // 0 when the top of the component is at the top of the viewport.
      // 1 when the bottom of the component is at the bottom of the viewport.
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
            
            // Progress within the current child's segment
            const childProgress = (scrollY - start) / (end - start);

            const opacity =
              childProgress < 0.5
                ? childProgress * 2 // Fade in
                : (1 - childProgress) * 2; // Fade out

            const scale = 1 - Math.abs(childProgress - 0.5) * 0.2;
            const translateY = (childProgress - 0.5) * 100;

            return (
              <div
                className="absolute inset-0 flex items-center justify-center transition-opacity duration-300"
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
