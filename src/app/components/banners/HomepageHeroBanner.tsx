"use client";

import React, { useState, useEffect } from "react";
import { Banner, BannerType } from "./types";
import { useBanners } from "./BannerProvider";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getBannerImageUrl } from "@/lib/utils/imageUrlHelper";
import { getBannerAltText, getBannerImageTitle } from "@/lib/utils/seoImageHelper";

interface HomepageHeroBannerProps {
  initialBanners?: Banner[];
}

const HomepageHeroBanner: React.FC<HomepageHeroBannerProps> = ({ initialBanners }) => {
  const { getBanners } = useBanners();
  const contextBanners = getBanners(BannerType.HOMEPAGE_HERO);
  const banners = (initialBanners && initialBanners.length > 0) ? initialBanners : (contextBanners.length > 0 ? contextBanners : []);
  
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const cyclesRef = React.useRef(0);

  const MAX_AUTO_TICKS = 6;

  useEffect(() => {
    if (!isAutoPlaying || banners.length <= 1) return;

    const timer = setInterval(() => {
      cyclesRef.current += 1;
      if (cyclesRef.current >= MAX_AUTO_TICKS) {
        setIsAutoPlaying(false);
        return;
      }
      setCurrentSlide((prev) => (prev + 1) % banners.length);
    }, 5000);

    return () => clearInterval(timer);
  }, [isAutoPlaying, banners.length]);

  const prevSlide = () => {
    setIsAutoPlaying(false);
    setCurrentSlide((prev) => (prev - 1 + banners.length) % banners.length);
  };

  const nextSlide = () => {
    setIsAutoPlaying(false);
    setCurrentSlide((prev) => (prev + 1) % banners.length);
  };

  const goToSlide = (index: number) => {
    setIsAutoPlaying(false);
    setCurrentSlide(index);
  };

  if (!banners.length) {
    return (
      <div 
        id="hero-banner-section" 
        className="relative bg-gray-900 h-[clamp(190px,44vw,281px)] min-[768px]:h-[clamp(301px,14.73vw_+_187.87px,400px)] min-[1440px]:h-[clamp(400px,20.83vw_+_100px,500px)] overflow-hidden"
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

  const currentBanner = banners[currentSlide];
  const hasOverlay = !!(currentBanner.title || currentBanner.subtitle || (currentBanner.buttonText && currentBanner.buttonLink));

  return (
    <div 
      id="hero-banner-section"
      className="relative bg-gray-900 h-[clamp(190px,44vw,281px)] min-[768px]:h-[clamp(301px,14.73vw_+_187.87px,400px)] min-[1440px]:h-[clamp(400px,20.83vw_+_100px,500px)] overflow-hidden"
      onMouseEnter={() => setIsAutoPlaying(false)}
      onMouseLeave={() => setIsAutoPlaying(true)}
    >
      {currentBanner.buttonLink && !hasOverlay ? (
        <a href={currentBanner.buttonLink} className="block w-full h-full relative">
          <img
            src={getBannerImageUrl(currentBanner.imageUrl, 1600, 60)}
            srcSet={[360, 412, 640, 750, 828, 1080, 1200, 1600, 1920]
              .map((w) => `${getBannerImageUrl(currentBanner.imageUrl, w, 60)} ${w}w`)
              .join(", ")}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 100vw, 1600px"
            width={1600}
            height={430}
            alt={getBannerAltText(currentBanner.title)}
            title={getBannerImageTitle(currentBanner.title)}
            loading="eager"
            fetchPriority="high"
            decoding="sync"
            className="absolute inset-0 w-full h-full object-fill object-center"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              if (currentBanner.imageUrl && target.src !== currentBanner.imageUrl) {
                target.src = currentBanner.imageUrl;
              }
            }}
          />
        </a>
      ) : (
        <div className="relative w-full h-full">
          <img
            src={getBannerImageUrl(currentBanner.imageUrl, 1600, 60)}
            srcSet={[360, 412, 640, 750, 828, 1080, 1200, 1600, 1920]
              .map((w) => `${getBannerImageUrl(currentBanner.imageUrl, w, 60)} ${w}w`)
              .join(", ")}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 100vw, 1600px"
            width={1600}
            height={430}
            alt={getBannerAltText(currentBanner.title)}
            title={getBannerImageTitle(currentBanner.title)}
            loading="eager"
            fetchPriority="high"
            decoding="sync"
            className="absolute inset-0 w-full h-full object-fill object-center"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              if (currentBanner.imageUrl && target.src !== currentBanner.imageUrl) {
                target.src = currentBanner.imageUrl;
              }
            }}
          />
          
          {hasOverlay && (
            <div className="absolute inset-0 z-10 w-full h-full px-6 sm:px-12 py-4 flex flex-col items-center justify-center text-center">
              {currentBanner.title && (
                <h2
                  className="text-lg sm:text-3xl md:text-5xl font-bold mb-1 sm:mb-3 transition-all duration-500 cursor-default select-none"
                  style={{
                    color: currentBanner.titleColor || '#F39C12',
                    WebkitTextFillColor: currentBanner.titleColor || '#F39C12'
                  }}
                >
                  {currentBanner.title}
                </h2>
              )}
              {currentBanner.subtitle && (
                <p
                  className="text-xs sm:text-base md:text-lg max-w-2xl mx-auto mb-2 sm:mb-6 transition-all duration-500 cursor-default select-none"
                  style={{
                    color: currentBanner.subtitleColor || '#ffffff',
                    WebkitTextFillColor: currentBanner.subtitleColor || '#ffffff'
                  }}
                >
                  {currentBanner.subtitle}
                </p>
              )}
              {currentBanner.buttonText && currentBanner.buttonLink && (
                <a
                  href={currentBanner.buttonLink}
                  className="inline-block bg-[#F39C12] hover:bg-[#E67E22] text-white font-semibold px-4 py-1.5 sm:px-6 sm:py-2.5 rounded-lg transition-all duration-300 transform hover:scale-105 text-xs sm:text-base shadow-md"
                >
                  {currentBanner.buttonText}
                </a>
              )}
            </div>
          )}
        </div>
      )}

      {banners.length > 1 && (
        <>
          <button
            onClick={prevSlide}
            className="absolute left-2 sm:left-4 inset-y-0 my-auto h-11 w-11 min-w-[44px] min-h-[44px] z-20 bg-black/40 hover:bg-black/60 text-white flex items-center justify-center rounded-full transition-all duration-300 focus:outline-none cursor-pointer"
            aria-label="Previous slide"
          >
            <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
          <button
            onClick={nextSlide}
            className="absolute right-2 sm:right-4 inset-y-0 my-auto h-11 w-11 min-w-[44px] min-h-[44px] z-20 bg-black/40 hover:bg-black/60 text-white flex items-center justify-center rounded-full transition-all duration-300 focus:outline-none cursor-pointer"
            aria-label="Next slide"
          >
            <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </>
      )}

      {banners.length > 1 && (
        <div className="absolute bottom-1 sm:bottom-3 left-1/2 transform -translate-x-1/2 z-20 flex gap-2">
          {banners.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className="w-12 h-12 min-w-[48px] min-h-[48px] flex items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
              aria-label={`Go to slide ${index + 1}`}
            >
              <span
                className={`block h-1.5 sm:h-2 rounded-full transition-opacity duration-200 ${
                  index === currentSlide
                    ? 'bg-[#F85606] w-5 sm:w-6 opacity-100'
                    : 'bg-white/70 hover:bg-white w-2.5 opacity-70'
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default HomepageHeroBanner;
