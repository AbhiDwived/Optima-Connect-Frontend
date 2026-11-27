"use client";

import Image, { ImageProps } from "next/image";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";

type Props = Omit<ImageProps, "onError">;

export default function CategoryImage({ src, alt, title, ...rest }: Props) {
  const resolvedSrc = typeof src === "string" && src.startsWith("http")
    ? getOptimizedImageUrl(src, "400")
    : (src || "/placeholder-category.svg");

  const resolvedAlt = typeof alt === "string" ? alt : "Industrial Product Category - Optima Connect";
  const resolvedTitle = typeof title === "string" ? title : resolvedAlt;

  return (
    <Image
      src={resolvedSrc}
      alt={resolvedAlt}
      title={resolvedTitle}
      onError={(e) => {
        const target = e.target as HTMLImageElement;
        if (!target.src.includes("placeholder-category.svg")) {
          target.src = "/placeholder-category.svg";
        }
      }}
      {...rest}
    />
  );
}

