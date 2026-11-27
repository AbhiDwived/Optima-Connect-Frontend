"use client";

import React from "react";
import { Banner, BannerType } from "./types";
import HomepageHeroBanner from "./HomepageHeroBanner";
import CategoryBanner from "./CategoryBanner";
import BrandBanner from "./BrandBanner";
import SidebarBanner from "./SidebarBanner";
import PopupBanner from "./PopupBanner";
import AnnouncementBar from "./AnnouncementBar";
import SmallGridBanners from "./SmallGridBanners";
import FooterBanner from "./FooterBanner";
import PromotionalBanner from "./PromotionalBanner";
import DealOfferBanner from "./DealOfferBanner";

interface BannerManagerProps {
  type: BannerType;
  position?: string;
  categoryId?: string;
  categorySlug?: string;
  brandId?: string;
  brandSlug?: string;
  sellerId?: string;
  initialBanner?: Banner | null;
}

const BannerManager: React.FC<BannerManagerProps> = ({
  type,
  position,
  categoryId,
  categorySlug,
  brandId,
  brandSlug,
  initialBanner,
}) => {
  switch (type) {
    case BannerType.HOMEPAGE_HERO:
      return <HomepageHeroBanner />;
    
    case BannerType.CATEGORY:
      return (
        <CategoryBanner
          categoryId={categoryId}
          categorySlug={categorySlug}
          initialBanner={initialBanner}
        />
      );

    case BannerType.BRAND:
      return (
        <BrandBanner
          brandId={brandId}
          brandSlug={brandSlug}
          initialBanner={initialBanner}
        />
      );
    
    case BannerType.SIDEBAR:
      return <SidebarBanner position={position as "left" | "right"} />;
    
    case BannerType.POPUP:
      return <PopupBanner />;
    
    case BannerType.ANNOUNCEMENT_BAR:
      return <AnnouncementBar />;
    
    case BannerType.SMALL_GRID:
      return <SmallGridBanners />;
    
    case BannerType.FOOTER:
      return <FooterBanner />;
    
    case BannerType.SUBCATEGORY:
    case BannerType.SELLER_STORE:
    case BannerType.PROMOTIONAL:
      return <PromotionalBanner />;
    
    case BannerType.DEAL_OFFER:
      return <DealOfferBanner />;
    
    case BannerType.PRODUCT_PAGE:
    case BannerType.CHECKOUT:
    case BannerType.APP_DOWNLOAD:
    case BannerType.EMAIL_TEMPLATE:
      return (
        <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
          <p className="font-bold">Banner Type: {type}</p>
          <p>This banner type is configured but component needs implementation.</p>
        </div>
      );
    
    default:
      return null;
  }
};

export default BannerManager;