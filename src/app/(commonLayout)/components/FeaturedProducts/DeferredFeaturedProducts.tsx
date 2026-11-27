"use client";

import React, { useState, useEffect, useRef } from "react";
import ProductCart, { Product } from "../ui/ProductCart";
import { pruneProductForCard } from "@/lib/utils/productUtils";

export default function DeferredFeaturedProducts({ limit = 6 }: { limit?: number }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);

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
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "";

    const fetchFeatured = async () => {
      try {
        const res = await fetch(`${apiBase}/product/featured?limit=${limit}&compact=true`);
        if (res.ok) {
          const json = await res.json();
          const list = Array.isArray(json.data) ? json.data : [];
          if (isMounted) setProducts(list.map(pruneProductForCard));
        }
      } catch (err) {
        console.error("Error loading deferred featured products:", err);
      }
    };

    fetchFeatured();
    return () => {
      isMounted = false;
    };
  }, [shouldLoad, limit]);

  return (
    <div ref={containerRef} className="w-full min-h-[380px] py-2 sm:py-4 px-2 sm:px-4">
      {shouldLoad && products.length > 0 ? (
        <section className="w-full">
          <h2 className="text-2xl sm:text-3xl font-bold text-left mb-2 sm:mb-4 text-gray-800">
            Featured Products
          </h2>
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
