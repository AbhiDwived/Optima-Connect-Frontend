"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import CategoryImage from "./CategoryImage";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";
import type { CategoryTreeNode } from "@/lib/catalog/categoryTree";

interface FlyoutProduct {
  _id: string;
  name: string;
  urlSlug?: string;
  price?: number;
  finalPrice?: number;
  isPriceOnRequest?: boolean;
  productImages?: string[];
}

const PRODUCTS_PER_SUB = 8;
const cache = new Map<string, FlyoutProduct[]>();

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

/**
 * Sub-category list for one main category (single column). Hovering a sub-category
 * opens a third column with its top products (highest price first).
 */
export default function SubCategoryFlyout({ main }: { main: CategoryTreeNode }) {
  const [active, setActive] = useState<string | null>(null);
  const [products, setProducts] = useState<FlyoutProduct[] | null>(null);
  const [loading, setLoading] = useState(false);
  const latest = useRef<string | null>(null);

  const show = async (slug: string) => {
    setActive(slug);
    latest.current = slug;
    const hit = cache.get(slug);
    if (hit) {
      setProducts(hit);
      return;
    }
    setProducts(null);
    setLoading(true);
    try {
      const api = process.env.NEXT_PUBLIC_API_URL;
      const res = await fetch(`${api}/product/category/${slug}?compact=true&page=1&limit=${PRODUCTS_PER_SUB}&sort=price_desc`);
      const json = await res.json();
      const list: FlyoutProduct[] = Array.isArray(json?.data) ? json.data : [];
      cache.set(slug, list);
      if (latest.current === slug) setProducts(list);
    } catch {
      if (latest.current === slug) setProducts([]);
    } finally {
      if (latest.current === slug) setLoading(false);
    }
  };

  const activeSub = main.children.find((c) => c.slug === active);

  return (
    <div className="hidden group-hover/main:flex absolute left-full top-0 pl-1 h-full z-30" onMouseLeave={() => setActive(null)}>
      {/* Column 2: sub-categories */}
      <div className="w-72 h-full bg-white border border-gray-200 rounded-xl shadow-lg p-3 flex flex-col">
        <Link href={`/category/${main.slug}`} prefetch={false} className="block text-base font-bold text-[#0B3366] hover:text-[#C24500] mb-2 px-2">
          {main.name} →
        </Link>
        <ul className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-0.5">
          {main.children.map((sub) => (
            <li key={sub._id} onMouseEnter={() => show(sub.slug)}>
              <Link
                href={`/category/${sub.slug}`}
                prefetch={false}
                className={`flex items-center gap-2 px-2 py-1.5 rounded-md text-sm hover:bg-orange-50 hover:text-[#C24500] ${
                  active === sub.slug ? "bg-orange-50 text-[#C24500]" : "text-gray-700"
                }`}
              >
                <span className="relative w-6 h-6 shrink-0 rounded bg-white border border-gray-100 overflow-hidden">
                  <CategoryImage src={sub.image || "/placeholder-category.svg"} alt={sub.name} title={sub.name} fill sizes="24px" className="object-contain p-0.5" />
                </span>
                <span className="truncate">{sub.name}</span>
                {sub.productCount ? <span className="ml-auto text-xs text-gray-400">{sub.productCount}</span> : null}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* Column 3: products of the hovered sub-category */}
      {activeSub && (
        <div className="w-80 h-full ml-1 bg-white border border-gray-200 rounded-xl shadow-lg p-3 flex flex-col">
          <Link href={`/category/${activeSub.slug}`} prefetch={false} className="block text-sm font-bold text-[#0B3366] hover:text-[#C24500] mb-2 px-2 truncate">
            {activeSub.name} → View all{activeSub.productCount ? ` ${activeSub.productCount}` : ""}
          </Link>
          <ul className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-0.5">
            {loading && !products && <li className="px-2 py-3 text-sm text-gray-400">Loading…</li>}
            {products?.length === 0 && <li className="px-2 py-3 text-sm text-gray-400">No products yet.</li>}
            {products?.map((p) => {
              const img = p.productImages?.[0];
              const price = p.finalPrice || p.price || 0;
              return (
                <li key={p._id}>
                  <Link
                    href={`/product/${p.urlSlug || p._id}`}
                    prefetch={false}
                    className="flex items-center gap-2.5 px-2 py-1.5 rounded-md hover:bg-orange-50 group/p"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img ? getOptimizedImageUrl(img, "400") || img : "/placeholder-category.svg"}
                      alt=""
                      loading="lazy"
                      className="w-10 h-10 shrink-0 object-contain rounded border border-gray-100 bg-white"
                    />
                    <span className="flex-1 min-w-0">
                      <span className="block text-[13px] leading-snug text-gray-800 group-hover/p:text-[#C24500] line-clamp-2">{p.name}</span>
                      <span className="block text-xs font-semibold text-[#C24500]">
                        {p.isPriceOnRequest || !price ? "Price on request" : `${inr(price)} + GST`}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
