import { cache } from "react";
import { Metadata } from "next";
import ProductsPageClient from "./ProductsPageClient";
import { getCategoryTree } from "@/lib/catalog/categoryTree";
import { SITE_URL } from "@/app/lib/sitemapUtils";
import BreadcrumbSchema from "@/app/components/seo/BreadcrumbSchema";
import ItemListSchema from "@/app/components/seo/ItemListSchema";
import FaqSchema from "@/app/components/seo/FaqSchema";
import JsonLd from "@/app/components/seo/JsonLd";
import { SITE_NAME, SITE_LOGO } from "@/app/components/seo/seoConstants";
import { PRODUCTS_FAQ, faqFullAnswer } from "./productsFaq";
import { slugify } from "@/lib/utils/slug";
import { clampTitle, clampDescription } from "@/lib/utils/seoClamp";

export const revalidate = 300;

const OG_IMAGE = {
  url: "https://www.optimaconnect.in/logo1.png",
  width: 800,
  height: 800,
  alt: "Optima Connect – Industrial Products Store India",
};

interface Product {
  _id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  discountPrice?: number;
  productImages: string[];
  brand: string;
  category: string;
  stockQuantity: number;
  stock: number;
  isFeatured?: boolean;
  isNewArrival?: boolean;
  status?: "active" | "inactive" | "draft";
}

interface FilterOption {
  _id?: string;
  name: string;
  slug: string;
  bannerImage?: string;
  logo?: string;
}

interface ProductsResponse {
  products: Product[];
  totalProducts: number;
  totalPages: number;
}

const API_BASE_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;
const PER_PAGE = 70; // 7 per row x 10 rows

