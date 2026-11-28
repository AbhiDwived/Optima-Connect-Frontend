"use client";

import ListingFilters, { listingHref, type ListingFacets, type ListingFilterValue } from "../components/ui/ListingFilters";
import type { CategoryTreeNode } from "@/lib/catalog/categoryTree";
import { useState, useEffect, useRef, startTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import axios from "axios";
import ProductCart from "@/app/(commonLayout)/components/ui/ProductCart";
import ProductCardSkeleton from "@/app/(commonLayout)/components/skeleton/ProductCardSkeleton";
import { Filter, X } from "lucide-react";
import Link from "next/link";
import { BannerManager, BannerType } from "../../components/banners";
import ProductsSeoContent, { ProductsCustomContent } from "./ProductsSeoContent";
import { formatDate } from "@/lib/utils/date";
import { getCategoryAltText, getCategoryImageTitle, getBrandAltText, getBrandImageTitle } from "@/lib/utils/seoImageHelper";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";
import { sanitizeHtml } from "@/lib/utils/sanitizeHtml";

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
  status?: 'active' | 'inactive' | 'draft';
}

interface FilterOption {
  _id?: string;
  name: string;
  slug: string;
  bannerImage?: string;
  logo?: string;
}

interface ProductsPageClientProps {
  initialProducts?: Product[];
  initialCategories?: FilterOption[];
  initialBrands?: FilterOption[];
  initialTotalProducts?: number;
  initialTotalPages?: number;
  initialCategory?: string;
  initialBrand?: string;
  initialPage?: number;
  /** Two-level category tree for the sidebar filter */
  categoryTree?: CategoryTreeNode[];
  /** Brand / sub-category counts for the current filters */
  facets?: ListingFacets | null;
  /** Filters from the URL (category, brand, price, stock, featured, new) */
  filterValue?: ListingFilterValue;
  /** Server-resolved category name passed from page.tsx */
  categoryName?: string;
  /** CMS page content for /products (only passed on the unfiltered listing) */
  customContent?: ProductsCustomContent | null;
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

export default function ProductsPageClient({
  initialProducts = [],
  initialCategories = [],
  initialBrands = [],
  initialTotalProducts = 0,
  initialTotalPages = 1,
  initialCategory = "",
  initialBrand = "",
  initialPage = 1,
  categoryName = "",
  customContent = null,
  categoryTree = [],
  facets = null,
  filterValue = {},
}: ProductsPageClientProps) {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [loading, setLoading] = useState(false);

  const [dynamicCategories, setDynamicCategories] = useState<any[]>(initialCategories);
  const [dynamicBrands, setDynamicBrands] = useState<any[]>(initialBrands);
  const [filtersReady, setFiltersReady] = useState(true);



  const [selectedBrands, setSelectedBrands] = useState<string[]>(
    initialBrand ? initialBrand.split(',').map((b) => b.trim()).filter(Boolean) : []
  );
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 999999]);
  const [priceInput, setPriceInput] = useState<[string, string]>(["0", ""]);
  const [showFeatured, setShowFeatured] = useState(false);
  const [showNewArrival, setShowNewArrival] = useState(false);
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [sortBy, setSortBy] = useState("discount-desc");
  const [searchText, setSearchText] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [showAllBrands, setShowAllBrands] = useState(false);

  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [hasOpenedMobileFilter, setHasOpenedMobileFilter] = useState(false);
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [totalProducts, setTotalProducts] = useState(initialTotalProducts);
  const perPage = 70;

  const lastFetchedFilters = useRef({
    category: initialCategory,
    brands: (initialBrand ? initialBrand.split(',').map((b) => b.trim()).filter(Boolean) : []) as string[],
    priceRange: [0, 999999] as [number, number],
    showFeatured: false,
    showNewArrival: false,
    onlyInStock: false,
    sortBy: "discount-desc",
    searchTerm: "",
    page: initialPage
  });

  useEffect(() => {
    const t = setTimeout(() => {
      startTransition(() => {
        setSearchTerm(searchText.trim());
      });
    }, 250);
    return () => clearTimeout(t);
  }, [searchText]);

  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [initialCategory]);

  useEffect(() => {
    const brandsArr = initialBrand ? initialBrand.split(',').map((b) => b.trim()).filter(Boolean) : [];
    setProducts(initialProducts);
    setTotalProducts(initialTotalProducts);
    setTotalPages(initialTotalPages);
    setCurrentPage(initialPage);
    setSelectedCategory(initialCategory);
    setSelectedBrands(brandsArr);

    lastFetchedFilters.current = {
      category: initialCategory,
      brands: brandsArr,
      priceRange: [...priceRange] as [number, number],
      showFeatured,
      showNewArrival,
      onlyInStock,
      sortBy: "discount-desc",
      searchTerm: "",
      page: initialPage
    };
  }, [initialProducts, initialTotalProducts, initialTotalPages, initialCategory, initialBrand, initialPage]);

  useEffect(() => {
    if (initialCategories.length > 0 || initialBrands.length > 0) {
      setFiltersReady(true);
      return;
    }

    const init = async () => {
      try {
        const [catRes, brandRes] = await Promise.all([
          fetch(`${process.env.NEXT_PUBLIC_API_URL}/category/with-products`),
          fetch(`${process.env.NEXT_PUBLIC_API_URL}/brand?compact=true`),
        ]);
        const [catData, brandData] = await Promise.all([catRes.json(), brandRes.json()]);
        setDynamicCategories(Array.isArray(catData.data) ? catData.data : []);
        const seen = new Set<string>();
        const cleaned = (Array.isArray(brandData.data) ? brandData.data : [])
          .map((b: any) => ({ ...b, name: (b.name || "").replace(/[‎‏​‌‍]/g, "").trim() }))
          .filter((b: any) => {
            if (!b.name) return false;
            const key = b.name.toLowerCase();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          })
          .sort((a: any, b: any) => a.name.localeCompare(b.name));
        setDynamicBrands(cleaned);
      } catch {
        setDynamicCategories([]);
        setDynamicBrands([]);
      } finally {
        setFiltersReady(true);
      }
    };
    init();
  }, []);

  const handleBrandToggle = (slug: string) => {
    setSelectedBrands((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const hasAdvancedFilters =
    selectedBrands.length > 0 ||
    priceRange[0] > 0 ||
    priceRange[1] < 999999 ||
    showFeatured ||
    showNewArrival ||
    onlyInStock ||
    searchTerm !== "" ||
    sortBy !== "discount-desc";

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    window.scrollTo({ top: 0, behavior: "smooth" });
    router.push(listingHref(filterValue, newPage));
  };


  const resetMobile = () => setIsMobileFilterOpen(false);

  const resetFilters = () => {
    setSelectedBrands([]);
    setPriceRange([0, 999999]);
    setPriceInput(["0", ""]);
    setShowFeatured(false);
    setShowNewArrival(false);
    setOnlyInStock(false);
    setSelectedCategory("");
    setSortBy("discount-desc");
    setSearchText("");
    setSearchTerm("");
    setCurrentPage(1);
    router.push("/products");
  };


  const renderFilters = (hideHeading = false) => (
    <ListingFilters
      tree={categoryTree}
      facets={facets}
      allBrands={dynamicBrands}
      value={filterValue}
      hideHeading={hideHeading}
      onNavigate={() => setIsMobileFilterOpen(false)}
    />
  );

  const selectedCategoryName =
    categoryTree.find((m) => m.slug === selectedCategory)?.name ||
    categoryTree.flatMap((m) => m.children).find((c) => c.slug === selectedCategory)?.name ||
    dynamicCategories.find((c: any) => c.slug === selectedCategory)?.name ||
    "";

  // Active filter chips, built from the URL filters; removing one keeps all the others.
  const fv = filterValue;
  const goTo = (next: Partial<ListingFilterValue>) => router.push(listingHref({ ...fv, ...next }));
  const chips: { label: string; onRemove: () => void }[] = [];
  if (selectedCategoryName) chips.push({ label: selectedCategoryName, onRemove: () => goTo({ category: "" }) });
  for (const b of fv.brands || []) {
    const name =
      dynamicBrands.find((x: any) => x.slug === b || (x.name || "").toLowerCase() === b.toLowerCase())?.name || b;
    chips.push({ label: name, onRemove: () => goTo({ brands: (fv.brands || []).filter((x) => x !== b) }) });
  }
  if (fv.minPrice || fv.maxPrice)
    chips.push({
      label: `₹${Number(fv.minPrice || 0).toLocaleString("en-IN")} – ${fv.maxPrice ? `₹${Number(fv.maxPrice).toLocaleString("en-IN")}` : "any"}`,
      onRemove: () => goTo({ minPrice: "", maxPrice: "" }),
    });
  if (fv.inStock) chips.push({ label: "In Stock", onRemove: () => goTo({ inStock: false }) });
  if (fv.featured) chips.push({ label: "Featured", onRemove: () => goTo({ featured: false }) });
  if (fv.newArrival) chips.push({ label: "New Arrivals", onRemove: () => goTo({ newArrival: false }) });
  if (fv.q) chips.push({ label: `"${fv.q}"`, onRemove: () => goTo({ q: "" }) });

  const heroTitle =
    categoryName ||
    customContent?.h1?.trim() ||
    "All Industrial Products — Tools, Hardware & Safety Equipment";
  const topContentHtml = !categoryName ? customContent?.topContent?.trim() || "" : "";

  return (
    <section className="w-full py-2 sm:py-3 px-2 sm:px-4">

      {/* Breadcrumb — matches /category page exactly */}
      <nav
        aria-label="Breadcrumb"
        className="text-xs sm:text-sm text-gray-500 mb-1.5 sm:mb-2 flex items-center gap-1.5"
      >
        <Link href="/" prefetch={false} className="hover:text-orange-600 transition-colors">Home</Link>
        <span className="text-gray-400 select-none" aria-hidden="true">/</span>
        <Link href="/products" prefetch={false} className="hover:text-orange-600 transition-colors">Products</Link>
        {categoryName && (
          <>
            <span className="text-gray-400 select-none" aria-hidden="true">/</span>
            <span className="text-gray-900 font-medium">{categoryName}</span>
          </>
        )}
      </nav>

      {/* Main content wrapper — same as /category */}
      <div className="w-full space-y-2.5 sm:space-y-3">

        {/* H1 + description */}
        <div className="text-left space-y-1 sm:space-y-1.5">
          <h1 id="plp-title-heading" className="text-lg sm:text-2xl font-bold text-gray-900">
            {heroTitle}
          </h1>
          {topContentHtml ? (
            <div
              id="plp-lcp-summary"
              className="text-sm sm:text-base text-gray-700 w-full leading-relaxed prose max-w-none dynamic-rich-text category-page-content"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(topContentHtml) }}
            />
          ) : (
          <p
            id="plp-lcp-summary"
            className="text-xs sm:text-base text-gray-600 w-full leading-relaxed category-page-content"
          >
            {categoryName ? (
              <>
                <strong className="text-gray-900 font-semibold">
                  In summary,{" "}
                  <Link
                    href={`/category/${initialCategory}`}
                    prefetch={false}
                    className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline"
                  >
                    {categoryName}
                  </Link>{" "}
                  on Optima Connect is a filterable listing of {categoryName.toLowerCase()} from{" "}
                  <Link
                    href="/brand"
                    prefetch={false}
                    className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline"
                  >
                    genuine brands
                  </Link>
                  , so buyers can compare brands and prices before ordering.
                </strong>{" "}
                Filter by brand or price, check real-time stock, and request{" "}
                <Link
                  href="/request-quote"
                  prefetch={false}
                  className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline"
                >
                  bulk pricing
                </Link>{" "}
                on any listing.
              </>
            ) : (
              <>
                <strong className="text-gray-900 font-semibold">
                  Find the right tools, hardware, safety gear, and industrial equipment from India&apos;s
                  trusted industrial supplies store.
                </strong>{" "}
                Browse 10,000+ industrial products from{" "}
                <Link
                  href="/brand"
                  prefetch={false}
                  className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline"
                >
                  genuine brands
                </Link>
                . Filter by{" "}
                <Link
                  href="/category"
                  className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline"
                >
                  category
                </Link>{" "}
                or brand, check real-time stock, and request{" "}
                <Link
                  href="/request-quote"
                  className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline"
                >
                  bulk pricing
                </Link>{" "}
                on every listing.
              </>
            )}
          </p>
          )}
        </div>

        {/* Browse Products section — matches category grid section style */}
        <div className="space-y-2 sm:space-y-2.5 pb-4 sm:pb-6 border-b border-gray-200/80">
          {/* Section header row: title + count + mobile filter */}
          <div className="flex items-center justify-between border-b pb-1.5 sm:pb-2">
            <h2 className="text-lg sm:text-xl font-bold text-gray-900">Browse Products</h2>
            <div className="flex items-center gap-3">
              {totalProducts > 0 && (
                <span className="text-xs sm:text-sm text-gray-500">
                  {totalProducts.toLocaleString("en-IN")} products
                </span>
              )}
              <button
                onClick={() => {
                  setIsMobileFilterOpen(true);
                  setHasOpenedMobileFilter(true);
                }}
                className="flex lg:hidden items-center gap-1.5 border px-3 py-1.5 rounded-lg bg-white shadow-sm hover:shadow-md transition text-xs font-medium"
              >
                <Filter size={14} /> Filter
              </button>
            </div>
          </div>

          {/* Active filter chips */}
          {chips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {chips.map((chip) => (
                <button
                  key={chip.label}
                  onClick={chip.onRemove}
                  className="flex items-center gap-1 bg-orange-50 border border-orange-200 text-orange-700 text-xs font-medium px-2.5 py-1 rounded-full hover:bg-orange-100 transition-colors"
                >
                  {chip.label}
                  <X size={12} />
                </button>
              ))}
              <button
                onClick={resetFilters}
                className="text-xs text-gray-500 hover:text-orange-600 underline ml-1"
              >
                Clear all
              </button>
            </div>
          )}

          {/* Sidebar + product grid */}
          <div className="flex flex-col lg:flex-row gap-4">
            <aside className="no-scrollbar hidden lg:flex lg:flex-col lg:w-[220px] xl:w-[240px] lg:shrink-0 bg-white p-3 rounded-2xl border border-gray-100 shadow-sm sticky top-24 max-h-[calc(100vh-6rem)] overflow-y-auto">
              {renderFilters()}
            </aside>

            <section className="flex-1 min-w-0">
              {selectedCategory && (
                <div className="mb-3">
                  <BannerManager type={BannerType.CATEGORY} categoryId={selectedCategory} />
                </div>
              )}

              {loading ? (
                <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-1 sm:gap-2 lg:gap-4">
                  {Array.from({ length: perPage }).map((_, i) => (
                    <ProductCardSkeleton key={i} />
                  ))}
                </div>
              ) : products.length === 0 ? (
                <p className="text-center py-24 text-gray-400 italic text-lg font-semibold">
                  No products found.
                </p>
              ) : (
                <>
                  <h2 className="sr-only">
                    {selectedCategoryName ? `${selectedCategoryName} Products` : "Browse All Industrial Products"}
                  </h2>

                  <ProductCart products={products} columns={7} eagerCount={4} />

                  {totalPages > 1 && (
                    <div className="w-full flex flex-col sm:flex-row justify-between items-center bg-white px-4 py-3.5 sm:px-5 rounded-2xl border border-gray-100 shadow-sm mt-6 gap-3">
                      <div className="text-sm font-medium text-gray-500 order-2 sm:order-1">
                        Page <span className="text-gray-900 font-bold">{currentPage}</span> of{" "}
                        <span className="text-gray-900 font-bold">{totalPages}</span>
                        <span className="text-gray-600"> · {totalProducts.toLocaleString("en-IN")} products</span>
                      </div>

                      <nav aria-label="Products pagination" className="flex items-center gap-1.5 order-1 sm:order-2">
                        {currentPage > 1 ? (
                          <Link
                            href={listingHref(filterValue, currentPage - 1)}
                            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                            className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 flex items-center justify-center rounded-xl bg-white border border-gray-200 text-gray-600 hover:bg-[#F6550C] hover:text-white hover:border-[#F6550C] transition-all duration-300 shadow-sm"
                            aria-label="Previous page"
                          >
                            <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" /></svg>
                          </Link>
                        ) : (
                          <button type="button" disabled aria-label="Previous page" className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 flex items-center justify-center rounded-xl bg-white border border-gray-200 text-gray-300 cursor-not-allowed opacity-40 shadow-sm">
                            <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" /></svg>
                          </button>
                        )}

                        <div className="hidden sm:flex items-center gap-1.5">
                          {pageNumbers(currentPage, totalPages).map((p, i) =>
                            p === "…" ? (
                              <span key={`e${i}`} className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center text-gray-300 font-bold">…</span>
                            ) : p === currentPage ? (
                              <span key={p} aria-current="page" className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-xl text-sm font-bold bg-[#F6550C] text-white shadow-[#F6550C]/30 shadow-lg scale-105">{p}</span>
                            ) : (
                              <Link
                                key={p}
                                href={listingHref(filterValue, p)}
                                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                                className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-xl text-sm font-bold text-gray-500 hover:bg-gray-50 hover:text-[#F6550C] transition-all duration-300"
                              >{p}</Link>
                            )
                          )}
                        </div>

                        {currentPage < totalPages ? (
                          <Link
                            href={listingHref(filterValue, currentPage + 1)}
                            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                            className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 flex items-center justify-center rounded-xl bg-white border border-gray-200 text-gray-600 hover:bg-[#F6550C] hover:text-white hover:border-[#F6550C] transition-all duration-300 shadow-sm"
                            aria-label="Next page"
                          >
                            <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" /></svg>
                          </Link>
                        ) : (
                          <button type="button" disabled aria-label="Next page" className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 flex items-center justify-center rounded-xl bg-white border border-gray-200 text-gray-300 cursor-not-allowed opacity-40 shadow-sm">
                            <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" /></svg>
                          </button>
                        )}
                      </nav>
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
        </div>

        {/* SEO content — same position as CategorySeoContent in /category */}
        <ProductsSeoContent
          categories={dynamicCategories}
          lastUpdated={formatDate(new Date())}
          customContent={customContent}
          prefetchedBrands={dynamicBrands}
        />

      </div>

      {/* Mobile filter drawer */}
      {isMobileFilterOpen && (
        <div className="fixed inset-0 bg-black/40 z-[70] lg:hidden" onClick={resetMobile} />
      )}
      {hasOpenedMobileFilter && (
        <div
          className={`fixed top-0 left-0 h-full w-[72%] max-w-[280px] bg-white z-[71] flex flex-col shadow-2xl transition-transform duration-300 lg:hidden ${
            isMobileFilterOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between px-4 py-3 border-b shrink-0">
            <span className="font-semibold text-gray-800">Filters</span>
            <button onClick={resetMobile} aria-label="Close filters">
              <X size={20} className="text-gray-600" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-3">
            {renderFilters(true)}
          </div>
        </div>
      )}
    </section>
  );
}
