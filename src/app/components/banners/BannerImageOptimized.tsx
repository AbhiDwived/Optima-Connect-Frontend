"use client";

import React, { useState } from 'react';
import Image from 'next/image';
import { getOptimizedImageUrl } from '@/lib/utils/imageUrlHelper';
import { getBannerImageTitle } from '@/lib/utils/seoImageHelper';

interface BannerImageOptimizedProps {
  src: string;
  alt: string;
  title?: string;
  priority?: boolean;
  className?: string;
  fill?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
}

const BannerImageOptimized: React.FC<BannerImageOptimizedProps> = ({
  src,
  alt,
  title,
  priority = false,
  className = "",
  fill = true,
  width,
  height,
  sizes = "(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 70vw"
}) => {
  const [imageError, setImageError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const resolvedTitle = title || getBannerImageTitle(alt);

  if (imageError) {
    return (
      <div className={`bg-gray-200 flex items-center justify-center ${className}`}>
        <div className="text-gray-500 text-center p-4">
          <div className="text-2xl mb-2">🖼️</div>
          <p className="text-sm">Image not available</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {isLoading && (
        <div className={`absolute inset-0 bg-gray-200 animate-pulse ${className}`} />
      )}
      <Image
        src={getOptimizedImageUrl(src, '1000')}
        alt={alt}
        title={resolvedTitle}
        fill={fill}
        width={!fill ? width : undefined}
        height={!fill ? height : undefined}
        className={`${className} ${isLoading ? 'opacity-0' : 'opacity-100'} transition-opacity duration-300`}
        priority={priority}
        loading={priority ? 'eager' : 'lazy'}
        sizes={sizes}
        quality={85}
        onLoad={() => setIsLoading(false)}
        onError={(e) => {
          const target = e.target as HTMLImageElement;
          if (src && target.src !== src) {
            target.src = src;
            return;
          }
          setImageError(true);
          setIsLoading(false);
        }}
      />
    </>
  );
};

export default BannerImageOptimized;