import { cache } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { Metadata } from "next";
import Link from "next/link";
import ServerProductGrid from "../../components/ui/ServerProductGrid";
import ListingFilters from "../../components/ui/ListingFilters";
import MobileListingFilters from "../../components/ui/MobileListingFilters";
import { getListingFacets, getBrandOptions } from "@/lib/catalog/listingFilters";
import { getCategoryTree } from "@/lib/catalog/categoryTree";
import type { Product } from "../../components/ui/ProductCart";
import BreadcrumbSchema from "../../../components/seo/BreadcrumbSchema";
import ItemListSchema from "../../../components/seo/ItemListSchema";
import FaqSchema from "../../../components/seo/FaqSchema";
import JsonLd from "../../../components/seo/JsonLd";
import { SITE_URL, SITE_NAME, SITE_LOGO } from "../../../components/seo/seoConstants";
import { slugify } from "@/lib/utils/slug";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";
import { getBrandAltText } from "@/lib/utils/seoImageHelper";
import BrandBanner from "@/app/components/banners/BrandBanner";
import { BannerType } from "@/app/components/banners/types";
import { getActiveBannersByType } from "../../../components/banners/banner.server";
import BrandSeoContent, { type IDynamicBrandPageContent } from "./BrandSeoContent";
import { getDefaultBrandFaqs } from "./brandFaq";
import { getBrandSeoData } from "./brandSeoOverrides";
import { sanitizeHtml } from "@/lib/utils/sanitizeHtml";
import { clampTitle } from "@/lib/utils/seoClamp";

export const revalidate = 86400;
export const dynamicParams = true;
const PER_PAGE = 70; // 7 per row x 10 rows

type TParams = { slug: string };
type TSearchParams = { page?: string };

interface BrandDoc {
  _id?: string;
  name: string;
  slug: string;
  logo?: string;
  description?: string;
  status?: string;
  updatedAt?: string;
}

interface BrandProductsResponse {
  products: Product[];
  total: number;
  totalPages: number;
  brand: BrandDoc;
}

const API_BASE_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;

export async function generateStaticParams() {
  const topBrands = [
    "polymak",
    "bosch",
    "dewalt",
    "fluke",
    "hioki",
    "kyoritsu",
    "soldron",
    "mastech",
    "stanley",
    "taparia",
    "black-decker",
    "makita",
    "ingersoll-rand",
    "meco",
    "force",
  ];
  try {
    if (API_BASE_URL) {
      const res = await fetch(`${API_BASE_URL}/brand/with-products`, { next: { revalidate: 86400 } });
      if (res.ok) {
        const json = await res.json();
        const list = Array.isArray(json.data) ? json.data : [];
        const fetchedSlugs = list.map((b: any) => b.slug).filter(Boolean);
        const combined = Array.from(new Set([...topBrands, ...fetchedSlugs])).slice(0, 50);
        return combined.map((slug) => ({ slug }));
      }
    }
  } catch {
    // fallback
  }
  return topBrands.map((slug) => ({ slug }));
}

function buildBrandUrl(slug: string, page: number): string {
  return page > 1 ? `/brand/${slug}?page=${page}` : `/brand/${slug}`;
}

