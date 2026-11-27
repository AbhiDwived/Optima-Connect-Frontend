"use client";

import React from "react";
import Image from "next/image";
import { BannerType } from "./types";
import { useBanners } from "./BannerProvider";

const ProductPageBanner: React.FC = () => {
  const { getBanner, loading } = useBanners();
  const banner = getBanner(BannerType.PRODUCT_PAGE);

  if (loading) {
    return <div className="bg-gray-200 animate-pulse rounded-lg h-32 mb-4"></div>;
  }

  if (!banner) return null;

  return (
    <div className="relative bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg overflow-hidden mb-4">
      <Image
        src={banner.imageUrl}
        alt={banner.title || "Product Page Banner"}
        title={banner.title || "Product Page Banner"}
        width={800}
        height={150}
        className="w-full h-32 object-cover opacity-90"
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

export default ProductPageBanner;