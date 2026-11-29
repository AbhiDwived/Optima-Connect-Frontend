"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { Banner, BannerType } from "./types";

const FooterBanner: React.FC = () => {
  const [banner, setBanner] = useState<Banner | null>(null);

  useEffect(() => {
    const fetchBanner = async () => {
      try {
        const response = await fetch(`/api/banner/active?type=${BannerType.FOOTER}`);
        const data = await response.json();
        if (data.success && data.data && data.data.length > 0) {
          const activeBanner = data.data.find((banner: Banner) => 
            banner.isActive && banner.type === BannerType.FOOTER
          );
          if (activeBanner) {
            setBanner(activeBanner);
          }
        }
      } catch (error) {
        console.error("Failed to fetch footer banner:", error);
      }
    };

    fetchBanner();
  }, []);

  if (!banner) return null;

  return (
    <div className="bg-gray-100 py-8 mb-8">
      <div className="w-full px-4">
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="md:flex">
            <div className="md:w-1/2 relative h-48 md:h-auto">
              <Image
                src={banner.imageUrl}
                alt={banner.title || "Footer Banner"}
                title={banner.title || "Footer Banner"}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
            <div className="md:w-1/2 p-8 flex flex-col justify-center">
              <h3 className="text-2xl font-bold mb-4" style={{ color: banner.titleColor }}>
                {banner.title}
              </h3>
              <p className="text-gray-600 mb-6" style={{ color: banner.subtitleColor }}>
                {banner.subtitle}
              </p>
              <a
                href={banner.buttonLink}
                className="inline-block bg-[#F39C12] text-white px-6 py-3 rounded-lg font-semibold hover:bg-[#F85606] transition w-fit"
              >
                {banner.buttonText}
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FooterBanner;