const getBrandData = cache(async (slug: string, page = 1, limit = PER_PAGE): Promise<BrandProductsResponse | null> => {
  if (!API_BASE_URL) return null;

  try {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      compact: "true",
    });

    const res = await fetch(`${API_BASE_URL}/product/brand/${encodeURIComponent(slug)}?${params.toString()}`, {
      next: { revalidate: 86400, tags: [`brand-${slug}`] },
    });

    let brandDoc: any = null;
    let productsArray: any[] = [];
    let total = 0;
    let totalPages = 1;
    let isServerPaginated = false;

    if (res.ok) {
      const json = await res.json();
      const data = json?.data;
      if (data && typeof data === "object" && !Array.isArray(data) && "products" in data) {
        productsArray = Array.isArray(data.products) ? data.products : [];
        total = Number(data.total || productsArray.length);
        totalPages = Math.max(1, Number(data.totalPages || 1));
        brandDoc = data.brand && data.brand._id ? data.brand : null;
        isServerPaginated = true;
      } else if (Array.isArray(data)) {
        productsArray = data;
        total = productsArray.length;
        totalPages = Math.max(1, Math.ceil(total / limit));
      }
    }

    // If no brand object from products endpoint, check the brands collection
    if (!brandDoc) {
      const brandRes = await fetch(`${API_BASE_URL}/brand/${encodeURIComponent(slug)}`, {
        next: { revalidate: 86400, tags: [`brand-doc-${slug}`] },
      });
      if (brandRes.ok) {
        const brandJson = await brandRes.json();
        brandDoc = brandJson?.data && brandJson.data._id ? brandJson.data : null;
      }
    }

    // If there are zero products, this brand page must return 404
    if (total === 0) {
      return null;
    }

    const resolvedBrand = brandDoc || { name: slug.toUpperCase(), slug };
    const paginatedProducts = (
      isServerPaginated ? productsArray : productsArray.slice((page - 1) * limit, page * limit)
    ).map((p: any) => ({
      _id: String(p._id || ""),
      name: String(p.name || ""),
      price: Number(p.price || 0),
      discount: p.discount,
      discountPercentage: p.discountPercentage,
      discountPrice: p.discountPrice,
      baseprice: p.baseprice,
      finalprice: p.finalprice,
      finalPrice: p.finalPrice,
      brand: typeof p.brand === "string" ? p.brand : p.brand?.name || resolvedBrand.name,
      category: typeof p.category === "string" ? p.category : p.category?.name || "Industrial Tools",
      productImages: Array.isArray(p.productImages) ? p.productImages.slice(0, 2) : [],
      urlSlug: p.urlSlug ? String(p.urlSlug) : undefined,
      slug: p.slug,
      description: "",
      stockQuantity: Number(p.stockQuantity ?? p.stock ?? 10),
      stock: Number(p.stockQuantity ?? p.stock ?? 10),
      rating: p.rating,
      averageRating: p.averageRating,
      totalReviews: p.totalReviews,
      variants: Array.isArray(p.variants)
        ? p.variants.slice(0, 1).map((v: any) => ({
            _id: v._id,
            images: Array.isArray(v.images) ? v.images.slice(0, 1) : [],
            baseprice: v.baseprice,
            discount: v.discount,
            finalprice: v.finalprice,
            price: v.price,
            stock: v.stock,
          }))
        : [],
    }));

    return {
      products: paginatedProducts,
      total,
      totalPages,
      brand: resolvedBrand,
    };
  } catch (error) {
    console.error(`Error fetching brand ${slug}:`, error);
    return null;
  }
});

const getDynamicPageContent = cache(async (slug: string): Promise<IDynamicBrandPageContent | null> => {
  try {
    const apiBase = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;
    if (!apiBase) return null;
    const route = `/brand/${slug}`;
    const res = await fetch(
      `${apiBase}/marketing/page-content/by-route?route=${encodeURIComponent(route)}`,
      {
        next: { revalidate: 86400, tags: [`brand-content-${slug}`] },
      }
    );
    if (!res.ok) return null;
    const json = await res.json();
    if (json?.data && (json.data.status === "Published" || json.data.status === "published")) {
      return json.data;
    }
    return null;
  } catch {
    return null;
  }
});

