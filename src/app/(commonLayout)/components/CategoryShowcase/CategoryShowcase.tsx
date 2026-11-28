import Image from "next/image";
import { getSafeImageUrl } from "@/lib/utils/imageUrlHelper";
import { getBrandAltText, getBrandImageTitle, getCategoryAltText, getCategoryImageTitle } from "@/lib/utils/seoImageHelper";
import Link from "next/link";
import ServerProductGrid from "../ui/ServerProductGrid";
import type { Product } from "../ui/ProductCart";
import { pruneProductForCard } from "@/lib/utils/productUtils";

const API_BASE_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;

export interface CategoryData {
  _id: string;
  name: string;
  slug: string;
  image?: string;
  bannerImage?: string;
}

export interface BrandData {
  _id: string;
  name: string;
  slug: string;
  logo?: string;
}

interface CategoryFacets {
  brands: Array<{ name: string; count: number }>;
}

async function fetchJson<T>(path: string, revalidate: number): Promise<T[]> {
  if (!API_BASE_URL) return [];
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, { next: { revalidate } });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json.data) ? json.data : [];
  } catch {
    return [];
  }
}

async function fetchData<T>(path: string, revalidate: number): Promise<T | null> {
  if (!API_BASE_URL) return null;
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, { next: { revalidate } });
    if (!res.ok) return null;
    const json = await res.json();
    return (json.data ?? null) as T | null;
  } catch {
    return null;
  }
}

