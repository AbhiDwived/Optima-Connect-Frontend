"use client";

import React, { useState, useEffect } from 'react';
import ServerProductGrid from './ServerProductGrid';
import type { Product } from './ProductCart';
import { calculateDiscountPercentage, calculateFinalPrice, pruneProductForCard } from '@/lib/utils/productUtils';

interface RecentProduct {
  _id: string;
  name: string;
  price: number;
  image: string;
  viewedAt: string;
  urlSlug?: string;
  variantPrice?: number;
  originalPrice?: number;
  discountPercentage?: number;
  lastVerifiedAt?: number;
  /** Card fields (brand, category, prices, stock, GST) used to render the standard product card */
  card?: Record<string, any>;
}

const RecentlyViewed: React.FC = () => {
  const [recentProducts, setRecentProducts] = useState<RecentProduct[]>([]);
  const [visibleCount, setVisibleCount] = useState(8);

  useEffect(() => {
    const updateVisibleCount = () => {
      const width = window.innerWidth;
      if (width >= 768) setVisibleCount(8);
      else if (width >= 640) setVisibleCount(6);
      else setVisibleCount(4);
    };

    updateVisibleCount();
    window.addEventListener('resize', updateVisibleCount);
    return () => window.removeEventListener('resize', updateVisibleCount);
  }, []);

  const containerRef = React.useRef<HTMLDivElement>(null);
  const [hasIntersected, setHasIntersected] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setHasIntersected(true);
          observer.disconnect();
        }
      },
      { rootMargin: '300px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [recentProducts.length]);

  useEffect(() => {
    let cancelled = false;

    // Load from local storage immediately to avoid layout shift
    try {
      const initialViewed = JSON.parse(localStorage.getItem('recentlyViewed') || '[]');
      if (Array.isArray(initialViewed) && initialViewed.length > 0) {
        setRecentProducts(initialViewed);
      }
    } catch {}

    if (!hasIntersected) return;

    const timer = setTimeout(async () => {
      try {
        const viewed = JSON.parse(localStorage.getItem('recentlyViewed') || '[]');
        if (!Array.isArray(viewed) || viewed.length === 0 || cancelled) return;

        const targetProducts = viewed.slice(0, 8);
        const now = Date.now();

        // Skip network refetch if all products were verified within the last 15 minutes
        const needsVerification = targetProducts.some(
          (p) => !p.name || !p.card || !p.lastVerifiedAt || now - p.lastVerifiedAt > 15 * 60 * 1000
        );

        if (!needsVerification) {
          return;
        }

        const results = await Promise.all(
          targetProducts.map(async (product) => {
            try {
              const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/product/${product._id}`);
              if (!res.ok) return null;
              const data = await res.json();
              if (data?.success && data?.data?.status === 'active' && !data?.data?.isDeleted) {
                const productData = data.data;
                const firstVariant = productData.variants?.[0];

                const discountPercentage = calculateDiscountPercentage(
                  productData.price,
                  productData.discountPrice,
                  productData.discountPercentage
                );
                const finalPrice = calculateFinalPrice(
                  productData.price,
                  productData.discountPrice,
                  productData.discountPercentage,
                  productData.finalPrice
                );

                const displayOriginalPrice = firstVariant?.baseprice || firstVariant?.price || productData.price;
                const displayFinalPrice = firstVariant?.finalprice || finalPrice;
                const displayDiscountPercentage = firstVariant?.discount || discountPercentage;

                return {
                  ...product,
                  urlSlug: productData.urlSlug,
                  variantPrice: displayFinalPrice,
                  originalPrice: displayOriginalPrice,
                  discountPercentage: displayDiscountPercentage,
                  lastVerifiedAt: Date.now(),
                  card: pruneProductForCard(productData),
                };
              }
            } catch {
              return null;
            }
            return null;
          })
        );

        if (!cancelled) {
          const validProducts = results.filter((p): p is RecentProduct => p !== null);
          setRecentProducts(validProducts);

          if (validProducts.length > 0) {
            localStorage.setItem('recentlyViewed', JSON.stringify(validProducts));
          }
        }
      } catch (error) {
        console.error('Error loading recently viewed products:', error);
      }
    }, 1500);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [hasIntersected]);

  if (!recentProducts.some((p) => p.card)) return <div ref={containerRef} />;

  return (
    <div ref={containerRef} className="mt-2 sm:mt-3 bg-white p-3 sm:p-4 border border-gray-200 rounded-lg shadow-md">
      <div className="mb-3 sm:mb-4">
        <h3 className="text-lg sm:text-xl font-semibold text-gray-800 text-center">Still looking for these?</h3>
      </div>

      {/* Same product card as the rest of the site (brand / sub-category, MRP, price + GST, stock). */}
      <ServerProductGrid
        products={recentProducts.filter((p) => p.card).map((p) => p.card as Product)}
        columns={12}
        singleRow
      />
    </div>
  );
};

export default RecentlyViewed;
