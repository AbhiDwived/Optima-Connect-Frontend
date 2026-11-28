"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import ProductRowScroller from "./ProductRowScroller";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";

interface BrandOption {
  _id: string;
  name: string;
  slug: string;
  logo?: string;
}

function formatBrandTitle(raw: string): string {
  if (!raw) return "";
  const upperMap: Record<string, string> = {
    tw: "TW",
    sr: "SR",
    r: "R",
    ac: "AC",
    dc: "DC",
    op: "OP",
    led: "LED",
    iso: "ISO",
    bis: "BIS",
    isi: "ISI",
    ce: "CE",
  };
  return raw
    .trim()
    .replace(/[_-]+/g, " ")
    .split(/\s+/)
    .map((word) => {
      const lower = word.toLowerCase();
      if (upperMap[lower]) return upperMap[lower];
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

function getBrandInitials(name: string): string {
  if (!name) return "B";
  const words = name.trim().split(/\s+/);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export default function TopBrandsSection({
  brands,
  prefetchedBrands,
}: {
  brands: string[];
  prefetchedBrands?: BrandOption[];
}) {
  const allBrands = prefetchedBrands || [];

  if (!brands || brands.length === 0) return null;

  return (
    <div className="cv-auto space-y-4 pt-6 sm:pt-8 border-t border-gray-200/90">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between pb-3 sm:pb-4 border-b border-gray-100 gap-2.5">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase bg-orange-100/80 text-orange-800 mb-1.5">
            <svg className="w-3.5 h-3.5 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            Verified Manufacturers
          </div>
          <h2 className="text-lg sm:text-2xl font-bold text-gray-900 tracking-tight">
            Top Brands
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Explore certified industrial tools, testing equipment, and supplies from trusted brand partners.
          </p>
        </div>
      </div>

      {/* One sliding row of all brands: 12 visible on desktop, 6 on tablet, use the arrows for more. */}
      <ProductRowScroller>
        {brands.map((brandName, bIdx) => {
          const matchedBrand = allBrands.find(
            (b) =>
              (b.name && b.name.toLowerCase() === brandName.toLowerCase()) ||
              (b.slug && b.slug.toLowerCase() === brandName.toLowerCase()) ||
              (b.slug && b.slug.toLowerCase() === brandName.toLowerCase().replace(/\s+/g, "-")) ||
              b._id === brandName
          );
          const logoUrl = matchedBrand?.logo;
          const displayName = matchedBrand?.name || formatBrandTitle(brandName);
          const brandSlug = matchedBrand?.slug || brandName.toLowerCase().trim().replace(/\s+/g, "-");
          return (
            <Link
              key={`top-brand-${bIdx}`}
              href={`/brand/${brandSlug}`}
              prefetch={false}
              title={displayName}
              className="group shrink-0 snap-start w-[96px] sm:w-[calc((100%-2.5rem)/6)] lg:w-[calc((100%-8.25rem)/12)] flex flex-col items-center gap-1.5 p-2 bg-white rounded-xl border border-gray-200/90 hover:border-orange-500 hover:shadow-md transition-all"
            >
              <div className="w-full h-12 flex items-center justify-center">
                {logoUrl ? (
                  <Image
                    src={getOptimizedImageUrl(logoUrl, "400")}
                    alt={`${displayName} Brand Logo`}
                    width={80}
                    height={48}
                    className="max-h-12 w-auto max-w-full object-contain group-hover:scale-105 transition-transform duration-200"
                    loading="lazy"
                  />
                ) : (
                  <span className="text-sm font-bold text-orange-700">{getBrandInitials(displayName)}</span>
                )}
              </div>
              <span className="w-full text-center text-[11px] sm:text-xs font-semibold text-gray-800 group-hover:text-orange-600 truncate">
                {displayName}
              </span>
            </Link>
          );
        })}
      </ProductRowScroller>
    </div>
  );
}