function pageNumbers(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | "…")[] = [1];
  if (current > 3) pages.push("…");
  for (let p = Math.max(2, current - 1); p <= Math.min(total - 1, current + 1); p++) {
    pages.push(p);
  }
  if (current < total - 2) pages.push("…");
  pages.push(total);
  return pages;
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<TParams>;
  searchParams?: Promise<TSearchParams>;
}): Promise<Metadata> {
  const { slug } = await params;
  const resolvedSearchParams = await searchParams;
  const rawPage = String(resolvedSearchParams?.page || "1");
  const parsedPage = parseInt(rawPage.split(/[?&]/)[0], 10);
  const page = Math.max(1, isNaN(parsedPage) ? 1 : parsedPage);

  const [brandData, dynamicContent] = await Promise.all([
    getBrandData(slug, page, PER_PAGE),
    getDynamicPageContent(slug),
  ]);
  if (!brandData || !brandData.brand || brandData.total === 0) {
    notFound();
  }
  if (page > brandData.totalPages && brandData.totalPages > 0) {
    notFound();
  }

  const brand = brandData.brand;
  const canonicalPath = buildBrandUrl(slug, page);
  const canonicalUrl = `${SITE_URL}${canonicalPath}`;

  const seoData = getBrandSeoData(slug, brand.name, dynamicContent);
  const BRAND_SUFFIX = " | Optima Connect";
  let title = seoData.title;
  if (page > 1) {
    if (title.endsWith(BRAND_SUFFIX)) {
      // Strip "– GST", "(GST)", or trailing promotional phrases before appending "– Page N"
      let base = title
        .slice(0, -BRAND_SUFFIX.length)
        .replace(/\s+[–-]\s+GST.*$/i, "")
        .replace(/\s*\(GST.*\)$/i, "")
        .trim();
      const pageSuffix = ` – Page ${page}`;
      const maxBaseLen = 60 - pageSuffix.length - BRAND_SUFFIX.length;
      const cleanBase = base.length > maxBaseLen ? base.slice(0, maxBaseLen).trim() : base;
      title = `${cleanBase}${pageSuffix}${BRAND_SUFFIX}`;
    } else {
      let base = title
        .replace(/\s+[–-]\s+GST.*$/i, "")
        .replace(/\s*\(GST.*\)$/i, "")
        .trim();
      title = `${base} – Page ${page}`;
      if (title.length > 60) {
        title = title.slice(0, 60);
      }
    }
  } else if (title.length > 60 && title.endsWith(BRAND_SUFFIX)) {
    const base = title.slice(0, -BRAND_SUFFIX.length);
    const maxBaseLen = 60 - BRAND_SUFFIX.length;
    const cleanBase = base.slice(0, maxBaseLen).trim();
    title = `${cleanBase}${BRAND_SUFFIX}`;
  }
  // Cap the meta description to the ~160 chars Google renders (title is already capped above).
  const clampDescription = (text: string, max = 158) => {
    const clean = (text || "").replace(/\s+/g, " ").trim();
    if (clean.length <= max) return clean;
    const cut = clean.slice(0, max);
    const lastSpace = cut.lastIndexOf(" ");
    return (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd() + "…";
  };
  const description = page > 1 ? clampDescription(`${seoData.description} (Page ${page})`) : clampDescription(seoData.description);
  const ogLogo = brand.logo ? (getOptimizedImageUrl(brand.logo, '1000') || brand.logo) : null;
  const ogImage = ogLogo
    ? [{ url: ogLogo, width: 800, height: 600, alt: getBrandAltText(brand.name, 'logo') }]
    : [{ url: "https://www.optimaconnect.in/logo1.png", width: 800, height: 800, alt: "Optima Connect Brand Directory" }];
  const keywords = seoData.keywords;
  const isNoindex = Boolean(dynamicContent?.noindex);

  return {
    title: clampTitle(title, 60),
    description,
    keywords,
    robots: isNoindex
      ? {
          index: false,
          follow: true,
          googleBot: {
            index: false,
            follow: true,
          },
        }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
          },
        },
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      images: ogImage,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage[0].url],
    },
  };
}

