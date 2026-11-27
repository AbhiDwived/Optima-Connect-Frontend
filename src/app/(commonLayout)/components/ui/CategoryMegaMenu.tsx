"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronRight, LayoutGrid } from "lucide-react";
import CategoryImage from "./CategoryImage";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";
import type { CategoryTreeNode } from "@/lib/catalog/categoryTree";

interface MenuProduct {
  _id: string;
  name: string;
  brand?: string;
  urlSlug?: string;
  price?: number;
  finalPrice?: number;
  isPriceOnRequest?: boolean;
  image?: string;
}
type MenuData = Record<string, MenuProduct[]>;

// One request per main category, kept for the visit.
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

// Hover timing: switching to another row waits a moment, so a diagonal move toward the
// open column does not jump to the rows it crosses. Leaving the whole menu closes it after a delay.
const SWITCH_DELAY = 180;
const CLOSE_DELAY = 350;

function Thumb({ src, name, size }: { src?: string; name: string; size: string }) {
  return (
    <span className={`relative ${size} shrink-0 rounded bg-white border border-gray-100 overflow-hidden`}>
      <CategoryImage src={src || "/placeholder-category.svg"} alt={name} title={name} fill sizes="28px" className="object-contain p-0.5" />
    </span>
  );
}

export default function CategoryMegaMenu({ tree, asideClass }: { tree: CategoryTreeNode[]; asideClass: string }) {
  const [mainSlug, setMainSlug] = useState<string | null>(null);
  const [subSlug, setSubSlug] = useState<string | null>(null);
  const [data, setData] = useState<Record<string, MenuData>>({});
  const switchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = () => {
    if (switchTimer.current) clearTimeout(switchTimer.current);
    if (closeTimer.current) clearTimeout(closeTimer.current);
  };
  useEffect(() => clearTimers, []);

  const fetchMain = useCallback((slug: string) => {
    loadMenu(slug).then((d) => setData((prev) => (prev[slug] ? prev : { ...prev, [slug]: d })));
  }, []);

  const enterMain = (slug: string) => {
    clearTimers();
    fetchMain(slug);
    if (mainSlug === null) {
      setMainSlug(slug);
      setSubSlug(null);
      return;
    }
    if (slug === mainSlug) return;
    switchTimer.current = setTimeout(() => {
      setMainSlug(slug);
      setSubSlug(null);
    }, SWITCH_DELAY);
  };

  const enterSub = (slug: string) => {
    clearTimers();
    if (subSlug === null) {
      setSubSlug(slug);
      return;
    }
    if (slug === subSlug) return;
    switchTimer.current = setTimeout(() => setSubSlug(slug), SWITCH_DELAY);
  };

  // Being anywhere over an open column cancels pending switches/close.
  const keepOpen = () => clearTimers();

  const leaveMenu = () => {
    clearTimers();
    closeTimer.current = setTimeout(() => {
      setMainSlug(null);
      setSubSlug(null);
    }, CLOSE_DELAY);
  };

  const main = tree.find((m) => m.slug === mainSlug) || null;
  const sub = main?.children.find((c) => c.slug === subSlug) || null;
  const products = main && sub ? data[main.slug]?.[sub.slug] : undefined;

  return (
    <div className="hidden lg:flex relative z-20 shrink-0" onMouseLeave={leaveMenu} onMouseEnter={keepOpen}>
      <aside aria-label="Shop by category" className={asideClass}>
        <div className="flex items-center gap-2 px-4 py-2.5 bg-[#0B3366] text-white rounded-t-xl">
          <LayoutGrid className="w-4 h-4" />
          <span className="text-sm font-bold tracking-wide uppercase">Categories</span>
        </div>
        <ul className="flex-1 min-h-0 overflow-y-auto no-scrollbar py-0.5">
          {tree.map((m) => (
            <li key={m._id} onMouseEnter={() => enterMain(m.slug)}>
              <Link
                href={`/category/${m.slug}`}
                prefetch={false}
                className={`flex items-center gap-2.5 px-3 py-[5px] text-[13px] transition-colors ${
                  mainSlug === m.slug ? "bg-orange-50 text-[#C24500]" : "text-gray-800 hover:bg-orange-50"
                }`}
              >
                <Thumb src={m.image} name={m.name} size="w-5 h-5" />
                <span className="flex-1 truncate font-medium">{m.name}</span>
                <ChevronRight className={`w-4 h-4 ${mainSlug === m.slug ? "text-[#C24500]" : "text-gray-300"}`} />
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href="/category"
          prefetch={false}
          className="block px-4 py-2.5 text-sm font-semibold text-[#C24500] border-t border-gray-100 hover:bg-orange-50 rounded-b-xl"
        >
          View all categories →
        </Link>
      </aside>

      {main && (
        // Columns sit flush against the sidebar and each other (no gaps), so the pointer never leaves the menu.
        <div className="absolute left-full top-0 h-full flex" onMouseEnter={keepOpen}>
          {/* Column 2: sub-categories */}
          <div className="w-72 h-full bg-white border border-gray-200 -ml-px shadow-lg p-3 flex flex-col">
            <Link href={`/category/${main.slug}`} prefetch={false} className="block text-base font-bold text-[#0B3366] hover:text-[#C24500] mb-2 px-2">
              {main.name} →
            </Link>
            <ul className="flex-1 min-h-0 overflow-y-auto no-scrollbar flex flex-col gap-0.5">
              {main.children.map((c) => (
                <li key={c._id} onMouseEnter={() => enterSub(c.slug)}>
                  <Link
                    href={`/category/${c.slug}`}
                    prefetch={false}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded-md text-sm hover:bg-orange-50 hover:text-[#C24500] ${
                      subSlug === c.slug ? "bg-orange-50 text-[#C24500]" : "text-gray-700"
                    }`}
                  >
                    <Thumb src={c.image} name={c.name} size="w-6 h-6" />
                    <span className="truncate">{c.name}</span>
                    {c.productCount ? <span className="ml-auto text-xs text-gray-400">{c.productCount}</span> : null}
                    <ChevronRight className="w-3.5 h-3.5 text-gray-300 shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: all products of the hovered sub-category */}
          {sub && (
            <div className="w-[300px] h-full bg-white border border-gray-200 -ml-px shadow-lg p-2.5 flex flex-col rounded-r-xl">
              <Link href={`/category/${sub.slug}`} prefetch={false} className="block text-sm font-bold text-[#0B3366] hover:text-[#C24500] mb-2 px-2 truncate">
                {sub.name}
                {products ? ` (${products.length})` : ""} → View page
              </Link>
              <ul className="flex-1 min-h-0 overflow-y-auto no-scrollbar flex flex-col divide-y divide-gray-100">
                {!products && <li className="px-2 py-3 text-sm text-gray-400">Loading…</li>}
                {products?.length === 0 && <li className="px-2 py-3 text-sm text-gray-400">No products yet.</li>}
                {products?.map((p) => {
                  const mrp = p.price || 0;
                  const selling = p.finalPrice || mrp;
                  const hasDiscount = mrp > 0 && selling > 0 && selling < mrp;
                  return (
                    <li key={p._id}>
                      <Link
                        href={`/product/${p.urlSlug || p._id}`}
                        prefetch={false}
                        className="flex items-center gap-2 px-1.5 py-2 rounded-md hover:bg-orange-50/60 group/p"
                      >
                        <span className="relative h-9 w-9 flex-shrink-0 rounded-lg bg-gray-50 border border-gray-200/70 overflow-hidden">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={p.image ? getOptimizedImageUrl(p.image, "400") || p.image : "/placeholder-category.svg"}
                            alt={p.name}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-contain p-0.5 group-hover/p:scale-105 transition duration-200"
                          />
                        </span>
                        <span className="flex flex-col flex-grow min-w-0">
                          <span className="text-xs font-semibold line-clamp-1 leading-snug text-gray-800 group-hover/p:text-[#ff6600]" title={p.name}>
                            {p.name}
                          </span>
                          <span className="flex items-center justify-between gap-2 mt-0.5">
                            <span className="text-[11px] text-gray-400 truncate">{p.brand || ""}</span>
                            <span className="flex items-center gap-1.5 shrink-0 text-xs">
                              {p.isPriceOnRequest || !selling ? (
                                <span className="text-[#ff6600] font-bold text-xs">Price on request</span>
                              ) : (
                                <>
                                  {hasDiscount && <span className="text-gray-400 line-through text-[11px]">{inr(mrp)}</span>}
                                  <span className="text-[#ff6600] font-bold text-xs">{inr(selling)}</span>
                                  <span className="text-[10px] text-gray-500">+ GST</span>
                                </>
                              )}
                            </span>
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
      )}
    </div>
  );
}
