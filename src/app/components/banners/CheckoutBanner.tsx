"use client";

import React from "react";
import Image from "next/image";
import { BannerType } from "./types";
import { useBanners } from "./BannerProvider";

const CheckoutBanner: React.FC = () => {
  const { getBanner, loading } = useBanners();
  const banner = getBanner(BannerType.CHECKOUT);

  if (loading) {
    return <div className="bg-gray-200 animate-pulse rounded-lg h-24 mb-4"></div>;
  }

  if (!banner) return null;

  return (
    <div className="relative bg-gradient-to-r from-green-500 to-navy-600 rounded-lg overflow-hidden mb-4">
      <Image
        src={banner.imageUrl}
        alt={banner.title || "Checkout Promotional Banner"}
        title={banner.title || "Checkout Promotional Banner"}
        width={600}
        height={100}
        className="w-full h-24 object-cover opacity-90"
      />
      <div className="absolute inset-0 flex items-center justify-between p-4 text-white">
        <div>
          <h3 className="text-lg font-bold" style={{ color: banner.titleColor }}>
            {banner.title}
          </h3>
          {banner.subtitle && (
            <p className="text-sm" style={{ color: banner.subtitleColor }}>
              {banner.subtitle}
            </p>
          )}
        </div>
        {banner.buttonText && banner.buttonLink && (
          <a
            href={banner.buttonLink}
            className="bg-white text-gray-900 px-4 py-2 rounded font-medium hover:bg-gray-100 transition"
          >
            {banner.buttonText}
          </a>
        )}
      </div>
    </div>
  );
};

export default CheckoutBanner;