export default async function BrandProductsPage({
  params,
  searchParams,
}: {
  params: Promise<TParams>;
  searchParams?: Promise<TSearchParams>;
}) {
  const { slug } = await params;
  const resolvedSearchParams = await searchParams;
  const rawPage = String(resolvedSearchParams?.page || "1");
  const parsedPage = parseInt(rawPage.split(/[?&]/)[0], 10);
  const requestedPage = Math.max(1, isNaN(parsedPage) ? 1 : parsedPage);

  const [brandData, dynamicContent, activeBanners, categoryTree, facets, brandOptions] = await Promise.all([
    getBrandData(slug, requestedPage, PER_PAGE),
    getDynamicPageContent(slug),
    getActiveBannersByType(),
    getCategoryTree(),
    getListingFacets({ brand: slug }),
    getBrandOptions(),
  ]);
  if (!brandData || !brandData.brand || brandData.total === 0) {
    notFound();
  }

  const { products, total, totalPages, brand } = brandData;

  if (requestedPage > totalPages && totalPages > 0) {
    notFound();
  }

  const brandBanners = activeBanners?.[BannerType.BRAND] || [];
  const brandBanner = brand
    ? brandBanners.find((b) => {
        if (!b) return false;
        const bannerBrand = String(b.brandId || b.categoryId || "").trim();
        const bannerSlug = String(b.brandSlug || "").trim();
        if (!bannerBrand && !bannerSlug) return false;
        return (
          (brand._id && bannerBrand === String(brand._id).trim()) ||
          (brand.slug && (bannerSlug === String(brand.slug).trim() || bannerBrand === String(brand.slug).trim())) ||
          (slug && (bannerSlug === String(slug).trim() || bannerBrand === String(slug).trim()))
        );
      }) || null
    : null;

  if (brand.slug && brand.slug !== slug) {
    permanentRedirect(buildBrandUrl(brand.slug, requestedPage));
  }

  const page = Math.min(requestedPage, totalPages);
  const start = (page - 1) * PER_PAGE;
  const canonicalUrl = `${SITE_URL}${buildBrandUrl(slug, page)}`;
  const seoData = getBrandSeoData(slug, brand.name, dynamicContent);
  const brandH1 = seoData.h1;
  const pageDescription =
    seoData.description ||
    dynamicContent?.metaDescription?.trim() ||
    brand.description?.slice(0, 160) ||
    `Shop genuine ${brand.name} industrial tools and equipment from genuine brands, delivered across India on Optima Connect.`;

  const brandCategories = Array.from(
    new Set(
      products
        .map((p) => {
          if (typeof p.category === "string") return p.category.trim();
          if (p.category && typeof p.category === "object") return (p.category as any).name?.trim();
          return "";
        })
        .filter((c): c is string => Boolean(c && c.length > 0))
    )
  ).slice(0, 10);

  const hasDynamicTop = Boolean(dynamicContent?.topContent?.trim());
  const isHtml = (str: string) => /<[a-z][\s\S]*>/i.test(str);

  return (
    <div>
      <ItemListSchema
        items={products.map((p) => {
          const rawSlug = p.urlSlug || (typeof p.slug === "object" ? (p.slug as any).slug : p.slug);
          const productSlug = rawSlug || (p.name ? slugify(p.name) : p._id);
          return {
            name: p.name,
            url: `/product/${productSlug}`,
          };
        })}
      />
      <BreadcrumbSchema
        crumbs={[
          { name: "Home", path: "/" },
          { name: "Brands", path: "/brand" },
          { name: brand.name, path: `/brand/${brand.slug || slug}` },
        ]}
      />
      {(() => {
        const effectiveFaqs =
          dynamicContent?.faqs && dynamicContent.faqs.length > 0
            ? dynamicContent.faqs
            : getDefaultBrandFaqs(brand.name);
        return effectiveFaqs.length > 0 ? (
          <FaqSchema
            faqs={effectiveFaqs.map((f) => ({
              question: f.question,
              answer: f.detail ? `${f.answer} ${f.detail}` : f.answer,
            }))}
          />
        ) : null;
      })()}

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: `${brand.name} - Price & Quote | Optima Connect`,
          description: pageDescription,
          url: canonicalUrl,
          isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
          about: {
            "@type": "Brand",
            name: brand.name,
            logo: brand.logo || undefined,
            description: brand.description || undefined,
          },
          publisher: {
            "@type": "Organization",
            name: SITE_NAME,
            logo: { "@type": "ImageObject", url: SITE_LOGO },
          },
          dateModified: brand.updatedAt || new Date().toISOString().slice(0, 10),
          mainEntity: total > 0 ? {
            "@type": "ItemList",
            numberOfItems: total,
            itemListElement: products.map((p, idx) => {
              const rawSlug = p.urlSlug || (typeof p.slug === "object" ? (p.slug as any).slug : p.slug);
              const productSlug = rawSlug || (p.name ? slugify(p.name) : p._id);
              return {
                "@type": "ListItem",
                position: idx + 1,
                name: p.name,
                url: `${SITE_URL}/product/${productSlug}`,
              };
            }),
          } : undefined,
        }}
      />

      <div className="w-full">
        {/* Visual Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="px-4 py-1 text-xs text-gray-500 flex flex-wrap items-center gap-1"
        >
          <Link href="/" prefetch={false} className="py-2.5 px-1 min-h-[44px] inline-flex items-center hover:text-orange-600 transition-colors">
            Home
          </Link>
          <span className="text-gray-400 py-2.5 inline-flex items-center">/</span>
          <Link href="/brand" prefetch={false} className="py-2.5 px-1 min-h-[44px] inline-flex items-center hover:text-orange-600 transition-colors">
            Brands
          </Link>
          <span className="text-gray-400 py-2.5 inline-flex items-center">/</span>
          <span className="text-gray-900 font-medium py-2.5 px-1 min-h-[44px] inline-flex items-center">{brand.name}</span>
        </nav>

        {/* Brand Banner (only displayed if specifically assigned to this brand) */}
        {brandBanner && (
          <BrandBanner
            brandId={brand._id}
            brandSlug={brand.slug || slug}
            initialBanner={brandBanner}
          />
        )}

        {/* Title row */}
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-4 pt-2">
          <h1 className="text-2xl font-bold text-gray-900">{brandH1}</h1>
          {total > 0 && (
            <p className="text-sm text-gray-500">
              Showing {start + 1}–{Math.min(start + PER_PAGE, total)} of{" "}
              {total} products
            </p>
          )}
        </div>

        {total > 0 && (
          hasDynamicTop ? (
            isHtml(dynamicContent!.topContent!) ? (
              <div
                id="category-lcp-summary"
                className="px-4 mt-1 mb-3 text-sm text-gray-600 w-full leading-relaxed dynamic-rich-text"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(dynamicContent!.topContent!) }}
              />
            ) : (
              <p
                id="category-lcp-summary"
                className="px-4 mt-1 mb-3 text-sm text-gray-600 w-full leading-relaxed whitespace-pre-line dynamic-rich-text"
              >
                {dynamicContent!.topContent}
              </p>
            )
          ) : (
            <p id="category-lcp-summary" className="px-4 mt-1 mb-3 text-sm text-gray-600 w-full leading-relaxed category-seo-description">
              <strong className="text-gray-900 font-semibold">
                In summary, {brand.name} on Optima Connect is a filterable listing of genuine {brand.name}{" "}
                tools and equipment from{" "}
                <Link href="/brand" prefetch={false} className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline">
                  genuine brands
                </Link>{" "}
                across India, so buyers can compare brands and prices before ordering.
              </strong>{" "}
              Every listing includes real-time stock and{" "}
              <Link href="/request-quote" prefetch={false} className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline">
                bulk pricing
              </Link>{" "}
              on request.
            </p>
          )
        )}

        <div className="flex flex-col lg:flex-row gap-4 px-4">
          {categoryTree.length > 0 && (
            <aside className="no-scrollbar hidden lg:flex lg:flex-col lg:w-[220px] xl:w-[240px] lg:shrink-0 self-start bg-white p-3 rounded-2xl border border-gray-100 shadow-sm sticky top-24 max-h-[calc(100vh-6rem)] overflow-y-auto">
              <ListingFilters tree={categoryTree} facets={facets} allBrands={brandOptions} value={{ brands: [brand.slug || slug] }} />
            </aside>
          )}
          <div className="flex-1 min-w-0">
            {categoryTree.length > 0 && (
              <div className="lg:hidden mb-3">
                <MobileListingFilters tree={categoryTree} facets={facets} allBrands={brandOptions} value={{ brands: [brand.slug || slug] }} />
              </div>
            )}
                {brandCategories.length > 0 && (
                  <div className="lg:hidden mb-3 flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap sm:overflow-visible">
                    <span className="shrink-0 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Top Categories:
                    </span>
                    {brandCategories.map((catName) => (
                      <Link
                        key={catName}
                        href={`/category/${slugify(catName)}`}
                        prefetch={false}
                        className="shrink-0 whitespace-nowrap inline-flex items-center px-3 py-1.5 sm:px-3.5 sm:py-2.5 sm:min-h-[44px] rounded-full text-xs font-medium bg-gray-100 text-gray-800 hover:bg-orange-100 hover:text-orange-700 transition-colors border border-gray-200"
                      >
                        {catName}
                      </Link>
                    ))}
                  </div>
                )}

                {total === 0 ? (
                  <p className="text-center py-10">No products found for this brand.</p>
                ) : (
                  <>
                    <h2 className="sr-only">{brand.name} Products</h2>
                    <ServerProductGrid products={products} columns={7} eagerCount={brandBanner ? 0 : 1} />

                    {totalPages > 1 && (
                      <nav
                        aria-label="Pagination"
                        className="flex items-center justify-center gap-2 sm:gap-2.5 mt-10 mb-6 py-4 flex-wrap"
                      >
                        {page > 1 ? (
                          <Link
                            href={buildBrandUrl(slug, page - 1)}
                            prefetch={false}
                            className="min-h-[44px] min-w-[44px] px-3.5 py-2 rounded-lg border border-gray-300 text-xs sm:text-sm text-gray-700 hover:border-orange-500 hover:text-orange-600 transition-colors flex items-center justify-center font-medium"
                          >
                            Previous
                          </Link>
                        ) : (
                          <button
                            type="button"
                            disabled
                            aria-label="Previous page"
                            className="min-h-[44px] min-w-[44px] px-3.5 py-2 rounded-lg border border-gray-200 text-xs sm:text-sm text-gray-400 bg-gray-50 cursor-not-allowed opacity-60 flex items-center justify-center font-medium"
                          >
                            Previous
                          </button>
                        )}

                        {pageNumbers(page, totalPages).map((p, i) =>
                          p === "…" ? (
                            <span key={`e${i}`} className="min-w-[44px] min-h-[44px] px-2 text-gray-400 text-xs sm:text-sm flex items-center justify-center font-bold">
                              …
                            </span>
                          ) : p === page ? (
                            <span
                              key={p}
                              aria-current="page"
                              className="min-w-[44px] min-h-[44px] px-3 py-2 rounded-lg bg-orange-600 text-white text-xs sm:text-sm font-semibold flex items-center justify-center shadow-xs"
                            >
                              {p}
                            </span>
                          ) : (
                            <Link
                              key={p}
                              href={buildBrandUrl(slug, p)}
                              prefetch={false}
                              className="min-w-[44px] min-h-[44px] px-3 py-2 rounded-lg border border-gray-300 text-xs sm:text-sm text-gray-700 hover:border-orange-500 hover:text-orange-600 transition-colors flex items-center justify-center font-medium"
                            >
                              {p}
                            </Link>
                          )
                        )}

                        {page < totalPages ? (
                          <Link
                            href={buildBrandUrl(slug, page + 1)}
                            prefetch={false}
                            className="min-h-[44px] min-w-[44px] px-3.5 py-2 rounded-lg border border-gray-300 text-xs sm:text-sm text-gray-700 hover:border-orange-500 hover:text-orange-600 transition-colors flex items-center justify-center font-medium"
                          >
                            Next
                          </Link>
                        ) : (
                          <button
                            type="button"
                            disabled
                            aria-label="Next page"
                            className="min-h-[44px] min-w-[44px] px-3.5 py-2 rounded-lg border border-gray-200 text-xs sm:text-sm text-gray-400 bg-gray-50 cursor-not-allowed opacity-60 flex items-center justify-center font-medium"
                          >
                            Next
                          </button>
                        )}
                      </nav>
                    )}
                  </>
                )}
          </div>
        </div>
      </div>

      {total > 0 && (
        <BrandSeoContent
          brandName={brand.name}
          brandSlug={brand.slug || slug}
          brandDescription={brand.description}
          products={products}
          dynamicContent={dynamicContent}
        />
      )}
    </div>
  );
}
