"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Banner, BannerType } from "./types";
import { useBanners } from "./BannerProvider";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";

interface BrandBannerProps {
  brandId?: string;
  brandSlug?: string;
  initialBanner?: Banner | null;
}

const BrandBanner: React.FC<BrandBannerProps> = ({
  brandId,
  brandSlug,
  initialBanner,
}) => {
  const { getBanners } = useBanners();
  const [fetchedBanner, setFetchedBanner] = useState<Banner | null>(initialBanner ?? null);

  // If no brandId and no brandSlug provided, do not show any banner
  if (!brandId && !brandSlug) return null;

  const isMatchingBrand = (b: Banner | null | undefined): boolean => {
    if (!b) return false;
    const bannerBrand = String(b.brandId || b.categoryId || "").trim();
    const bannerSlug = String(b.brandSlug || "").trim();
    if (!bannerBrand && !bannerSlug) return false;
    if (brandId && (bannerBrand === String(brandId).trim() || bannerSlug === String(brandId).trim())) return true;
    if (brandSlug && (bannerSlug === String(brandSlug).trim() || bannerBrand === String(brandSlug).trim())) return true;
    return false;
  };

  const contextBanners = getBanners(BannerType.BRAND);
  const bannerFromContext = contextBanners.find(isMatchingBrand) || null;

  const candidate = initialBanner ?? bannerFromContext ?? fetchedBanner;
  const banner = isMatchingBrand(candidate) ? candidate : null;

  // Fallback client fetch only if this specific brand did not find a banner in initial props or context
  useEffect(() => {
    if (banner) return;
    if (!brandId && !brandSlug) return;

    let isMounted = true;
    const fetchBrandBanner = async () => {
      try {
        const res = await fetch("/api/banner/active?type=brand");
        if (!res.ok) return;
        const data = await res.json();
        if (data.success && Array.isArray(data.data) && isMounted) {
          const matched = data.data.find(isMatchingBrand) || null;
          if (matched) {
            setFetchedBanner(matched);
          }
        }
      } catch (err) {
        console.error("Failed to fetch brand banner:", err);
      }
    };

    fetchBrandBanner();
    return () => {
      isMounted = false;
    };
  }, [brandId, brandSlug, banner]);

  // Do not render anything if no banner is specifically assigned to this brand
  if (!banner || !banner.imageUrl || !isMatchingBrand(banner)) {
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
        alt={banner.title || "Brand Banner"}
        title={banner.title || "Brand Banner"}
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
          <Link href={href} className="block w-full" aria-label={banner.title || "Brand Banner"}>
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
          aria-label={banner.title || "Brand Banner"}
        >
          {bannerContent}
        </a>
      );
    }

    return bannerContent;
  })();

  return <div className="px-4 pt-2 pb-1">{wrappedBanner}</div>;
};

export default BrandBanner;
