"use client";

import React, { ReactNode } from 'react';
import { useBannerIntersection } from './hooks/useBannerIntersection';

interface LazyBannerWrapperProps {
  children: ReactNode;
  fallback?: ReactNode;
  className?: string;
}

const LazyBannerWrapper: React.FC<LazyBannerWrapperProps> = ({ 
  children, 
  fallback,
  className = ""
}) => {
  const { elementRef, isIntersecting } = useBannerIntersection({
    threshold: 0.1,
    rootMargin: '100px',
    triggerOnce: true
  });

  return (
    <div ref={elementRef} className={className}>
      {isIntersecting ? children : fallback}
    </div>
  );
};

export default LazyBannerWrapper;