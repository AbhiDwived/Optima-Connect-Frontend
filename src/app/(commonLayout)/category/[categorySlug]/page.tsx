import { cache } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import Link from "next/link";
import ServerProductGrid from "../../components/ui/ServerProductGrid";
import ListingFilters from "../../components/ui/ListingFilters";
import MobileListingFilters from "../../components/ui/MobileListingFilters";
import { getListingFacets, getBrandOptions } from "@/lib/catalog/listingFilters";
import { getCategoryTree } from "@/lib/catalog/categoryTree";
import type { Product } from "../../components/ui/ProductCart";
import CategoryBanner from "../../../components/banners/CategoryBanner";
import { getActiveBannersByType } from "../../../components/banners/banner.server";
import { BannerType } from "../../../components/banners/types";
import ItemListSchema from "../../../components/seo/ItemListSchema";
import BreadcrumbSchema from "../../../components/seo/BreadcrumbSchema";
import FaqSchema from "../../../components/seo/FaqSchema";
import JsonLd from "../../../components/seo/JsonLd";
import { SITE_URL, SITE_NAME, SITE_LOGO } from "../../../components/seo/seoConstants";
import { type CategoryFaqEntry, CATEGORY_STATIC_FAQS, getDefaultCategoryFaqs } from "./categoryFaq";
import CategorySeoContent from "./CategorySeoContent";
import { getCategorySeoData } from "./categorySeoOverrides";
import { slugify } from "@/lib/utils/slug";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";
import { sanitizeHtml } from "@/lib/utils/sanitizeHtml";
import { canonicalUrl } from "@/lib/canonical";
import { REDIRECT_MAP } from "@/lib/redirects/urlRedirects";

export const revalidate = 86400;
export const dynamicParams = true;
const PER_PAGE = 70; // 7 per row x 10 rows

type TParams = { categorySlug: string };
type TSearchParams = { page?: string };

const TOP_CATEGORIES = [
  "multimeter",
  "power-tools",
  "hot-air-gun",
  "solder-wire",
  "vernier-caliper",
  "crimping-tools",
  "electrical-screwdriver-bits",
  "precision-tweezer",
  "clamp-meter",
  "thermal-imager",
  "electrical-tester",
  "bosch-spare-parts",
  "abrasives",
  "test-probes-leads",
  "temperature-meter",
  "insulation-tester",
  "soldering-iron",
  "allen-key",
  "oscilloscope",
  "pneumatic-tools",
];

export async function generateStaticParams() {
  try {
    const apiBase = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;
    if (apiBase) {
      const res = await fetch(`${apiBase}/category/with-products`, { next: { revalidate: 86400 } });
      if (res.ok) {
        const json = await res.json();
        const list = Array.isArray(json.data) ? json.data : [];
        const fetchedSlugs = list.map((c: any) => c.slug).filter(Boolean);
        const combined = Array.from(new Set([...TOP_CATEGORIES, ...fetchedSlugs])).slice(0, 50);
        return combined.map((categorySlug) => ({ categorySlug }));
      }
    }
  } catch {
    // fallback
  }
  return TOP_CATEGORIES.map((categorySlug) => ({ categorySlug }));
}

function faqFullAnswer(entry: CategoryFaqEntry): string {
  return entry.detail ? `${entry.directAnswer} ${entry.detail}` : entry.directAnswer;
}

const FALLBACK_OG_IMAGE = {
  url: "https://www.optimaconnect.in/logo1.png",
  width: 800,
  height: 800,
};

