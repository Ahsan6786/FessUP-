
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
      style={{ height: `${numChildren * 50}vh` }} // Reduce scroll length
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center p-4">
          {React.Children.map(children, (child, index) => {
            const start = index * segment;
            const end = start + segment;
            
            let opacity = 0;
            if (scrollY >= start && scrollY < end) {
                const progress = (scrollY - start) / segment;
                 // Fade in quickly, stay visible, fade out quickly
                if (progress < 0.2) { // Fade in
                    opacity = progress / 0.2;
                } else if (progress > 0.8) { // Fade out
                    opacity = (1 - progress) / 0.2;
                } else { // Stay visible
                    opacity = 1;
                }
            } else if (scrollY >= end) {
                opacity = 0;
            }


            const isPast = scrollY >= end;
            const finalScale = 1 - (numChildren - 1 - index) * 0.05;
            const finalTranslateY = -index * 16;
            
            let scale, translateY;

            if (isPast) {
                scale = finalScale;
                translateY = finalTranslateY;
                opacity = 1;
            } else if (scrollY >= start && scrollY < end) {
                const progress = (scrollY - start) / segment;
                scale = 1 + (finalScale - 1) * progress;
                translateY = finalTranslateY * progress;
            } else {
                scale = 1;
                translateY = 0;
                opacity = 0;
            }


            return (
              <div
                className="absolute"
                style={{
                  opacity,
                  transform: `scale(${scale}) translateY(${translateY}px)`,
                  transition: 'transform 0.3s ease-out, opacity 0.3s ease-out',
                  zIndex: index,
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
