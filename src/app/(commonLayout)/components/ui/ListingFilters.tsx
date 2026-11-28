"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Filter } from "lucide-react";
import CategoryTreeFilter from "./CategoryTreeFilter";
import type { CategoryTreeNode } from "@/lib/catalog/categoryTree";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";

export interface ListingFilterValue {
  category?: string;
  brands?: string[];
  minPrice?: string;
  maxPrice?: string;
  inStock?: boolean;
  featured?: boolean;
  newArrival?: boolean;
  q?: string;
}

export interface ListingFacets {
  brands: { name: string; count: number }[];
  categories: { name: string; count: number }[];
}

export interface BrandOption {
  name: string;
  slug: string;
  logo?: string;
}

/** Builds the /products URL for a set of filters. A category on its own becomes /category/<slug>. */
export function listingHref(v: ListingFilterValue, page = 1): string {
  const q = new URLSearchParams();
  if (v.category) q.set("category", v.category);
  if (v.brands && v.brands.length > 0) q.set("brand", v.brands.join(","));
  if (v.minPrice) q.set("minPrice", v.minPrice);
  if (v.maxPrice) q.set("maxPrice", v.maxPrice);
  if (v.inStock) q.set("inStock", "1");
  if (v.featured) q.set("featured", "1");
  if (v.newArrival) q.set("newArrival", "1");
  if (v.q) q.set("q", v.q);
  const keys = [...q.keys()];
  const pageQs = page > 1 ? `?page=${page}` : "";
  // A category on its own -> /category/<slug>; a single brand on its own -> /brand/<slug>.
  if (v.category && keys.length === 1) return `/category/${v.category}${pageQs}`;
  if (keys.length === 1 && keys[0] === "brand" && v.brands && v.brands.length === 1) {
    return `/brand/${encodeURIComponent(v.brands[0].trim().toLowerCase().replace(/\s+/g, "-"))}${pageQs}`;
  }
  if (page > 1) q.set("page", String(page));
  const s = q.toString();
  return `/products${s ? `?${s}` : ""}`;
}

const brandKey = (s: string) => s.trim().toLowerCase();

/**
 * Sidebar filters shared by /products, category pages and brand pages. Every choice is kept in
 * the URL, so the filters combine with each other and survive pagination and reloads.
 */