async function getCategory(slug: string): Promise<CategoryData | null> {
  if (!API_BASE_URL) return null;
  try {
    const res = await fetch(`${API_BASE_URL}/category/${slug}`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json.data ?? null;
  } catch {
    return null;
  }
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[-_/]+/g, " ")
    .replace(/[^a-z0-9 ]+/g, "")
    .replace(/\s+/g, " ")
    .trim();

const tokens = (s: string) =>
  norm(s)
    .split(" ")
    .map((w) => w.replace(/s$/, ""));

function nameSimilarity(a: string, b: string): number {
  const wa = [...new Set(tokens(a))];
  const wb = [...new Set(tokens(b))];
  const setB = new Set(wb);
  let shared = 0;
  for (const w of wa) {
    if (setB.has(w)) {
      shared += 1;
    } else if (
      w.length >= 5 &&
      wb.some((x) => x.length >= 5 && (w.includes(x) || x.includes(w)))
    ) {
      shared += 0.5;
    }
  }
  return shared / Math.max(wa.length, wb.length);
}

interface CategoryShowcaseProps {
  category: string; 
  limit?: number;
  /** Main category: show these sub-categories instead of related categories */
  subCategories?: { _id: string; name: string; slug: string; image?: string }[];
  prefetchedBrands?: BrandData[];
  prefetchedCategories?: CategoryData[];
  initialProducts?: Product[];
  initialFacets?: CategoryFacets;
}

function formatCategoryName(slug: string): string {
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export default async function CategoryShowcase({
  category,
  limit = 12,
  subCategories,
  prefetchedBrands,
  prefetchedCategories,
  initialProducts,
  initialFacets,
}: CategoryShowcaseProps) {
  const matchedPrefetched = prefetchedCategories?.find((c) => c.slug === category);

  const [categoryDataRes, productsRes, facets, allBrands, allCategories] = await Promise.all([
    matchedPrefetched
      ? Promise.resolve(matchedPrefetched)
      : getCategory(category),
    initialProducts && initialProducts.length > 0
      ? Promise.resolve(initialProducts)
      : fetchJson<Product>(`/product/category/${category}?compact=true&page=1&limit=${limit}&sort=price_desc`, 3600),
    initialFacets
      ? Promise.resolve(initialFacets)
      : fetchData<CategoryFacets>(`/product/category/${category}/facets`, 3600),
    prefetchedBrands && prefetchedBrands.length > 0
      ? Promise.resolve(prefetchedBrands)
      : fetchJson<BrandData>(`/brand/with-products`, 3600),
    prefetchedCategories && prefetchedCategories.length > 0
      ? Promise.resolve(prefetchedCategories)
      : fetchJson<CategoryData>(`/category/with-products`, 3600),
  ]);

  const categoryData = categoryDataRes || {
    _id: category,
    name: formatCategoryName(category),
    slug: category,
  };

  let products = (productsRes || []).map(pruneProductForCard);
  if (products.length === 0) {
    const fallback = await fetchJson<Product>(`/product?limit=12&compact=true`, 3600);
    products = fallback.map(pruneProductForCard);
  }

  const brandBynorm = new Map(allBrands.map((b) => [norm(b.name), b]));
  const brandCounts = new Map<string, { display: string; slug?: string; logo?: string; count: number }>();
  for (const facet of facets?.brands || []) {
    const raw = (facet.name || "").trim();
    if (!raw) continue;
    const key = norm(raw);
    if (!key) continue;
    const known = brandBynorm.get(key);
    brandCounts.set(key, {
      display: known?.name ?? raw,
      slug: known?.slug,
      logo: known?.logo,
      count: facet.count,
    });
  }
  const topBrands = [...brandCounts.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
    .map((b) => ({
      display: String(b.display || ""),
      slug: b.slug ? String(b.slug) : undefined,
      logo: b.logo ? String(b.logo) : undefined,
      count: Number(b.count || 0),
    }));

  const others = allCategories.filter((c) => c.slug !== categoryData.slug);
  const scored = others
    .map((c) => ({ cat: c, score: nameSimilarity(categoryData.name, c.name) }))
    .sort((a, b) => b.score - a.score);
  const relatedCandidates: CategoryData[] = [];
  for (const s of scored) {
    if (s.score > 0 && relatedCandidates.length < 7) relatedCandidates.push(s.cat);
  }
  if (relatedCandidates.length < 7 && others.length > 0) {
    let hash = 0;
    for (const ch of categoryData.slug) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    for (let i = 0; i < others.length && relatedCandidates.length < 7; i++) {
      const c = others[(hash + i) % others.length];
      if (!relatedCandidates.includes(c)) relatedCandidates.push(c);
    }
  }

  const related = (subCategories && subCategories.length > 0 ? subCategories : relatedCandidates).slice(0, 7).map((r: any) => ({
    _id: String(r._id || ""),
    name: String(r.name || ""),
    slug: String(r.slug || ""),
    image: r.image ? String(r.image) : undefined,
    bannerImage: r.bannerImage ? String(r.bannerImage) : undefined,
  }));

  const gridProducts = products.slice(0, limit);

  return (
    <section className="w-full py-3 sm:py-5 px-2 sm:px-4">
      <div className="flex items-center justify-between mb-8 sm:mb-10">
        <h2 className="text-2xl sm:text-3xl font-bold text-gray-800">
          {categoryData.name}
        </h2>
        <Link
          href={`/category/${categoryData.slug}`}
          aria-label={`View all ${categoryData.name}`}
          className="text-sm font-semibold text-gray-700 hover:text-[#C24500] border border-gray-300 rounded-md px-4 py-2.5 min-h-[48px] min-w-[100px] inline-flex items-center justify-center transition-colors"
        >
          View all
        </Link>
      </div>

        {(topBrands.length > 0 || related.length > 0) && (
          <div className="flex flex-col lg:flex-row gap-4 mb-4 sm:mb-6">
            {topBrands.length > 0 && (
              <div className="w-full lg:w-[34%] shrink-0 rounded-xl border border-gray-200 bg-white p-3 sm:p-4 flex flex-col justify-between">
                <p className="text-sm font-semibold text-gray-800 mb-3 sm:mb-4">
                  Top brands in {categoryData.name}
                </p>
                <div className="grid grid-cols-5 gap-1.5 sm:gap-2 items-center justify-items-center">
                  {topBrands.map((brand) => {
                    const content = (
                      <>
                        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border border-gray-200 bg-white shadow-xs group-hover:shadow-md group-hover:border-orange-300 flex items-center justify-center overflow-hidden p-1.5 sm:p-2 transition-all">
                          {getSafeImageUrl(brand.logo, '') ? (
                            <Image
                              src={getSafeImageUrl(brand.logo)}
                              alt={getBrandAltText(brand.display, 'logo')}
                              title={getBrandImageTitle(brand.display, 'logo')}
                              width={80}
                              height={80}
                              sizes="(max-width: 640px) 64px, 80px"
                              loading="lazy"
                              fetchPriority="low"
                              quality={75}
                              className="object-contain w-full h-full group-hover:scale-110 transition-transform duration-300"
                            />
                          ) : (
                            <span className="text-xs sm:text-sm font-bold text-gray-600">
                              {brand.display.slice(0, 2).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] sm:text-xs font-medium text-gray-700 group-hover:text-[#C24500] text-center line-clamp-1 mt-1.5 transition-colors">
                          {brand.display}
                        </span>
                      </>
                    );
                    return brand.slug ? (
                      <Link
                        key={brand.display}
                        href={`/brand/${brand.slug}`}
                        aria-label={`Shop ${brand.display} in ${categoryData.name}`}
                        className="flex flex-col items-center group cursor-pointer w-full"
                        title={`${brand.display} (${brand.count} products)`}
                      >
                        {content}
                      </Link>
                    ) : (
                      <div
                        key={brand.display}
                        className="flex flex-col items-center group w-full"
                        title={`${brand.display} (${brand.count} products)`}
                      >
                        {content}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {related.length > 0 && (
              <div className="flex-1 min-w-0 flex lg:grid lg:grid-cols-7 overflow-x-auto lg:overflow-visible no-scrollbar gap-2 snap-x">
                {related.map((cat) => {
                  const img = cat.bannerImage || cat.image;
                  const safeImg = getSafeImageUrl(img, '');
                  return (
                    <Link
                      key={cat._id}
                      href={`/category/${cat.slug}`}
                      prefetch={false}
                      className="group rounded-xl border border-gray-200 bg-white p-1.5 sm:p-2 text-center hover:shadow-md transition-all flex flex-col justify-between shrink-0 w-[110px] lg:w-auto min-w-0 snap-start"
                    >
                      <div className="relative w-full h-20 sm:h-24 rounded-lg bg-white border border-gray-100 overflow-hidden mb-1.5 sm:mb-2 flex items-center justify-center">
                        {safeImg ? (
                          <Image
                            src={safeImg}
                            alt={getCategoryAltText(cat.name)}
                            title={getCategoryImageTitle(cat.name)}
                            fill
                            loading="lazy"
                            fetchPriority="low"
                            quality={75}
                            sizes="(max-width: 640px) 100px, (max-width: 1024px) 160px, 180px"
                            className="object-contain p-0.5 sm:p-1 w-full h-full group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xs text-gray-400 font-medium p-2">
                            {cat.name}
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="text-xs sm:text-sm font-semibold text-gray-800 line-clamp-1 group-hover:text-[#C24500] transition-colors">
                          {cat.name}
                        </p>
                        <p className="text-[10px] sm:text-xs font-semibold text-[#7C2D12] mt-0.5">
                          Explore Now
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <ServerProductGrid products={gridProducts} columns={12} singleRow />
    </section>
  );
}
