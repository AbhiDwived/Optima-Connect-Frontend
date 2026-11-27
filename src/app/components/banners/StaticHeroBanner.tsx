import React from "react";
import Image from "next/image";
import { Banner } from "./types";
import { getBannerImageUrl } from "@/lib/utils/imageUrlHelper";
import { getBannerAltText, getBannerImageTitle } from "@/lib/utils/seoImageHelper";

interface StaticHeroBannerProps {
  firstBanner: Banner | null;
}

export default function StaticHeroBanner({ firstBanner }: StaticHeroBannerProps) {
  if (!firstBanner?.imageUrl) {
    return (
      <div
        id="hero-banner-section"
        className="relative bg-gray-900 h-[clamp(190px,44vw,281px)] min-[768px]:h-[clamp(281px,14.73vw_+_167.87px,380px)] min-[1440px]:h-[clamp(380px,20.83vw_+_80px,480px)] overflow-hidden"
      >
        <div className="relative z-10 w-full h-full px-4 sm:px-8 py-3 flex flex-col items-center justify-center text-center">
          <h2 className="text-lg sm:text-2xl md:text-4xl font-extrabold text-white mb-1.5 sm:mb-3 tracking-tight drop-shadow-md">
            Industrial Tools & Hardware
          </h2>
          <p className="text-xs sm:text-sm md:text-base text-gray-200 mb-2 sm:mb-4 max-w-2xl drop-shadow">
            Discover wide range of testing and measuring instruments, power tools and accessories at Optima Connect.
          </p>
          <a
            href="/products"
            className="inline-block bg-[#F85606] hover:bg-[#d04500] text-white font-semibold px-4 sm:px-6 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm shadow hover:shadow-lg transition-all transform hover:-translate-y-0.5"
          >
            Get Quote
          </a>
        </div>
      </div>
    );
  }

  const mobileSrc = getBannerImageUrl(firstBanner.imageUrl, 750, 60);
  const desktopSrc = getBannerImageUrl(firstBanner.imageUrl, 1600, 60);
  const bannerAlt = getBannerAltText(firstBanner.title);
  const bannerTitle = getBannerImageTitle(firstBanner.title);

  const hasOverlay = !!(firstBanner.title || firstBanner.subtitle || (firstBanner.buttonText && firstBanner.buttonLink));

  const bannerPicture = (
    <picture className="w-full h-full block">
      <source
        media="(max-width: 640px)"
        srcSet={mobileSrc}
        width={750}
        height={400}
      />
      <source
        media="(min-width: 641px)"
        srcSet={desktopSrc}
        width={1600}
        height={430}
      />
      <img
        src={mobileSrc}
        alt={bannerAlt}
        title={bannerTitle}
        width={750}
        height={400}
        loading="eager"
        fetchPriority="high"
        decoding="async"
        className="w-full h-full object-cover object-center"
      />
    </picture>
  );

  return (
    <div
      id="hero-banner-section"
      className="relative bg-gray-900 h-[clamp(190px,44vw,281px)] min-[768px]:h-[clamp(281px,14.73vw_+_167.87px,380px)] min-[1440px]:h-[clamp(380px,20.83vw_+_80px,480px)] overflow-hidden"
    >
      {firstBanner.buttonLink && !hasOverlay ? (
        <a href={firstBanner.buttonLink} className="block w-full h-full relative">
          {bannerPicture}
        </a>
      ) : (
        <div className="relative w-full h-full">
          {bannerPicture}

            {hasOverlay && (
              <div className="absolute inset-0 z-10 w-full h-full px-6 sm:px-12 py-4 flex flex-col items-center justify-center text-center">
                {firstBanner.title && (
                  <h2
                    id="hero-title-lcp"
                    className="text-lg sm:text-3xl md:text-5xl font-bold mb-1 sm:mb-3 transition-all duration-500 cursor-default select-none"
                    style={{
                      color: firstBanner.titleColor || "#F39C12",
                      WebkitTextFillColor: firstBanner.titleColor || "#F39C12"
                    }}
                  >
                    {firstBanner.title}
                  </h2>
                )}
                {firstBanner.subtitle && (
                  <p
                    className="text-xs sm:text-base md:text-lg max-w-2xl mx-auto mb-2 sm:mb-6 transition-all duration-500 cursor-default select-none"
                    style={{
                      color: firstBanner.subtitleColor || "#ffffff",
                      WebkitTextFillColor: firstBanner.subtitleColor || "#ffffff"
                    }}
                  >
                    {firstBanner.subtitle}
                  </p>
                )}
                {firstBanner.buttonText && firstBanner.buttonLink && (
                  <a
                    href={firstBanner.buttonLink}
                    className="inline-block bg-[#F39C12] hover:bg-[#E67E22] text-white font-semibold px-4 py-1.5 sm:px-6 sm:py-2.5 rounded-lg transition-all duration-300 transform hover:scale-105 text-xs sm:text-base shadow-md"
                  >
                    {firstBanner.buttonText}
                  </a>
                )}
              </div>
            )}
          </div>
        )}
      </div>
  );
}
