import ReactDOM from "react-dom";
import { BannerType, Banner as BannerItem } from "@/app/components/banners/types";
import StaticHeroBanner from "@/app/components/banners/StaticHeroBanner";
import HomepageHeroBanner from "@/app/components/banners/HomepageHeroBanner";
import { getActiveBannersByType } from "@/app/components/banners/banner.server";
import { getBannerImageUrl } from "@/lib/utils/imageUrlHelper";

export default async function Banner() {
  const groupedBanners = await getActiveBannersByType();
  const heroBanners: BannerItem[] = groupedBanners[BannerType.HOMEPAGE_HERO] || [];
  const firstBanner = heroBanners[0] || null;

  if (firstBanner?.imageUrl) {
    const mobileSrc = getBannerImageUrl(firstBanner.imageUrl, 750, 60);
    const desktopSrc = getBannerImageUrl(firstBanner.imageUrl, 1600, 60);

    ReactDOM.preload(mobileSrc, {
      as: "image",
      fetchPriority: "high",
      media: "(max-width: 640px)",
    });
    ReactDOM.preload(desktopSrc, {
      as: "image",
      fetchPriority: "high",
      media: "(min-width: 641px)",
    });
  }

  if (heroBanners.length <= 1) {
    return <StaticHeroBanner firstBanner={firstBanner} />;
  }

  return <HomepageHeroBanner initialBanners={heroBanners} />;
}
