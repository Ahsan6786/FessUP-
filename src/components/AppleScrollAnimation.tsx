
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
      // Calculate progress from 0 to 1 as the container scrolls through the viewport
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
  const cardAngle = 360 / numChildren; // Angle between each card in the 3D circle

  return (
    <div
      ref={containerRef}
      className="relative w-full"
      style={{ height: `${numChildren * 150}vh` }} // More scroll space for a smoother 3D effect
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <div 
          className="absolute inset-0 flex items-center justify-center"
          style={{
            perspective: '1000px', // Set the 3D perspective for the container
          }}
        >
          <div
            className="relative w-full h-full"
            style={{
              transformStyle: 'preserve-3d',
              transform: `rotateX(${-90 + scrollY * 180}deg)`, // Rotate the entire carousel on scroll
              transition: 'transform 150ms ease-out',
            }}
          >
            {React.Children.map(children, (child, index) => {
              const angle = index * cardAngle;
              const zTranslate = 250; // Radius of the 3D circle

              // Calculate the "activeness" of a card. 1 when it's at the front, 0 when at the back.
              const rotationProgress = (scrollY * numChildren) % numChildren;
              const cardDistance = Math.abs(rotationProgress - index);
              const wrappedDistance = Math.min(cardDistance, numChildren - cardDistance);
              const isActive = Math.max(0, 1 - wrappedDistance / 1.5);

              return (
                <div
                  className="absolute inset-0 flex items-center justify-center"
                  style={{
                    transform: `rotateX(${angle}deg) translateZ(${zTranslate}px)`,
                    opacity: isActive ** 2, // Fade in faster, fade out slower
                    filter: `blur(${(1 - isActive) * 5}px)`, // Blur when not active
                    transformStyle: 'preserve-3d',
                  }}
                >
                  {React.cloneElement(child, {
                    // Counter-rotate the child to keep it facing the camera
                    style: { transform: `rotateX(${-angle}deg)` },
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppleScrollAnimation;

