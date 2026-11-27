"use client";

import React from "react";
import { BannerType } from "./types";
import { useBanners } from "./BannerProvider";
import SmallGridBanner from "./SmallGridBanner";

const SmallGridBanners: React.FC = () => {
  const { getBanners, loading } = useBanners();
  const banners = getBanners(BannerType.SMALL_GRID);

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-gray-200 animate-pulse rounded-lg h-64"></div>
        ))}
      </div>
    );
  }

  if (!banners || banners.length === 0) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
      {banners.map((banner) => (
        <SmallGridBanner key={banner._id} banner={banner} />
      ))}
    </div>
  );
};

export default SmallGridBanners;