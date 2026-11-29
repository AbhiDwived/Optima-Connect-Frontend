"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { X } from "lucide-react";
import { Banner, BannerType } from "./types";

const PopupBanner: React.FC = () => {
  const [banner, setBanner] = useState<Banner | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const fetchBanner = async () => {
      try {
        const response = await fetch(`/api/banner/active?type=${BannerType.POPUP}`);
        const data = await response.json();
        if (data.success && data.data && data.data.length > 0) {
          const activeBanner = data.data.find((banner: Banner) => 
            banner.isActive && banner.type === BannerType.POPUP
          );
          if (activeBanner) {
            setBanner(activeBanner);
            
            const delay = activeBanner.triggerValue || 3000;
            setTimeout(() => {
              setIsVisible(true);
            }, delay);
          }
        }
      } catch (error) {
        console.error("Failed to fetch popup banner:", error);
      }
    };

    fetchBanner();
  }, []);

  if (!banner || !isVisible) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full relative overflow-hidden">
        <button
          onClick={() => setIsVisible(false)}
          className="absolute top-2 right-2 z-10 bg-white rounded-full p-1 shadow-md hover:bg-gray-100"
          aria-label="Close banner"
        >
          <X size={20} />
        </button>
        
        <div className="relative h-48">
          <Image
            src={banner.imageUrl}
            alt={banner.title || "Special Offer Announcement"}
            title={banner.title || "Special Offer Announcement"}
            fill
            sizes="(max-width: 448px) 100vw, 448px"
            className="object-cover"
          />
        </div>
        
        <div className="p-6 text-center">
          <h3 className="text-2xl font-bold mb-2" style={{ color: banner.titleColor }}>
            {banner.title}
          </h3>
          <p className="text-gray-600 mb-4" style={{ color: banner.subtitleColor }}>
            {banner.subtitle}
          </p>
          <a
            href={banner.buttonLink}
            onClick={() => setIsVisible(false)}
            className="inline-block bg-[#F39C12] text-white px-6 py-3 rounded-lg font-semibold hover:bg-[#F85606] transition"
          >
            {banner.buttonText}
          </a>
        </div>
      </div>
    </div>
  );
};

export default PopupBanner;