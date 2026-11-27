"use client";

import React from "react";
import { BannerType } from "./types";
import { useBanners } from "./BannerProvider";
import PromotionalBanner from "./PromotionalBanner";
import DealOfferBanner from "./DealOfferBanner";
import CategoryBanner from "./CategoryBanner";
import SidebarBanner from "./SidebarBanner";
import SmallGridBanner from "./SmallGridBanner";
import PopupBanner from "./PopupBanner";
import AnnouncementBar from "./AnnouncementBar";
import FooterBanner from "./FooterBanner";

const ActiveBannersDisplay: React.FC = () => {
  const { banners, loading } = useBanners();

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="animate-pulse bg-gray-200 h-64 rounded-lg"></div>
        <div className="animate-pulse bg-gray-200 h-48 rounded-lg"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {banners[BannerType.ANNOUNCEMENT_BAR]?.length > 0 && <AnnouncementBar />}
      
      {banners[BannerType.PROMOTIONAL]?.length > 0 && <PromotionalBanner />}
      
      {banners[BannerType.DEAL_OFFER]?.length > 0 && <DealOfferBanner />}
      
      {banners[BannerType.CATEGORY]?.length > 0 && <CategoryBanner />}
      
      {banners[BannerType.SMALL_GRID]?.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {banners[BannerType.SMALL_GRID].map((banner, index) => (
            <SmallGridBanner key={banner._id} banner={banner} />
          ))}
        </div>
      )}
      
      {banners[BannerType.SIDEBAR]?.length > 0 && (
        <div className="flex gap-6">
          <div className="flex-1">
          </div>
          <div className="w-80">
            <SidebarBanner />
          </div>
        </div>
      )}
      
      {banners[BannerType.FOOTER]?.length > 0 && <FooterBanner />}
      
      {banners[BannerType.POPUP]?.length > 0 && <PopupBanner />}
    </div>
  );
};

export default ActiveBannersDisplay;