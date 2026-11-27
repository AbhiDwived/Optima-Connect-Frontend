import { cache } from 'react';
import { Banner, BannerType } from './types';

const API_BASE_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;

export const getActiveBannersByType = cache(async (): Promise<Record<BannerType, Banner[]>> => {
  if (!API_BASE_URL) return {} as Record<BannerType, Banner[]>;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(`${API_BASE_URL}/banner/active`, {
      next: { revalidate: 300 },
      signal: controller.signal,
    });
    if (!res.ok) return {} as Record<BannerType, Banner[]>;

    const data = await res.json();
    const banners: Banner[] = Array.isArray(data?.data) ? data.data : [];
    return banners
      .filter((banner) => banner.isActive)
      .reduce((acc: Record<BannerType, Banner[]>, banner) => {
        if (!acc[banner.type]) acc[banner.type] = [];
        acc[banner.type].push(banner);
        return acc;
      }, {} as Record<BannerType, Banner[]>);
  } catch {
    return {} as Record<BannerType, Banner[]>;
  } finally {
    clearTimeout(timeout);
  }
});