const getCategory = cache(async (slug: string) => {
  try {
    const encoded = encodeURIComponent(slug.trim());
    const apiBase = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;
    const res = await fetch(`${apiBase}/category/${encoded}`, {
      next: { revalidate: 86400, tags: [`category-meta-${slug}`] },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json.data ?? null;
  } catch (err) {
    console.error("Error fetching category:", err);
    return null;
  }
});

const getDynamicPageContent = cache(async (slug: string) => {
  try {
    const route = `/category/${slug}`;
    const apiBase = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;
    const res = await fetch(
      `${apiBase}/marketing/page-content/by-route?route=${encodeURIComponent(route)}`,
      {
        next: { revalidate: 86400, tags: [`category-page-content-${slug}`] },
      }
    );
    if (!res.ok) return null;
    const json = await res.json();
    if (json.data && (json.data.status === "Published" || json.data.status === "published")) {
      return json.data;
    }
    return null;
  } catch {
    return null;
  }
});

interface CategoryProductsResponse {
  products: Product[];
  total: number;
  totalPages: number;
}

const getProductsByCategory = cache(async (slug: string, page = 1, limit = PER_PAGE): Promise<CategoryProductsResponse> => {
  try {
    const encoded = encodeURIComponent(slug.trim());
    const params = new URLSearchParams({
      compact: "true",
      page: String(page),
      limit: String(limit),
    });
    const apiBase = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;
    const res = await fetch(`${apiBase}/product/category/${encoded}?${params}`, {
      next: { revalidate: 86400, tags: [`category-products-${slug}`] },
    });
    if (!res.ok) return { products: [], total: 0, totalPages: 1 };
    const json = await res.json();
    const rawProducts = Array.isArray(json.data) ? json.data : [];
    const products = rawProducts.map((p: any) => ({
      _id: String(p._id || ""),
      name: String(p.name || ""),
      price: Number(p.price || 0),
      discount: p.discount,
      discountPercentage: p.discountPercentage,
      discountPrice: p.discountPrice,
      baseprice: p.baseprice,
      finalprice: p.finalprice,
      finalPrice: p.finalPrice,
      brand: typeof p.brand === "string" ? p.brand : p.brand?.name || undefined,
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
    const total = Number(json.meta?.total || products.length);
    return {
      products,
      total,
      totalPages: Math.max(1, Number(json.meta?.totalPage) || Math.ceil(total / limit)),
    };
  } catch (err) {
    console.error("Error fetching category products:", err);
    return { products: [], total: 0, totalPages: 1 };
  }
});

function categoryUrl(slug: string, page: number): string {
  return page > 1 ? `/category/${slug}?page=${page}` : `/category/${slug}`;
}

const BRAND_SUFFIX = " | Optima Connect";

// Page 2+ must not reuse page 1's title/description/H1, otherwise the paginated URLs
// compete with page 1 for the same keyword. The suffix goes before the brand suffix.
function withPageSuffix(title: string, page: number): string {
  if (page <= 1) return title;
  const hasBrand = title.endsWith(BRAND_SUFFIX);
  // Drop the "– Buy Online" tail so the page number does not push the title past 60 characters
  // or leave two dashes ("… – Buy Online – Page 6").
  const base = (hasBrand ? title.slice(0, -BRAND_SUFFIX.length) : title).replace(/\s+–\s+Buy Online$/, "");
  return `${base} – Page ${page}${hasBrand ? BRAND_SUFFIX : ""}`;
}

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
}) {
  const { categorySlug } = await params;
  const redirectTarget = REDIRECT_MAP[`/category/${categorySlug}`];
  if (redirectTarget || categorySlug === "air-blowers") {
    permanentRedirect(redirectTarget || "/category/air-blower");
  }

  const resolvedSearchParams = await searchParams;
  const rawPage = String(resolvedSearchParams?.page || "1");
  const parsedPage = parseInt(rawPage.split(/[?&]/)[0], 10);
  const page = Math.max(1, isNaN(parsedPage) ? 1 : parsedPage);
  // Same URL as the page body's product fetch, so Next dedupes it; only `total` is needed here.
  const [category, dynamicContent, productsPage] = await Promise.all([
    getCategory(categorySlug),
    getDynamicPageContent(categorySlug),
    getProductsByCategory(categorySlug, page),
  ]);

  if (!category || productsPage.total === 0) {
    notFound();
  }

  if (page > productsPage.totalPages && productsPage.totalPages > 0) {
    notFound();
  }

  const metaPrices = productsPage.products
    .map((p) => p.finalPrice || p.discountPrice || p.price)
    .filter((p): p is number => typeof p === "number" && !isNaN(p) && p > 0);
  const minPrice = metaPrices.length > 0 ? Math.round(Math.min(...metaPrices)) : undefined;

  const seoData = getCategorySeoData(categorySlug, category.name, dynamicContent, productsPage.total, minPrice);
  const title = withPageSuffix(seoData.title, page);
  const description = page > 1 ? `${seoData.description} (Page ${page})` : seoData.description;
  const canonical = canonicalUrl(`/category/${category.slug}`, { page });
  const ogImage = category.bannerImage
    ? [{ url: category.bannerImage, width: 800, height: 800 }]
    : [FALLBACK_OG_IMAGE];

  const keywords = seoData.keywords;
  const isNoindex = Boolean(dynamicContent?.noindex);

  return {
    title,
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
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "website",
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

const CategoryProductsPage = async ({
  params,
  searchParams,
}: {
  params: Promise<TParams>;
  searchParams?: Promise<TSearchParams>;
}) => {
  const { categorySlug } = await params;
  const redirectTarget = REDIRECT_MAP[`/category/${categorySlug}`];
  if (redirectTarget || categorySlug === "air-blowers") {
    permanentRedirect(redirectTarget || "/category/air-blower");
  }

  const resolvedSearchParams = await searchParams;
  const rawPage = String(resolvedSearchParams?.page || "1");
  const parsedPage = parseInt(rawPage.split(/[?&]/)[0], 10);
  const requestedPage = Math.max(1, isNaN(parsedPage) ? 1 : parsedPage);

  // getProductsByCategory only needs categorySlug/requestedPage from the URL,
  // not the resolved category object, so it can run in parallel with
  // getCategory/getDynamicPageContent instead of waiting on them.
  const [category, dynamicContent, initialProductsPage, activeBanners, categoryTree, facets, brandOptions] = await Promise.all([
    getCategory(categorySlug),
    getDynamicPageContent(categorySlug),
    getProductsByCategory(categorySlug, requestedPage),
    getActiveBannersByType(),
    getCategoryTree(),
    getListingFacets({ category: categorySlug }),
    getBrandOptions(),
  ]);

  if (!category || initialProductsPage.total === 0) {
    notFound();
  }

  if (requestedPage > initialProductsPage.totalPages && initialProductsPage.totalPages > 0) {
    notFound();
  }

  const categoryBanners = activeBanners?.[BannerType.CATEGORY] || [];
  const categoryBanner = category
    ? categoryBanners.find((b) => {
        if (!b?.categoryId) return false;
        const bannerCat = String(b.categoryId).trim();
        if (!bannerCat) return false;
        return (
          (category._id && bannerCat === String(category._id).trim()) ||
          (category.slug && bannerCat === String(category.slug).trim()) ||
          (categorySlug && bannerCat === String(categorySlug).trim())
        );
      }) || null
    : null;

  if (category.slug && category.slug !== categorySlug) {
    permanentRedirect(categoryUrl(category.slug, requestedPage));
  }

  const { products: pageProducts, total, totalPages } = initialProductsPage;
  const page = requestedPage;
  const isEmpty = total === 0;
  const start = (page - 1) * PER_PAGE;

  const categoryBrands = Array.from(
    new Set(
      pageProducts
        .map((p) => p.brand?.trim())
        .filter((b): b is string => Boolean(b && b.length > 0))
    )
  ).slice(0, 10);

  const canonical = canonicalUrl(`/category/${category.slug}`, { page });
  const pagePrices = pageProducts
    .map((p) => p.finalPrice || p.discountPrice || p.price)
    .filter((p): p is number => typeof p === "number" && !isNaN(p) && p > 0);
  const pageMinPrice = pagePrices.length > 0 ? Math.round(Math.min(...pagePrices)) : undefined;

  const seoData = getCategorySeoData(categorySlug, category.name, dynamicContent, total, pageMinPrice);
  const pageH1 = page > 1 ? `${seoData.h1} – Page ${page}` : seoData.h1;
  const isFirstPage = page === 1;
  const pageDescription =
    seoData.description ||
    dynamicContent?.metaDescription?.trim() ||
    category.description?.slice(0, 160) ||
    `Shop the best ${category.name} products online at Optima Connect. Wide range, competitive quotes for your quantity.`;
  // Only hand-written FAQs (from the page-content CMS). The old generic template FAQ was identical on
  // every category and read as scaled auto-generated content, so with no real FAQs nothing is rendered
  // and no FAQPage schema is emitted.
  const faqs: CategoryFaqEntry[] =
    dynamicContent?.faqs && dynamicContent.faqs.length > 0
      ? dynamicContent.faqs.map((f: any) => ({
          question: f.question,
          directAnswer: f.answer || f.directAnswer,
          detail: f.detail || "",
        }))
      : (CATEGORY_STATIC_FAQS[categorySlug] && CATEGORY_STATIC_FAQS[categorySlug].length > 0
          ? CATEGORY_STATIC_FAQS[categorySlug]
          : getDefaultCategoryFaqs(category.name, categoryBrands));

  // Real last-modified date (latest of the category and its page content), never "now".
  const modifiedTimes = [category.updatedAt, dynamicContent?.updatedAt]
    .map((d) => (d ? new Date(d).getTime() : NaN))
    .filter((t) => Number.isFinite(t));
  const lastModified = modifiedTimes.length > 0 ? new Date(Math.max(...modifiedTimes)).toISOString().slice(0, 10) : undefined;

  const hasDynamicTop = Boolean(dynamicContent?.topContent?.trim());
  const isHtml = (str: string) => /<[a-z][\s\S]*>/i.test(str);

  const lcpImageUrl = categoryBanner?.imageUrl
    ? getOptimizedImageUrl(categoryBanner.imageUrl, "1000") || categoryBanner.imageUrl
    : pageProducts[0]?.productImages?.[0]
    ? getOptimizedImageUrl(pageProducts[0].productImages[0], "400") || pageProducts[0].productImages[0]
    : null;

  return (
    <div>
      {lcpImageUrl && (
        <link rel="preload" as="image" href={lcpImageUrl} fetchPriority="high" />
      )}
      <ItemListSchema
        items={pageProducts.map((p) => {
          const rawSlug = (p as any).urlSlug || (typeof p.slug === 'object' ? (p.slug as any)?.slug : p.slug);
          const slug = rawSlug || (p.name ? slugify(p.name) : p._id);
          return { name: p.name, url: `/product/${slug}` };
        })}
      />
      <BreadcrumbSchema
        crumbs={[
          { name: "Home", path: "/" },
          { name: "Categories", path: "/category" },
          { name: category.name, path: `/category/${category.slug}` },
        ]}
      />
      {!isEmpty && isFirstPage && faqs.length > 0 && (
        <FaqSchema faqs={faqs.map((f: CategoryFaqEntry) => ({ question: f.question, answer: faqFullAnswer(f) }))} />
      )}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: `${category.name}${isFirstPage ? "" : ` - Page ${page}`} - Price & Quote | Optima Connect`,
          description: pageDescription,
          keywords: dynamicContent?.metaKeywords?.trim() || undefined,
          url: canonical,
          isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
          about: { "@type": "Thing", name: category.name },
          publisher: {
            "@type": "Organization",
            name: SITE_NAME,
            logo: { "@type": "ImageObject", url: SITE_LOGO },
          },
          dateModified: lastModified,
          mainEntity: !isEmpty ? {
            "@type": "ItemList",
            numberOfItems: total,
            itemListElement: pageProducts.map((p, idx) => {
              const rawSlug = (p as any).urlSlug || (typeof p.slug === 'object' ? (p.slug as any)?.slug : p.slug);
              const slug = rawSlug || (p.name ? slugify(p.name) : p._id);
              return {
                "@type": "ListItem",
                position: idx + 1,
                name: p.name,
                url: `${SITE_URL}/product/${slug}`,
              };
            }),
          } : undefined,
        }}
      />
      <div className="w-full">
        {/* Visual Breadcrumbs */}
        <nav
          aria-label="Breadcrumb"
          className="px-4 py-1 text-xs text-gray-500 flex flex-wrap items-center gap-1"
        >
          <Link href="/" prefetch={false} className="py-2.5 px-1 min-h-[44px] inline-flex items-center hover:text-orange-600 transition-colors">
            Home
          </Link>
          <span className="text-gray-400 py-2.5 inline-flex items-center">/</span>
          <Link href="/category" prefetch={false} className="py-2.5 px-1 min-h-[44px] inline-flex items-center hover:text-orange-600 transition-colors">
            Categories
          </Link>
          <span className="text-gray-400 py-2.5 inline-flex items-center">/</span>
          <span className="text-gray-900 font-medium py-2.5 px-1 min-h-[44px] inline-flex items-center">{category.name}</span>
        </nav>

        {/* Category Banner (only displayed if specifically assigned to this category) */}
        {categoryBanner && (
          <CategoryBanner
            categoryId={category._id}
            categorySlug={category.slug || categorySlug}
            initialBanner={categoryBanner}
          />
        )}

        <div className="flex flex-wrap items-baseline justify-between gap-2 px-4 pt-2">
          <h1 className="text-2xl font-bold text-gray-900">{pageH1}</h1>
          {total > 0 && (
            <p className="text-sm text-gray-500">
              Showing {start + 1}–{Math.min(start + PER_PAGE, total)} of{" "}
              {total} products
            </p>
          )}
        </div>

        {!isEmpty && isFirstPage && (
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
                In summary, {category.name} on Optima Connect is a filterable listing of{" "}
                {category.name.toLowerCase()} from{" "}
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
              <ListingFilters
                tree={categoryTree}
                facets={facets}
                allBrands={brandOptions}
                value={{ category: category.slug || categorySlug }}
              />
            </aside>
          )}
          <div className="flex-1 min-w-0">
            {categoryTree.length > 0 && (
              <div className="lg:hidden mb-3">
                <MobileListingFilters tree={categoryTree} facets={facets} allBrands={brandOptions} value={{ category: category.slug || categorySlug }} />
              </div>
            )}
                {Array.isArray((category as any)?.children) && (category as any).children.length > 0 && (
                  <div className="lg:hidden mb-3 flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap sm:overflow-visible">
                    <span className="shrink-0 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Sub-categories:
                    </span>
                    {(category as any).children.map((sub: { _id: string; name: string; slug: string }) => (
                      <Link
                        key={sub._id}
                        href={`/category/${sub.slug}`}
                        prefetch={false}
                        className="shrink-0 whitespace-nowrap inline-flex items-center px-3 py-1.5 sm:px-3.5 sm:py-2.5 sm:min-h-[44px] rounded-full text-xs font-medium bg-orange-50 text-orange-800 hover:bg-orange-100 transition-colors border border-orange-200"
                      >
                        {sub.name}
                      </Link>
                    ))}
                  </div>
                )}

                {(category as any)?.parent?.slug && (
                  <div className="lg:hidden mb-3 text-sm text-gray-600">
                    Part of{" "}
                    <Link href={`/category/${(category as any).parent.slug}`} prefetch={false} className="font-semibold text-orange-700 hover:underline">
                      {(category as any).parent.name}
                    </Link>
                  </div>
                )}

                {categoryBrands.length > 0 && (
                  <div className="mb-3 flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap sm:overflow-visible">
                    <span className="shrink-0 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Top Brands:
                    </span>
                    {categoryBrands.map((brandName) => (
                      <Link
                        key={brandName}
                        href={`/brand/${slugify(brandName)}`}
                        prefetch={false}
                        className="shrink-0 whitespace-nowrap inline-flex items-center px-3 py-1.5 sm:px-3.5 sm:py-2.5 sm:min-h-[44px] rounded-full text-xs font-medium bg-gray-100 text-gray-800 hover:bg-orange-100 hover:text-orange-700 transition-colors border border-gray-200"
                      >
                        {brandName}
                      </Link>
                    ))}
                  </div>
                )}

                {total === 0 ? (
                  <p className="text-center py-10">No products found in this category.</p>
                ) : (
                  <>
                    <h2 className="sr-only">{category.name} Products</h2>
                    <ServerProductGrid products={pageProducts} columns={7} eagerCount={categoryBanner ? 2 : 4} />

                    {totalPages > 1 && (
                      <nav
                        aria-label="Pagination"
                        className="flex items-center justify-center gap-2 sm:gap-2.5 mt-10 mb-6 py-4 flex-wrap"
                      >
                        {page > 1 ? (
                          <Link
                            href={categoryUrl(category.slug, page - 1)}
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
                              href={categoryUrl(category.slug, p)}
                              prefetch={false}
                              className="min-w-[44px] min-h-[44px] px-3 py-2 rounded-lg border border-gray-300 text-xs sm:text-sm text-gray-700 hover:border-orange-500 hover:text-orange-600 transition-colors flex items-center justify-center font-medium"
                            >
                              {p}
                            </Link>
                          )
                        )}

                        {page < totalPages ? (
                          <Link
                            href={categoryUrl(category.slug, page + 1)}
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

      {!isEmpty && isFirstPage && (
        <CategorySeoContent
          categoryName={category.name}
          categorySlug={category.slug}
          products={pageProducts}
          dynamicContent={dynamicContent}
          customFaqs={faqs}
        />
      )}
    </div>
  );
};

export default CategoryProductsPage;
