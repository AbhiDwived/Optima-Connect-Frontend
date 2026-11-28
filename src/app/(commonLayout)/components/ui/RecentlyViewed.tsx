"use client";

import React, { useState, useEffect } from 'react';
import ProductCardImage from './ProductCardImage';
import Link from 'next/link';
import { formatPrice, calculateDiscountPercentage, calculateFinalPrice } from '@/lib/utils/productUtils';
import { getOptimizedImageUrl } from '@/lib/utils/imageUrlHelper';
import { getProductAltText, getProductImageTitle } from '@/lib/utils/seoImageHelper';
import { slugify } from '@/lib/utils/slug';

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
          (p) => !p.name || !p.lastVerifiedAt || now - p.lastVerifiedAt > 15 * 60 * 1000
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
  }, []);

  if (recentProducts.length === 0) return null;

  return (
    <div ref={containerRef} className="mt-4 sm:mt-8 bg-white p-3 sm:p-6 border border-gray-200 rounded-lg shadow-md">
      <div className="mb-3 sm:mb-4">
        <h3 className="text-lg sm:text-xl font-semibold text-gray-800 text-center">Still looking for these?</h3>
      </div>

      <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-1 sm:gap-4">
        {recentProducts.slice(0, visibleCount).map((product) => (
          <Link
            key={product._id}
            href={`/product/${product.urlSlug || (product.name ? slugify(product.name) : product._id)}`}
            className="group block"
          >
            <div className="bg-gray-50 rounded p-1 sm:p-3 hover:shadow-md transition-shadow">
              <div className="relative w-full h-12 sm:h-24 mb-1 sm:mb-2">
                <ProductCardImage
                  images={product.image ? [getOptimizedImageUrl(product.image, '400')].filter(Boolean) : []}
                  alt={getProductAltText(product, { context: 'card' })}
                  title={getProductImageTitle(product, { context: 'card' })}
                  sizes="(max-width: 640px) 25vw, (max-width: 768px) 16vw, 12vw"
                  className="object-contain rounded"
                />
              </div>
              <h4 className="text-[10px] sm:text-sm font-medium text-gray-800 truncate group-hover:text-[#9A3412] leading-tight">
                {product.name}
              </h4>
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-[10px] sm:text-sm text-[#9A3412] font-semibold">
                  ₹{formatPrice(product.variantPrice || product.price)}
                </span>
                <span className="text-[9px] sm:text-[10px] text-gray-600">+ GST</span>
                {(product.discountPercentage || 0) > 0 && (
                  <span className="text-[9px] sm:text-xs text-gray-600 line-through">
                    ₹{formatPrice(product.originalPrice || product.price)}
                  </span>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default RecentlyViewed;
