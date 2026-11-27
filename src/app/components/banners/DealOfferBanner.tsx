"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { useBanners } from "./BannerProvider";
import { BannerType } from "./types";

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

const DealOfferBanner: React.FC = () => {
  const { getBanner } = useBanners();
  const banner = getBanner(BannerType.DEAL_OFFER);

  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(() => calculateTimeLeft(banner?.endDate));

  useEffect(() => {
    if (!banner?.endDate) return;

    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft(banner.endDate));
    }, 1000);

    return () => clearInterval(timer);
  }, [banner?.endDate]);

  if (!banner) return null;
  if (banner.endDate && !timeLeft) return null;
  if (banner.startDate && new Date(banner.startDate).getTime() > new Date().getTime()) return null;

  return (
    <div className="relative bg-gradient-to-r from-green-500 to-blue-600 rounded-lg overflow-hidden mb-6 min-h-[250px]">
      <Image
        src={banner.imageUrl}
        alt={banner.title || "Special Deal Offer"}
        title={banner.title || "Special Deal Offer"}
        fill
        sizes="100vw"
        className="object-cover opacity-85"
      />
      <div className="relative z-10 p-6 text-white">
        <h2 className="text-3xl font-bold mb-2" style={{ color: banner.titleColor }}>
          {banner.title}
        </h2>
        {banner.subtitle && (
          <p className="text-lg mb-4" style={{ color: banner.subtitleColor }}>
            {banner.subtitle}
          </p>
        )}
        
        {timeLeft && (
          <div className="mb-4">
            <p className="text-xs mb-2 font-semibold">⏰ Deal Ends In:</p>
            <div className="flex gap-2 text-center">
              <div className="bg-black bg-opacity-50 px-2 py-1 rounded">
                <div className="text-lg font-bold">{timeLeft.days}</div>
                <div className="text-xs">DAYS</div>
              </div>
              <div className="bg-black bg-opacity-50 px-2 py-1 rounded">
                <div className="text-lg font-bold">{timeLeft.hours}</div>
                <div className="text-xs">HRS</div>
              </div>
              <div className="bg-black bg-opacity-50 px-2 py-1 rounded">
                <div className="text-lg font-bold">{timeLeft.minutes}</div>
                <div className="text-xs">MIN</div>
              </div>
              <div className="bg-black bg-opacity-50 px-2 py-1 rounded">
                <div className="text-lg font-bold">{timeLeft.seconds}</div>
                <div className="text-xs">SEC</div>
              </div>
            </div>
          </div>
        )}
        {banner.buttonText && banner.buttonLink && (
          <a
            href={banner.buttonLink}
            className="inline-block bg-yellow-400 text-gray-900 px-6 py-2 rounded-lg font-bold hover:bg-yellow-300 transition shadow-lg"
          >
            {banner.buttonText}
          </a>
        )}
      </div>
    </div>
  );
};

export default DealOfferBanner;