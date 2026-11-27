"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { getSafeImageUrl } from "@/lib/utils/imageUrlHelper";
import ProductCart, { Product } from "../ui/ProductCart";
import { pruneProductForCard } from "@/lib/utils/productUtils";

interface DeferredCategoryShowcaseProps {
  category: string;
  limit?: number;
}

interface CategoryInfo {
  name: string;
  slug: string;
}

export default function DeferredCategoryShowcase({
  category,
  limit = 6,
}: DeferredCategoryShowcaseProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [categoryData, setCategoryData] = useState<CategoryInfo | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!containerRef.current || shouldLoad) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "600px 0px" } 
    );

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [shouldLoad]);

  useEffect(() => {
    if (!shouldLoad) return;
    let isMounted = true;
    setLoading(true);

    const apiBase = process.env.NEXT_PUBLIC_API_URL || "";

    const fetchShowcaseData = async () => {
      try {
        const [prodRes, catRes] = await Promise.all([
          fetch(`${apiBase}/product/category/${category}?compact=true&page=1&limit=${limit}`),
          fetch(`${apiBase}/category/${category}`),
        ]);

        if (prodRes.ok) {
          const pJson = await prodRes.json();
          const pList = Array.isArray(pJson.data) ? pJson.data : [];
          if (isMounted) setProducts(pList.map(pruneProductForCard));
        }

        if (catRes.ok) {
          const cJson = await catRes.json();
          if (cJson.data && isMounted) {
            setCategoryData({
              name: cJson.data.name || category,
              slug: cJson.data.slug || category,
            });
          }
        } else if (isMounted) {
          setCategoryData({
            name: category.replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
            slug: category,
          });
        }
      } catch (err) {
        console.error("Error loading deferred showcase:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchShowcaseData();
    return () => {
      isMounted = false;
    };
  }, [shouldLoad, category, limit]);

  const displayName =
    categoryData?.name ||
    category.replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());

  return (
    <div ref={containerRef} className="w-full min-h-[380px] py-2 sm:py-4 px-2 sm:px-4">
      {shouldLoad && products.length > 0 ? (
        <section className="w-full">
          <div className="flex items-center justify-between mb-8 sm:mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-800">
              {displayName}
            </h2>
            <Link
              href={`/category/${categoryData?.slug || category}`}
              aria-label={`View all ${displayName}`}
              className="text-sm font-semibold text-gray-700 hover:text-[#C24500] border border-gray-300 rounded-md px-4 py-2.5 min-h-[48px] min-w-[100px] inline-flex items-center justify-center transition-colors"
            >
              View all
            </Link>
          </div>
          <ProductCart products={products} singleRow />
        </section>
      ) : (
        <div className="w-full animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-64 bg-gray-100 rounded-lg"></div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
