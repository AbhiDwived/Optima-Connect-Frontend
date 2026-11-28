"use client";

import { useState } from "react";
import Image from "next/image";

export const PRODUCT_PLACEHOLDER = "/placeholder-product.svg";

/**
 * Product card image. Tries each image in order; when one fails to load it moves to the next,
 * and when none is left (or the product has no image) it shows the "Image coming soon" placeholder.
 */
export default function ProductCardImage({
  images,
  alt,
  title,
  priority,
  sizes = "(max-width: 640px) 45vw, (max-width: 1024px) 25vw, 200px",
  className = "object-contain p-1.5 group-hover:scale-105 transition-transform duration-300",
}: {
  images: string[];
  alt: string;
  title?: string;
  priority?: boolean;
  sizes?: string;
  className?: string;
}) {
  const [idx, setIdx] = useState(0);
  const src = images[idx];

  if (!src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={PRODUCT_PLACEHOLDER} alt={alt} title={title} className="absolute inset-0 w-full h-full object-contain p-1.5" />
    );
  }
  return (
    <Image
      key={src}
      src={src}
      alt={alt}
      title={title}
      fill
      priority={priority}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "low"}
      quality={60}
      sizes={sizes}
      className={className}
      onError={() => setIdx((i) => i + 1)}
    />
  );
}
