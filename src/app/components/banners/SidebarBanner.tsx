"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { Banner, BannerType } from "./types";
import { getBannerAltText, getBannerImageTitle } from "@/lib/utils/seoImageHelper";

interface SidebarBannerProps {
  position?: "left" | "right";
}

const SidebarBanner: React.FC<SidebarBannerProps> = ({ position = "right" }) => {
  const [banners, setBanners] = useState<Banner[]>([]);

  useEffect(() => {
    const fetchBanners = async () => {
      try {
        const response = await fetch(`/api/banner/active?type=${BannerType.SIDEBAR}`);
        const data = await response.json();
        if (data.success && data.data && data.data.length > 0) {
          const filteredBanners = data.data.filter((banner: Banner) => 
            banner.isActive && 
            banner.type === BannerType.SIDEBAR &&
            banner.position === position
          );
          setBanners(filteredBanners);
        }
      } catch (error) {
        console.error("Failed to fetch sidebar banners:", error);
      }
    };

    fetchBanners();
  }, [position]);

  if (banners.length === 0) return null;

  return (
    <div className="space-y-4">
      {banners.map((banner) => (
        <div key={banner._id} className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="relative h-48">
            <Image
              src={banner.imageUrl}
              alt={getBannerAltText(banner.title)}
              title={getBannerImageTitle(banner.title)}
              fill
              sizes="(max-width: 640px) 100vw, 300px"
              className="object-cover"
            />
          </div>
          <div className="p-4">
            <h3 className="font-bold text-sm mb-1" style={{ color: banner.titleColor }}>
              {banner.title}
            </h3>
            <p className="text-xs mb-3" style={{ color: banner.subtitleColor }}>
              {banner.subtitle}
            </p>
            <a
              href={banner.buttonLink}
              className="block text-center bg-[#F39C12] text-white py-2 px-4 rounded text-sm hover:bg-[#E67E22] transition"
            >
              {banner.buttonText}
            </a>
          </div>
        </div>
      ))}
    </div>
  );
};

export default SidebarBanner;