export default function ListingFilters({
  tree,
  facets,
  allBrands,
  value,
  lockedBrand,
  hideHeading = false,
  onNavigate,
}: {
  tree: CategoryTreeNode[];
  facets: ListingFacets | null;
  allBrands: BrandOption[];
  value: ListingFilterValue;
  /** Brand page: this brand is always applied and the brand list is hidden. */
  lockedBrand?: string;
  hideHeading?: boolean;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const [showAllBrands, setShowAllBrands] = useState(false);
  const [minInput, setMinInput] = useState(value.minPrice || "");
  const [maxInput, setMaxInput] = useState(value.maxPrice || "");
  useEffect(() => {
    setMinInput(value.minPrice || "");
    setMaxInput(value.maxPrice || "");
  }, [value.minPrice, value.maxPrice]);

  const base: ListingFilterValue = {
    ...value,
    brands: lockedBrand ? Array.from(new Set([lockedBrand, ...(value.brands || [])])) : value.brands || [],
  };
  const go = (next: Partial<ListingFilterValue>) => {
    onNavigate?.();
    router.push(listingHref({ ...base, ...next }));
  };

  const brandBySlugOrName = useMemo(() => {
    const m = new Map<string, BrandOption>();
    for (const b of allBrands) {
      m.set(brandKey(b.name), b);
      if (b.slug) m.set(brandKey(b.slug), b);
    }
    return m;
  }, [allBrands]);

  const selectedBrandKeys = new Set(
    (base.brands || []).map((b) => brandKey(brandBySlugOrName.get(brandKey(b))?.name || b))
  );

  // Brand list: brands that have products with the other filters applied (plus any selected one).
  const brandList: (BrandOption & { count?: number })[] = useMemo(() => {
    const list: (BrandOption & { count?: number })[] = [];
    const seen = new Set<string>();
    for (const f of facets?.brands || []) {
      const k = brandKey(f.name);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      const known = brandBySlugOrName.get(k);
      list.push({ name: known?.name || f.name, slug: known?.slug || f.name, logo: known?.logo, count: f.count });
    }
    for (const b of base.brands || []) {
      const known = brandBySlugOrName.get(brandKey(b));
      const k = brandKey(known?.name || b);
      if (!seen.has(k)) {
        seen.add(k);
        list.push({ name: known?.name || b, slug: known?.slug || b, logo: known?.logo, count: 0 });
      }
    }
    if (!facets) return allBrands.map((b) => ({ ...b }));
    // Selected brands first, so a checked brand is always visible.
    const sel = new Set((base.brands || []).map((b) => brandKey(brandBySlugOrName.get(brandKey(b))?.name || b)));
    return [...list.filter((b) => sel.has(brandKey(b.name))), ...list.filter((b) => !sel.has(brandKey(b.name)))];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facets, allBrands, brandBySlugOrName, value.brands]);

  const counts = useMemo(
    () => (facets ? new Map(facets.categories.map((c) => [c.name.toLowerCase(), c.count])) : null),
    [facets]
  );

  const toggleBrand = (b: BrandOption) => {
    const k = brandKey(b.name);
    const current = (value.brands || []).filter((x) => brandKey(brandBySlugOrName.get(brandKey(x))?.name || x) !== brandKey(lockedBrand || "\u0000"));
    const has = current.some((x) => brandKey(brandBySlugOrName.get(brandKey(x))?.name || x) === k);
    const nextBrands = has
      ? current.filter((x) => brandKey(brandBySlugOrName.get(brandKey(x))?.name || x) !== k)
      : [...current, b.slug || b.name];
    onNavigate?.();
    router.push(listingHref({ ...value, brands: lockedBrand ? [lockedBrand, ...nextBrands] : nextBrands }));
  };

  const applyPrice = () => {
    const min = minInput && Number(minInput) > 0 ? String(Math.round(Number(minInput))) : "";
    const max = maxInput && Number(maxInput) > 0 ? String(Math.round(Number(maxInput))) : "";
    if (min === (value.minPrice || "") && max === (value.maxPrice || "")) return;
    go({ minPrice: min, maxPrice: max });
  };

  const clearAll = () => {
    onNavigate?.();
    router.push(lockedBrand ? listingHref({ brands: [lockedBrand] }) : "/products");
  };

  const visibleBrands = showAllBrands ? brandList : brandList.slice(0, 15);
  const row = (active: boolean) =>
    `flex items-center gap-2 cursor-pointer rounded-lg px-1.5 py-1 min-w-0 transition-colors ${active ? "bg-orange-50" : "hover:bg-gray-50"}`;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex justify-between items-center shrink-0 pb-2 border-b border-gray-100">
        {hideHeading ? (
          <span />
        ) : (
          <h2 className="font-bold text-base text-gray-900 flex items-center gap-1.5">
            <Filter size={16} className="text-accent-orange-dark" /> Filters
          </h2>
        )}
        <button onClick={clearAll} className="text-xs font-semibold text-accent-orange-dark hover:text-orange-800 transition-colors">
          Clear All
        </button>
      </div>

      {tree.length > 0 && (
        <CategoryTreeFilter
          tree={tree}
          activeSlug={value.category || ""}
          counts={counts}
          allHref={listingHref({ ...base, category: "" })}
          hrefForSlug={(slug) => listingHref({ ...base, category: slug })}
        />
      )}

      {!lockedBrand && (
        <div className="flex flex-col shrink-0 rounded-xl border border-gray-100 p-2">
          <div className="flex justify-between items-center shrink-0 mb-1 px-1">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Brand</p>
            {(value.brands || []).length > 0 && (
              <button onClick={() => go({ brands: [] })} className="text-xs font-semibold text-accent-orange-dark hover:text-orange-800 transition-colors">
                Clear
              </button>
            )}
          </div>
          <div className="no-scrollbar overflow-y-auto max-h-[260px] space-y-0 pr-0">
            {brandList.length === 0 && <p className="text-xs text-gray-400 italic px-1.5 py-1">No brands for these filters.</p>}
            {visibleBrands.map((brand) => {
              const active = selectedBrandKeys.has(brandKey(brand.name));
              return (
                <label key={brand.slug || brand.name} className={row(active)}>
                  <input type="checkbox" checked={active} onChange={() => toggleBrand(brand)} className="shrink-0 accent-orange-600" />
                  {brand.logo?.startsWith("http") && (
                    <Image
                      src={getOptimizedImageUrl(brand.logo, "400")}
                      alt={`${brand.name} logo`}
                      width={20}
                      height={20}
                      className="w-5 h-5 rounded-full object-cover shrink-0 border border-gray-100"
                    />
                  )}
                  <span className={`text-sm truncate min-w-0 flex-1 ${active ? "text-orange-700 font-semibold" : "text-gray-700"}`}>
                    {brand.name}
                  </span>
                  {brand.count ? <span className="text-xs text-gray-400 shrink-0">{brand.count}</span> : null}
                </label>
              );
            })}
            {brandList.length > 15 && (
              <button
                type="button"
                onClick={() => setShowAllBrands(!showAllBrands)}
                className="text-xs font-semibold text-accent-orange-dark hover:underline pt-1.5 px-1.5 block w-full text-left cursor-pointer"
              >
                {showAllBrands ? "– Show less" : `+ Show all (${brandList.length})`}
              </button>
            )}
          </div>
        </div>
      )}

      <form
        className="shrink-0 rounded-xl border border-gray-100 p-2"
        onSubmit={(e) => {
          e.preventDefault();
          applyPrice();
        }}
      >
        <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1 px-1">Price Range (₹)</p>
        <div className="flex items-center gap-1.5">
          <input
            type="number"
            min={0}
            placeholder="Min"
            value={minInput}
            onChange={(e) => setMinInput(e.target.value)}
            className="w-1/2 px-2 py-1 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
          />
          <span className="text-gray-300 text-sm shrink-0">–</span>
          <input
            type="number"
            min={0}
            placeholder="Max"
            value={maxInput}
            onChange={(e) => setMaxInput(e.target.value)}
            className="w-1/2 px-2 py-1 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
          />
        </div>
        <button
          type="submit"
          className="mt-2 w-full text-xs font-semibold text-white bg-[#F85606] hover:bg-[#C24500] rounded-lg py-1.5 transition-colors"
        >
          Apply
        </button>
      </form>

      <div className="shrink-0 rounded-xl border border-gray-100 p-2 space-y-0">
        {[
          { label: "In Stock Only", checked: !!value.inStock, key: "inStock" as const },
          { label: "Featured Products", checked: !!value.featured, key: "featured" as const },
          { label: "New Arrivals", checked: !!value.newArrival, key: "newArrival" as const },
        ].map(({ label, checked, key }) => (
          <label key={label} className={row(checked)}>
            <input type="checkbox" checked={checked} onChange={() => go({ [key]: !checked })} className="shrink-0 accent-orange-600" />
            <span className={`text-sm ${checked ? "text-orange-700 font-semibold" : "text-gray-700"}`}>{label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
