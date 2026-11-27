import React from "react";
import ProductCardSkeleton from "./ProductCardSkeleton";

export default function CategorySkeleton() {
  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-6">
      {/* Breadcrumb skeleton */}
      <div className="flex items-center gap-2 mb-4 animate-pulse">
        <div className="h-3 w-16 bg-gray-200 rounded" />
        <span className="text-gray-300">/</span>
        <div className="h-3 w-20 bg-gray-200 rounded" />
        <span className="text-gray-300">/</span>
        <div className="h-3 w-24 bg-gray-200 rounded" />
      </div>

      {/* Header skeleton */}
      <div className="flex items-baseline justify-between gap-4 mb-6 animate-pulse">
        <div className="h-8 w-56 bg-gray-200 rounded" />
        <div className="h-4 w-32 bg-gray-200 rounded hidden sm:block" />
      </div>

      {/* Products Grid skeleton */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-3 sm:gap-4">
        {Array.from({ length: 14 }).map((_, idx) => (
          <ProductCardSkeleton key={idx} />
        ))}
      </div>
    </div>
  );
}
