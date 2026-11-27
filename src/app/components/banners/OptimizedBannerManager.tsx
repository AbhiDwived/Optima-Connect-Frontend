"use client";

import React, { lazy, Suspense } from "react";
import { Banner, BannerType } from "./types";
import { useBanners } from "./BannerProvider";
import LazyBannerWrapper from "./LazyBannerWrapper";

const HomepageHeroBanner = lazy(() => import("./HomepageHeroBanner"));
const CategoryBanner = lazy(() => import("./CategoryBanner"));
const BrandBanner = lazy(() => import("./BrandBanner"));
const SidebarBanner = lazy(() => import("./SidebarBanner"));
const PopupBanner = lazy(() => import("./PopupBanner"));
const AnnouncementBar = lazy(() => import("./AnnouncementBar"));
const SmallGridBanners = lazy(() => import("./SmallGridBanners"));
const FooterBanner = lazy(() => import("./FooterBanner"));
const PromotionalBanner = lazy(() => import("./PromotionalBanner"));
const DealOfferBanner = lazy(() => import("./DealOfferBanner"));
const ProductPageBanner = lazy(() => import("./ProductPageBanner"));
const CheckoutBanner = lazy(() => import("./CheckoutBanner"));

interface OptimizedBannerManagerProps {
  type: BannerType;
  position?: string;
  categoryId?: string;
  categorySlug?: string;
  brandId?: string;
  brandSlug?: string;
  sellerId?: string;
  priority?: boolean;
  initialBanner?: Banner | null;
}

const BannerSkeleton: React.FC<{ type: BannerType }> = ({ type }) => {
  const getSkeletonHeight = () => {
    switch (type) {
      case BannerType.HOMEPAGE_HERO:
        return "h-[400px] md:h-[600px]";
      case BannerType.PROMOTIONAL:
        return "h-[300px]";
      case BannerType.ANNOUNCEMENT_BAR:
        return "h-12";
      case BannerType.SIDEBAR:
        return "h-[400px] w-[300px]";
      default:
        return "h-[200px]";
    }
  };

  return (
    <div className={`bg-gray-200 animate-pulse rounded-lg ${getSkeletonHeight()}`}>
      <div className="p-4 space-y-3">
        <div className="h-4 bg-gray-300 rounded w-3/4"></div>
        <div className="h-3 bg-gray-300 rounded w-1/2"></div>
      </div>
    </div>
  );
};

const OptimizedBannerManager: React.FC<OptimizedBannerManagerProps> = ({ 
  type, 
  position, 
  categoryId, 
  categorySlug,
  brandId,
  brandSlug,
  priority = false,
  initialBanner,
}) => {
  const { getBanner, getBanners, loading } = useBanners();
  const banner = getBanner(type);
  const banners = getBanners(type);

  if (!loading && !banner && (!banners || banners.length === 0) && !initialBanner) return null;

  const renderBannerComponent = () => {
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
      case BannerType.PROMOTIONAL:
        return <PromotionalBanner />;
      case BannerType.DEAL_OFFER:
        return <DealOfferBanner />;
      case BannerType.PRODUCT_PAGE:
        return <ProductPageBanner />;
      case BannerType.CHECKOUT:
        return <CheckoutBanner />;
      default:
        return (
          <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
            <p className="font-bold">Banner Type: {type}</p>
            <p>This banner type is configured but component needs implementation.</p>
          </div>
        );
    }
  };

  if (priority || type === BannerType.HOMEPAGE_HERO || type === BannerType.ANNOUNCEMENT_BAR) {
    return renderBannerComponent();
  }

  return (
    <LazyBannerWrapper fallback={<BannerSkeleton type={type} />}>
      <Suspense fallback={<BannerSkeleton type={type} />}>
        {renderBannerComponent()}
      </Suspense>
    </LazyBannerWrapper>
  );
};

export default OptimizedBannerManager;