"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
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
            Featured Top Brands
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Explore certified industrial tools, testing equipment, and supplies from trusted brand partners.
          </p>
        </div>
        <Link
          href="/brand"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-orange-800 hover:text-orange-900 bg-orange-50 hover:bg-orange-100/80 border border-orange-300 px-3 py-1.5 rounded-lg transition-all shadow-2xs group flex-shrink-0 self-start sm:self-auto"
        >
          <span>View All Brands</span>
          <span className="transition-transform group-hover:translate-x-0.5 font-bold">→</span>
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 sm:gap-3.5 pt-1">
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
          const initials = getBrandInitials(displayName);

          return (
            <Link
              key={`bottom-top-brand-${bIdx}`}
              href={`/brand/${brandSlug}`}
              className="group relative flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-3 bg-white rounded-xl border border-gray-200/90 shadow-2xs hover:shadow-md hover:border-orange-500 transition-all duration-200 hover:-translate-y-0.5"
            >
              {logoUrl ? (
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-white border border-gray-100 p-1 flex items-center justify-center flex-shrink-0 shadow-2xs group-hover:border-orange-200 transition-colors overflow-hidden">
                  <Image
                    src={getOptimizedImageUrl(logoUrl, "400")}
                    alt={`${displayName} Brand Logo`}
                    title={`${displayName} Brand - Industrial Equipment on Optima Connect`}
                    width={44}
                    height={44}
                    className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-200"
                    loading="lazy"
                  />
                </div>
              ) : (
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-gradient-to-br from-orange-50 to-amber-50 border border-orange-100/90 flex items-center justify-center flex-shrink-0 text-xs sm:text-sm font-bold text-orange-700 group-hover:bg-orange-600 group-hover:text-white transition-colors duration-200 shadow-2xs">
                  {initials}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="text-xs sm:text-sm font-semibold text-gray-900 group-hover:text-orange-600 transition-colors truncate">
                  {displayName}
                </div>
              </div>
              <svg
                className="w-3.5 h-3.5 text-gray-300 group-hover:text-orange-500 transition-transform duration-200 group-hover:translate-x-0.5 flex-shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
