"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Banner, BannerType } from "./types";
import { useBanners } from "./BannerProvider";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";

interface CategoryBannerProps {
  categoryId?: string;
  categorySlug?: string;
  initialBanner?: Banner | null;
}

const CategoryBanner: React.FC<CategoryBannerProps> = ({
  categoryId,
  categorySlug,
  initialBanner,
}) => {
  const { getBanners } = useBanners();
  const [fetchedBanner, setFetchedBanner] = useState<Banner | null>(initialBanner ?? null);

  // If no categoryId and no categorySlug provided, do not show any banner
  if (!categoryId && !categorySlug) return null;

  const isMatchingCategory = (b: Banner | null | undefined): boolean => {
    if (!b || !b.categoryId) return false;
    const bannerCat = String(b.categoryId).trim();
    if (!bannerCat) return false;
    if (categoryId && bannerCat === String(categoryId).trim()) return true;
    if (categorySlug && bannerCat === String(categorySlug).trim()) return true;
    return false;
  };

  const contextBanners = getBanners(BannerType.CATEGORY);
  const bannerFromContext = contextBanners.find(isMatchingCategory) || null;

  const candidate = initialBanner ?? bannerFromContext ?? fetchedBanner;
  const banner = isMatchingCategory(candidate) ? candidate : null;

  // Fallback client fetch only if this specific category did not find a banner in initial props or context
  useEffect(() => {
    if (banner) return;
    if (!categoryId && !categorySlug) return;

    let isMounted = true;
    const fetchCategoryBanner = async () => {
      try {
        const res = await fetch("/api/banner/active?type=category");
        if (!res.ok) return;
        const data = await res.json();
        if (data.success && Array.isArray(data.data) && isMounted) {
          const matched = data.data.find(isMatchingCategory) || null;
          if (matched) {
            setFetchedBanner(matched);
          }
        }
      } catch (err) {
        console.error("Failed to fetch category banner:", err);
      }
    };

    fetchCategoryBanner();
    return () => {
      isMounted = false;
    };
  }, [categoryId, categorySlug, banner]);

  // Do not render anything if no banner is specifically assigned to this category
  if (!banner || !banner.imageUrl || !isMatchingCategory(banner)) {
    return null;
  }

  const hasTitle = Boolean(banner.title?.trim());
  const hasSubtitle = Boolean(banner.subtitle?.trim());
  const hasButtonText = Boolean(banner.buttonText?.trim());
  const hasButtonLink = Boolean(banner.buttonLink?.trim());
  const hasTextOverlay = hasTitle || hasSubtitle || hasButtonText;

  const optimizedSrc = getOptimizedImageUrl(banner.imageUrl, "1600");

  const bannerContent = (
    <div className="group relative w-full aspect-[4/1] min-h-[130px] sm:min-h-[170px] md:min-h-[220px] lg:min-h-[260px] max-h-[340px] rounded-xl overflow-hidden shadow-xs border border-gray-200/80 bg-slate-900 transition-shadow hover:shadow-md">
      <Image
        src={optimizedSrc}
        alt={banner.title || "Category Banner"}
        title={banner.title || "Category Banner"}
        fill
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 95vw, 1200px"
        className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.01]"
        priority
        quality={70}
        fetchPriority="high"
      />

      {hasTextOverlay && (
        <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/40 to-transparent z-10 flex flex-col justify-center p-4 sm:p-6 md:p-8">
          {hasTitle && (
            <h2
              className="text-lg sm:text-2xl md:text-3xl font-bold mb-1 sm:mb-2 max-w-xl drop-shadow-xs"
              style={{ color: banner.titleColor || "#ffffff" }}
            >
              {banner.title}
            </h2>
          )}
          {hasSubtitle && (
            <p
              className="text-xs sm:text-sm md:text-base max-w-lg mb-3 sm:mb-4 line-clamp-2 drop-shadow-xs"
              style={{ color: banner.subtitleColor || "#f1f5f9" }}
            >
              {banner.subtitle}
            </p>
          )}
          {hasButtonText && hasButtonLink && (
            <div>
              <span className="inline-block bg-white text-gray-900 text-xs sm:text-sm font-semibold px-4 sm:px-5 py-1.5 sm:py-2 rounded-lg shadow-sm group-hover:bg-orange-500 group-hover:text-white transition-colors duration-200">
                {banner.buttonText}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );

  const wrappedBanner = (() => {
    if (hasButtonLink) {
      const isInternal = banner.buttonLink!.startsWith("/") || banner.buttonLink!.includes("optimaconnect.in");
      const href = banner.buttonLink!.replace(/^https?:\/\/(www\.)?optimaconnect\.in/, "") || banner.buttonLink!;

      if (isInternal && href.startsWith("/")) {
        return (
          <Link href={href} className="block w-full" aria-label={banner.title || "Category Banner"}>
            {bannerContent}
          </Link>
        );
      }

      return (
        <a
          href={banner.buttonLink}
          target="_blank"
          rel="noopener noreferrer"
          className="block w-full"
          aria-label={banner.title || "Category Banner"}
        >
          {bannerContent}
        </a>
      );
    }

    return bannerContent;
  })();

  return <div className="px-4 pt-2 pb-1">{wrappedBanner}</div>;
};

export default CategoryBanner;