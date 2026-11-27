"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Banner, BannerType } from "./types";

interface BannerContextType {
  banners: Record<BannerType, Banner[]>;
  loading: boolean;
  error: string | null;
  getBanner: (type: BannerType) => Banner | null;
  getBanners: (type: BannerType) => Banner[];
}

const BannerContext = createContext<BannerContextType | undefined>(undefined);

interface BannerProviderProps {
  children: ReactNode;
  initialBanners?: Record<BannerType, Banner[]>;
}

export const BannerProvider: React.FC<BannerProviderProps> = ({ children, initialBanners }) => {
  const [banners, setBanners] = useState<Record<BannerType, Banner[]>>(
    initialBanners ?? ({} as Record<BannerType, Banner[]>)
  );
  const [loading, setLoading] = useState(!initialBanners);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialBanners) {
      setBanners(initialBanners);
      return;
    }

    const fetchAllBanners = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/banner/active');
        const data = await response.json();

        if (data.success && data.data) {
          const activeBanners = data.data.filter((banner: Banner) => banner.isActive);
          const groupedBanners = activeBanners.reduce((acc: Record<BannerType, Banner[]>, banner: Banner) => {
            if (!acc[banner.type]) {
              acc[banner.type] = [];
            }
            acc[banner.type].push(banner);
            return acc;
          }, {} as Record<BannerType, Banner[]>);

          setBanners(groupedBanners);
        }
      } catch (err) {
        setError('Failed to fetch banners');
        console.error('Banner fetch error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAllBanners();
  }, [initialBanners]);

  const getBanner = (type: BannerType): Banner | null => {
    const typeBanners = banners[type];
    return typeBanners && typeBanners.length > 0 ? typeBanners[0] : null;
  };

  const getBanners = (type: BannerType): Banner[] => {
    return banners[type] || [];
  };

  return (
    <BannerContext.Provider value={{ banners, loading, error, getBanner, getBanners }}>
      {children}
    </BannerContext.Provider>
  );
};

export const useBanners = (): BannerContextType => {
  const context = useContext(BannerContext);
  if (!context) {
    throw new Error('useBanners must be used within a BannerProvider');
  }
  return context;
};