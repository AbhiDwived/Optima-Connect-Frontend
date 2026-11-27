"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import CategoryImage from "./CategoryImage";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";
import type { CategoryTreeNode } from "@/lib/catalog/categoryTree";

interface MenuProduct {
  _id: string;
  name: string;
  urlSlug?: string;
  price?: number;
  finalPrice?: number;
  isPriceOnRequest?: boolean;
  image?: string;
}
type MenuData = Record<string, MenuProduct[]>;

// One request per main category, shared across the page and kept for the visit.
const menuCache = new Map<string, Promise<MenuData>>();
function loadMenu(mainSlug: string): Promise<MenuData> {
  let p = menuCache.get(mainSlug);
  if (!p) {
    p = fetch(`${process.env.NEXT_PUBLIC_API_URL}/product/menu/${mainSlug}`)
      .then((r) => r.json())
      .then((j) => (j?.data && typeof j.data === "object" ? (j.data as MenuData) : {}))
      .catch(() => {
        menuCache.delete(mainSlug);
        return {} as MenuData;
      });
    menuCache.set(mainSlug, p);
  }
  return p;
}

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

/**
 * Sub-categories of one main category (single column). Hovering a sub-category opens a
 * third column with ALL of its products, highest price first. Data for the whole main
 * category loads when the visitor hovers the main category, so sub-category hovers are instant.
 */
export default function SubCategoryFlyout({ main }: { main: CategoryTreeNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<MenuData | null>(null);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const li = rootRef.current?.parentElement;
    if (!li) return;
    const prefetch = () => {
      loadMenu(main.slug).then(setData);
    };
    li.addEventListener("mouseenter", prefetch);
    return () => li.removeEventListener("mouseenter", prefetch);
  }, [main.slug]);

  const activeSub = main.children.find((c) => c.slug === active);
  const products = active && data ? data[active] || [] : null;

  return (
    <div
      ref={rootRef}
      className="hidden group-hover/main:flex absolute left-full top-0 pl-1 h-full z-30"
      onMouseLeave={() => setActive(null)}
    >
      {/* Column 2: sub-categories */}
      <div className="w-72 h-full bg-white border border-gray-200 rounded-xl shadow-lg p-3 flex flex-col">
        <Link href={`/category/${main.slug}`} prefetch={false} className="block text-base font-bold text-[#0B3366] hover:text-[#C24500] mb-2 px-2">
          {main.name} →
        </Link>
        <ul className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-0.5">
          {main.children.map((sub) => (
            <li key={sub._id} onMouseEnter={() => setActive(sub.slug)}>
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

      {/* Column 3: all products of the hovered sub-category */}
      {activeSub && (
        <div className="w-80 h-full ml-1 bg-white border border-gray-200 rounded-xl shadow-lg p-3 flex flex-col">
          <Link href={`/category/${activeSub.slug}`} prefetch={false} className="block text-sm font-bold text-[#0B3366] hover:text-[#C24500] mb-2 px-2 truncate">
            {activeSub.name}
            {products ? ` (${products.length})` : ""} → View page
          </Link>
          <ul className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-0.5">
            {!products && <li className="px-2 py-3 text-sm text-gray-400">Loading…</li>}
            {products?.length === 0 && <li className="px-2 py-3 text-sm text-gray-400">No products yet.</li>}
            {products?.map((p) => {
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
                      src={p.image ? getOptimizedImageUrl(p.image, "400") || p.image : "/placeholder-category.svg"}
                      alt=""
                      loading="lazy"
                      decoding="async"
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
