"use client";

import React, { useState, useEffect } from "react";
import { Banner, BannerType } from "./types";
import { useBanners } from "./BannerProvider";
import BannerImageOptimized from "./BannerImageOptimized";

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function calculateTimeLeft(endDate?: string): TimeLeft | null {
  if (!endDate) return null;
  const difference = new Date(endDate).getTime() - Date.now();
  if (difference <= 0) return null;

  return {
    days: Math.floor(difference / (1000 * 60 * 60 * 24)),
    hours: Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
    minutes: Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60)),
    seconds: Math.floor((difference % (1000 * 60)) / 1000),
  };
}

const PromotionalBanner: React.FC = () => {
  const { getBanner, loading } = useBanners();
  const banner = getBanner(BannerType.PROMOTIONAL);

  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(() => calculateTimeLeft(banner?.endDate));

  useEffect(() => {
    if (!banner?.endDate) return;

    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft(banner.endDate));
    }, 1000);

    return () => clearInterval(timer);
  }, [banner?.endDate]);

  if (loading) {
    return (
      <div className="relative bg-gradient-to-r from-gray-200 to-gray-300 rounded-lg overflow-hidden mb-6 min-h-[300px] animate-pulse">
        <div className="relative z-10 p-8">
          <div className="h-8 bg-gray-400 rounded mb-3 w-3/4"></div>
          <div className="h-6 bg-gray-400 rounded mb-4 w-1/2"></div>
          <div className="h-12 bg-gray-400 rounded w-32"></div>
        </div>
      </div>
    );
  }

  if (!banner) return null;
  if (banner.endDate && !timeLeft) return null;
  if (banner.startDate && new Date(banner.startDate).getTime() > new Date().getTime()) return null;

  return (
    <div className="relative bg-gradient-to-r from-orange-500 to-red-600 rounded-lg overflow-hidden mb-6 min-h-[300px]">
      <BannerImageOptimized
        src={banner.imageUrl}
        alt={banner.title}
        className="object-cover opacity-90"
        priority={false}
        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 70vw"
      />
      <div className="relative z-10 p-8 text-white">
        <h2 className="text-4xl font-bold mb-3" style={{ color: banner.titleColor }}>
          {banner.title}
        </h2>
        {banner.subtitle && (
          <p className="text-xl mb-4" style={{ color: banner.subtitleColor }}>
            {banner.subtitle}
          </p>
        )}
        
        {timeLeft && (
          <div className="mb-6">
            <p className="text-sm mb-2 font-semibold">⏰ Offer Ends In:</p>
            <div className="flex gap-4 text-center">
              <div className="bg-black bg-opacity-50 px-3 py-2 rounded">
                <div className="text-2xl font-bold">{timeLeft.days}</div>
                <div className="text-xs">DAYS</div>
              </div>
              <div className="bg-black bg-opacity-50 px-3 py-2 rounded">
                <div className="text-2xl font-bold">{timeLeft.hours}</div>
                <div className="text-xs">HOURS</div>
              </div>
              <div className="bg-black bg-opacity-50 px-3 py-2 rounded">
                <div className="text-2xl font-bold">{timeLeft.minutes}</div>
                <div className="text-xs">MINS</div>
              </div>
              <div className="bg-black bg-opacity-50 px-3 py-2 rounded">
                <div className="text-2xl font-bold">{timeLeft.seconds}</div>
                <div className="text-xs">SECS</div>
              </div>
            </div>
          </div>
        )}
        
        {banner.buttonText && banner.buttonLink && (
          <a
            href={banner.buttonLink}
            className="inline-block bg-white text-gray-900 px-8 py-3 rounded-lg font-bold text-lg hover:bg-gray-100 transition shadow-lg"
          >
            {banner.buttonText}
          </a>
        )}
      </div>
    </div>
  );
};

export default PromotionalBanner;