"use client";

import React from "react";
import Image from "next/image";
import { Banner } from "./types";

interface SmallGridBannerProps {
  banner: Banner;
}

const SmallGridBanner: React.FC<SmallGridBannerProps> = ({ banner }) => {
  if (!banner || !banner.isActive) return null;

  return (
    <div className="relative bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg overflow-hidden shadow-md hover:shadow-lg transition-shadow">
      <Image
        src={banner.imageUrl}
        alt={banner.title || "Promotional Banner"}
        title={banner.title || "Promotional Banner"}
        width={400}
        height={300}
        className="w-full h-48 object-cover"
      />
      <div className="p-4">
        <h3 className="text-lg font-semibold mb-2" style={{ color: banner.titleColor }}>
          {banner.title}
        </h3>
        {banner.subtitle && (
          <p className="text-sm mb-3" style={{ color: banner.subtitleColor }}>
            {banner.subtitle}
          </p>
        )}
        {banner.buttonText && banner.buttonLink && (
          <a
            href={banner.buttonLink}
            className="inline-block bg-[#F6550C] text-white px-4 py-2 rounded text-sm font-medium hover:bg-[#e54a0b] transition"
          >
            {banner.buttonText}
          </a>
        )}
      </div>
    </div>
  );
};

export default SmallGridBanner;