async function fetchJson(path: string) {
  if (!API_BASE_URL) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      next: { revalidate: 3600 },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function cleanBrandList(brands: FilterOption[]): FilterOption[] {
  const seen = new Set<string>();
  const cleaned: FilterOption[] = [];
  for (const b of brands) {
    const name = (b.name || "").replace(/[‎‏​‌‍]/g, "").trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push({ ...b, name });
  }
  return cleaned.sort((a, b) => a.name.localeCompare(b.name));
}

const getProductsPageContent = cache(async () => {
  if (!API_BASE_URL) return null;
  try {
    const res = await fetch(`${API_BASE_URL}/marketing/page-content/by-route?route=/products`, {
      next: { revalidate: 30, tags: ["page-content-/products"] },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data ?? null;
  } catch {
    return null;
  }
});

const getCategoryName = cache(async (slug: string): Promise<string | null> => {
  if (!slug) return null;
  const data = await fetchJson(`/category/${slug}`);
  return data?.data?.name || null;
});

const getFilters = cache(async (): Promise<{ categories: FilterOption[]; brands: FilterOption[] }> => {
  const [categoriesJson, brandsJson] = await Promise.all([
    fetchJson("/category/with-products"),
    fetchJson("/brand?compact=true"),
  ]);
  return {
    categories: (Array.isArray(categoriesJson?.data) ? categoriesJson.data : []) as FilterOption[],
    brands: cleanBrandList(Array.isArray(brandsJson?.data) ? brandsJson.data : []),
  };
});

type ListingQuery = {
  category: string;
  brand: string;
  minPrice: string;
  maxPrice: string;
  inStock: boolean;
  featured: boolean;
  newArrival: boolean;
  q: string;
};

function readListingQuery(sp: Record<string, string | undefined> | undefined): ListingQuery {
  const num = (v?: string) => (v && Number(v) > 0 ? String(Math.round(Number(v))) : "");
  const on = (v?: string) => v === "1" || v === "true";
  return {
    category: sp?.category || "",
    brand: sp?.brand || "",
    minPrice: num(sp?.minPrice),
    maxPrice: num(sp?.maxPrice),
    inStock: on(sp?.inStock),
    featured: on(sp?.featured),
    newArrival: on(sp?.newArrival),
    q: (sp?.q || "").trim(),
  };
}

function listingParams(f: ListingQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (f.category) params.set("category", f.category);
  if (f.brand) params.set("brand", f.brand);
  if (f.minPrice) params.set("minPrice", f.minPrice);
  if (f.maxPrice) params.set("maxPrice", f.maxPrice);
  if (f.inStock) params.set("inStock", "true");
  if (f.featured) params.set("featured", "true");
  if (f.newArrival) params.set("newArrival", "true");
  if (f.q) params.set("searchTerm", f.q);
  return params;
}

const getListingFacets = cache(async (key: string) => {
  const data = await fetchJson(`/product/listing-facets?${key}`);
  const d = data?.data;
  return d && Array.isArray(d.brands) && Array.isArray(d.categories)
    ? (d as { brands: { name: string; count: number }[]; categories: { name: string; count: number }[] })
    : null;
});

const getProducts = cache(async (filtersKey: string, page: number): Promise<ProductsResponse> => {
  const params = new URLSearchParams(filtersKey);
  params.set("limit", String(PER_PAGE));
  params.set("page", String(page));
  params.set("compact", "true");
  params.set("sort", "discount-desc");
  const categorySlug = params.get("category") || "";
  const brandSlugOrName = params.get("brand") || "";
  const hasAnyFilter = [...new URLSearchParams(filtersKey).keys()].length > 0;

  const data = await fetchJson(`/product?${params.toString()}`);
  let products = Array.isArray(data?.data) ? data.data : [];

  void categorySlug;
  void brandSlugOrName;
  if (products.length === 0 && !hasAnyFilter && page === 1) {
    const [featuredData, arrivalsData] = await Promise.all([
      fetchJson("/product/featured?compact=true"),
      fetchJson("/product/new-arrivals?compact=true"),
    ]);
    const fallbackProducts = [
      ...(Array.isArray(featuredData?.data) ? featuredData.data : []),
      ...(Array.isArray(arrivalsData?.data) ? arrivalsData.data : []),
    ];
    const seen = new Set<string>();
    products = fallbackProducts
      .filter((product: Product) => {
        if (!product?._id || seen.has(product._id)) return false;
        seen.add(product._id);
        return true;
      })
      .slice(0, PER_PAGE);
  }

  return {
    products,
    totalProducts: Number(data?.meta?.total || products.length || 0),
    totalPages: Number(data?.meta?.total ? Math.ceil(Number(data.meta.total) / PER_PAGE) : 1),
  };
});

function buildCanonicalUrl(category: string, brand: string, page: number): string {
  if (category) return `${SITE_URL}/category/${category}${page > 1 ? `?page=${page}` : ""}`;
  if (brand) return `${SITE_URL}/brand/${brand}${page > 1 ? `?page=${page}` : ""}`;
  return page > 1 ? `${SITE_URL}/products?page=${page}` : `${SITE_URL}/products`;
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Promise<{ category?: string; brand?: string; page?: string; [key: string]: string | undefined }>;
}): Promise<Metadata> {
  const resolvedSearchParams = await searchParams;
  const category = resolvedSearchParams?.category || "";
  const brand = resolvedSearchParams?.brand || "";
  const page = Math.max(1, Number(resolvedSearchParams?.page) || 1);
  const categoryName = category ? await getCategoryName(category) : null;
  const canonical = buildCanonicalUrl(category, brand, page);
  const customContent = !category && !brand ? await getProductsPageContent() : null;

  const hasOtherFilters = !!(
    resolvedSearchParams &&
    Object.keys(resolvedSearchParams).some(
      (k) => !["category", "brand", "page"].includes(k) && resolvedSearchParams[k]
    )
  );
  const shouldNoindex = hasOtherFilters || !!(category && brand);

  const customTitle = customContent?.metaTitle?.trim();
  const customDescription = customContent?.metaDescription?.trim();
  const customKeywords = customContent?.metaKeywords?.trim()
    ? customContent.metaKeywords.split(",").map((k: string) => k.trim()).filter(Boolean)
    : null;

  const title = clampTitle(
    customTitle ||
    (categoryName
      ? `${categoryName} – Industrial Tools & Hardware`
      : "All Industrial Products & Tools Online at Best Prices"),
    60
  );
  const description = clampDescription(
    customDescription ||
    (categoryName
      ? `Shop authentic ${categoryName} online at wholesale & retail prices on Optima Connect. Genuine Products, GST Invoice and Best Quotes.`
      : "Explore 10,000+ industrial tools, hardware, power tools, safety gear and testing instruments at wholesale & retail rates. GST input & fast dispatch."),
    155
  );
  const ogTitle =
    customTitle ||
    (categoryName
      ? `${categoryName} – Industrial Tools & Hardware | Optima Connect`
      : "All Industrial Products & Tools Online at Best Prices | Optima Connect");

  return {
    title,
    description,
    ...(customKeywords
      ? { keywords: customKeywords }
      : categoryName
      ? {
          keywords: [
            categoryName,
            `digital ${categoryName.toLowerCase()}`,
            `${categoryName.toLowerCase()} price`,
            `buy ${categoryName.toLowerCase()} online India`,
          ],
        }
      : {}),
    alternates: { canonical },
    ...(shouldNoindex ? { robots: { index: false, follow: true } } : {}),
    openGraph: { title: ogTitle, description, url: canonical, type: "website", images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title: ogTitle, description, images: [OG_IMAGE.url] },
  };
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams?: Promise<{ category?: string; page?: string; brand?: string; [key: string]: string | undefined }>;
}) {
  const resolvedSearchParams = await searchParams;
  const filters = readListingQuery(resolvedSearchParams as Record<string, string | undefined>);
  const category = filters.category;
  const brand = filters.brand;
  const page = Math.max(1, Number(resolvedSearchParams?.page) || 1);
  const filtersKey = listingParams(filters).toString();

  const [{ categories, brands }, { products, totalProducts, totalPages }, customContent, categoryTree, facets] = await Promise.all([
    getFilters(),
    getProducts(filtersKey, page),
    !category && !brand ? getProductsPageContent() : Promise.resolve(null),
    getCategoryTree(),
    getListingFacets(filtersKey),
  ]);
  const customFaqs: { question: string; answer: string }[] = Array.isArray(customContent?.faqs)
    ? customContent.faqs.filter((f: any) => f?.question && f?.answer)
    : [];

  const categoryName =
    (category
      ? categoryTree.find((m) => m.slug === category)?.name ||
        categories.find((c: FilterOption) => c.slug === category)?.name ||
        (await getCategoryName(category))
      : null) || "";

  const canonical = buildCanonicalUrl(category, brand, page);
  const crumbs = [{ name: "Home", path: "/" }, { name: "Products", path: "/products" }];
  if (categoryName) crumbs.push({ name: categoryName, path: `/category/${category}` });

  return (
    <>
      <BreadcrumbSchema crumbs={crumbs} />
      <ItemListSchema
        items={products.map((p) => {
          const rawSlug =
            (p as any).urlSlug ||
            (typeof p.slug === "object" ? (p.slug as any)?.slug : p.slug);
          const slug = rawSlug || (p.name ? slugify(p.name) : p._id);
          return { name: p.name, url: `/product/${slug}` };
        })}
      />
      <FaqSchema
        faqs={
          customFaqs.length > 0
            ? customFaqs
            : PRODUCTS_FAQ.map((f) => ({ question: f.question, answer: faqFullAnswer(f) }))
        }
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": ["CollectionPage", "Article"],
          headline: categoryName
            ? `${categoryName} – Industrial Tools & Hardware`
            : "Shop Industrial Products – Tools, Hardware & More",
          description: categoryName
            ? `Shop ${categoryName} online at Optima Connect. Compare brands, filter by brand or price, and enquire for the best price.`
            : "Shop industrial tools, hardware, and safety gear from genuine brands. Filter by category or brand, compare prices, and enquire for the best price.",
          url: canonical,
          author: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
          publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: SITE_LOGO } },
          datePublished: "2024-01-01",
          dateModified: new Date().toISOString().slice(0, 10),
          mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
        }}
      />

      {/* Header + filter + grid all inside one consistent section wrapper inside ProductsPageClient */}
      <ProductsPageClient
        initialProducts={products}
        initialCategories={categories}
        initialBrands={brands}
        initialTotalProducts={totalProducts}
        initialTotalPages={totalPages}
        initialCategory={category}
        initialBrand={brand}
        initialPage={page}
        categoryName={categoryName}
        customContent={customContent}
        categoryTree={categoryTree}
        facets={facets}
        filterValue={{
          category: filters.category,
          brands: filters.brand ? filters.brand.split(",").map((b) => b.trim()).filter(Boolean) : [],
          minPrice: filters.minPrice,
          maxPrice: filters.maxPrice,
          inStock: filters.inStock,
          featured: filters.featured,
          newArrival: filters.newArrival,
          q: filters.q,
        }}
      />
    </>
  );
}
