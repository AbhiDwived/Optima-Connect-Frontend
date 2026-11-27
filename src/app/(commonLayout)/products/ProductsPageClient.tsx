"use client";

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
}: ProductsPageClientProps) {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [loading, setLoading] = useState(false);

  const [dynamicCategories, setDynamicCategories] = useState<any[]>(initialCategories);
  const [dynamicBrands, setDynamicBrands] = useState<any[]>(initialBrands);
  const [filtersReady, setFiltersReady] = useState(true);

  const [categoryBrandSet, setCategoryBrandSet] = useState<Set<string> | null>(null);

  const [brandCategorySet, setBrandCategorySet] = useState<Set<string> | null>(null);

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
  const perPage = 30;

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
    if (!selectedCategory) {
      setCategoryBrandSet(null);
      return;
    }
    let active = true;
    (async () => {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/product/category/${selectedCategory}/facets`);
        if (!res.ok) {
          if (active) setCategoryBrandSet(null);
          return;
        }
        const json = await res.json();
        const facets: Array<{ name?: string }> = Array.isArray(json.data?.brands) ? json.data.brands : [];
        if (facets.length === 0) {
          if (active) setCategoryBrandSet(null);
          return;
        }
        const names = new Set(
          facets
            .map((brand) => (brand.name || "").toString().trim().toLowerCase())
            .filter(Boolean)
        );
        if (active) setCategoryBrandSet(names.size > 0 ? names : null);
      } catch {
        if (active) setCategoryBrandSet(null);
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedCategory]);

  useEffect(() => {
    if (selectedBrands.length === 0) {
      setBrandCategorySet(null);
      return;
    }
    let active = true;
    (async () => {
      try {
        const brandNames = selectedBrands.map(
          (slug) => dynamicBrands.find((b: any) => b.slug === slug)?.name || slug
        );
        const results = await Promise.all(
          brandNames.map((name) =>
            fetch(`${process.env.NEXT_PUBLIC_API_URL}/product/brand/${encodeURIComponent(name)}`)
              .then((r) => (r.ok ? r.json() : { data: [] }))
              .catch(() => ({ data: [] }))
          )
        );
        const names = new Set<string>();
        for (const json of results) {
          const prods: any[] = Array.isArray(json.data) ? json.data : (Array.isArray(json.data?.products) ? json.data.products : []);
          for (const p of prods) {
            const c = (p.category || "").toString().trim().toLowerCase();
            if (c) names.add(c);
          }
        }
        if (active) setBrandCategorySet(names.size > 0 ? names : null);
      } catch {
        if (active) setBrandCategorySet(null);
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedBrands, dynamicBrands]);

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

  useEffect(() => {
    if (!filtersReady) return;

    const filtersMatch =
      selectedCategory === lastFetchedFilters.current.category &&
      JSON.stringify(selectedBrands) === JSON.stringify(lastFetchedFilters.current.brands) &&
      priceRange[0] === lastFetchedFilters.current.priceRange[0] &&
      priceRange[1] === lastFetchedFilters.current.priceRange[1] &&
      showFeatured === lastFetchedFilters.current.showFeatured &&
      showNewArrival === lastFetchedFilters.current.showNewArrival &&
      onlyInStock === lastFetchedFilters.current.onlyInStock &&
      sortBy === lastFetchedFilters.current.sortBy &&
      searchTerm === lastFetchedFilters.current.searchTerm &&
      currentPage === lastFetchedFilters.current.page;

    if (filtersMatch) {
      return;
    }

    const fetchProducts = async () => {
      setLoading(true);
      try {
        let list: Product[] = [];
        let total = 0;
        let pages = 1;

        if (showFeatured && !showNewArrival) {
          const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/product/featured?compact=true`);
          list = res.data.data || [];
          total = list.length;
          pages = 1;
        } else if (showNewArrival && !showFeatured) {
          const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/product/new-arrivals?compact=true`);
          list = res.data.data || [];
          total = list.length;
          pages = 1;
        } else if (showFeatured && showNewArrival) {
          const [featRes, newRes] = await Promise.all([
            axios.get(`${process.env.NEXT_PUBLIC_API_URL}/product/featured?compact=true`),
            axios.get(`${process.env.NEXT_PUBLIC_API_URL}/product/new-arrivals?compact=true`),
          ]);
          const featIds = new Set((featRes.data.data || []).map((p: Product) => p._id));
          list = (newRes.data.data || []).filter((p: Product) => featIds.has(p._id));
          total = list.length;
          pages = 1;
        } else {
          const params: any = { page: currentPage, limit: perPage, sort: sortBy, compact: true };
          if (searchTerm) params.searchTerm = searchTerm;

          if (selectedCategory) {
            const catObj = dynamicCategories.find((c: any) => c.slug === selectedCategory);
            params.category = catObj ? catObj.name : selectedCategory;
          }
          if (selectedBrands.length > 0) {
            const brandNames = selectedBrands.map((slug) => {
              const b = dynamicBrands.find((br: any) => br.slug === slug);
              return b ? b.name : slug;
            });
            params.brand = brandNames.join(',');
          }
          if (priceRange[0] > 0) params.minPrice = priceRange[0];
          if (priceRange[1] < 999999) params.maxPrice = priceRange[1];

          const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/product`, { params });
          list = res.data.data || [];
          total = res.data.meta?.total || 0;
          pages = res.data.meta?.totalPage || 1;
        }

        if (onlyInStock) list = list.filter((p) => p.stockQuantity > 0);

        if (showFeatured || showNewArrival) {
          if (sortBy === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
          else if (sortBy === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
          else if (sortBy === "name-asc") list = [...list].sort((a, b) => a.name.localeCompare(b.name));
        }

        setProducts(list);
        setTotalPages(pages);
        setTotalProducts(total);

        lastFetchedFilters.current = {
          category: selectedCategory,
          brands: [...selectedBrands],
          priceRange: [...priceRange] as [number, number],
          showFeatured,
          showNewArrival,
          onlyInStock,
          sortBy,
          searchTerm,
          page: currentPage
        };
      } catch (error) {
        console.error("Error fetching products:", error);
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [
    currentPage,
    selectedBrands,
    priceRange,
    showFeatured,
    showNewArrival,
    onlyInStock,
    selectedCategory,
    sortBy,
    searchTerm,
    filtersReady,
  ]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    selectedBrands,
    priceRange,
    showFeatured,
    showNewArrival,
    onlyInStock,
    selectedCategory,
    sortBy,
    searchTerm,
  ]);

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

    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (hasAdvancedFilters) {
      setCurrentPage(newPage);
      return;
    }

    const params = new URLSearchParams();
    if (selectedCategory) params.set("category", selectedCategory);
    if (newPage > 1) params.set("page", String(newPage));
    const query = params.toString();
    router.push(`/products${query ? `?${query}` : ""}`);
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

  const visibleBrands = categoryBrandSet
    ? dynamicBrands.filter((b: any) => categoryBrandSet.has((b.name || "").toLowerCase()))
    : dynamicBrands;

  const visibleCategories = brandCategorySet
    ? dynamicCategories.filter((c: any) => brandCategorySet.has((c.name || "").toLowerCase()))
    : dynamicCategories;

  const renderFilters = (hideHeading = false) => (
    <div className="flex flex-col gap-2.5">
      <div className="flex justify-between items-center shrink-0 pb-2 border-b border-gray-100">
        {hideHeading ? (
          <span />
        ) : (
          <h2 className="font-bold text-base text-gray-900 flex items-center gap-1.5">
            <Filter size={16} className="text-accent-orange-dark" /> Filters
          </h2>
        )}
        <button onClick={resetFilters} className="text-xs font-semibold text-accent-orange-dark hover:text-orange-800 transition-colors">
          Clear All
        </button>
      </div>

      <div className="flex flex-col shrink-0 rounded-xl border border-gray-100 p-2">
        <p className="text-xs font-bold text-gray-500 uppercase tracking-wide shrink-0 mb-1 px-1">
          Category
        </p>
        <div className="no-scrollbar overflow-y-auto max-h-[192px] space-y-0 pr-0">
          <label
            className={`flex items-center gap-2 cursor-pointer rounded-lg px-1.5 py-1 min-w-0 transition-colors ${
              selectedCategory === "" ? "bg-orange-50" : "hover:bg-gray-50"
            }`}
          >
            <input
              type="radio"
              name="category"
              value=""
              checked={selectedCategory === ""}
              onChange={() => {
                setSelectedCategory("");
                if (selectedBrands.length > 0) {
                  router.push(`/products?brand=${encodeURIComponent(selectedBrands.join(','))}`);
                } else {
                  router.push("/products");
                }
              }}
              className="shrink-0 accent-orange-600"
            />
            <span
              className={`text-sm truncate min-w-0 flex-1 ${
                selectedCategory === "" ? "text-orange-700 font-semibold" : "text-gray-700"
              }`}
            >
              All Categories
            </span>
          </label>
          {visibleCategories.length === 0 && brandCategorySet && (
            <p className="text-xs text-gray-400 italic px-1.5 py-1">No categories for this brand.</p>
          )}
          {visibleCategories.map((cat) => {
            const active = selectedCategory === cat.slug;
            return (
              <label
                key={cat._id || cat.slug}
                className={`flex items-center gap-2 cursor-pointer rounded-lg px-1.5 py-1 min-w-0 transition-colors ${
                  active ? "bg-orange-50" : "hover:bg-gray-50"
                }`}
              >
                <input
                  type="radio"
                  name="category"
                  value={cat.slug}
                  checked={active}
                  onChange={() => {
                    setSelectedCategory(cat.slug);
                    const params = new URLSearchParams();
                    params.set("category", cat.slug);
                    if (selectedBrands.length > 0) {
                      params.set("brand", selectedBrands.join(','));
                    }
                    router.push(`/products?${params.toString()}`);
                  }}
                  className="shrink-0 accent-orange-600"
                />
                {cat.bannerImage?.startsWith("http") && (
                  <Image src={getOptimizedImageUrl(cat.bannerImage, '400')} alt={getCategoryAltText(cat.name)} title={getCategoryImageTitle(cat.name)} width={20} height={20} className="w-5 h-5 rounded-full object-cover shrink-0 border border-gray-100" />
                )}
                <span
                  className={`text-sm truncate min-w-0 flex-1 ${
                    active ? "text-orange-700 font-semibold" : "text-gray-700"
                  }`}
                >
                  {cat.name}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col shrink-0 rounded-xl border border-gray-100 p-2">
        <div className="flex justify-between items-center shrink-0 mb-1 px-1">
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Brand</p>
          {selectedBrands.length > 0 && (
            <button onClick={() => setSelectedBrands([])} className="text-xs font-semibold text-accent-orange-dark hover:text-orange-800 transition-colors">
              Clear
            </button>
          )}
        </div>
        <div className="no-scrollbar overflow-y-auto max-h-[192px] space-y-0 pr-0">
          {visibleBrands.length === 0 && categoryBrandSet && (
            <p className="text-xs text-gray-400 italic px-1.5 py-1">No brands in this category.</p>
          )}
          {(showAllBrands ? visibleBrands : visibleBrands.slice(0, 15)).map((brand) => {
            const active = selectedBrands.includes(brand.slug);
            return (
              <label
                key={brand._id || brand.slug}
                className={`flex items-center gap-2 cursor-pointer rounded-lg px-1.5 py-1 min-w-0 transition-colors ${
                  active ? "bg-orange-50" : "hover:bg-gray-50"
                }`}
              >
                <input
                  type="checkbox"
                  value={brand.slug}
                  checked={active}
                  onChange={() => handleBrandToggle(brand.slug)}
                  className="shrink-0 accent-orange-600"
                />
                {brand.logo?.startsWith("http") && (
                  <Image src={getOptimizedImageUrl(brand.logo, '400')} alt={getBrandAltText(brand.name, 'logo')} title={getBrandImageTitle(brand.name, 'logo')} width={20} height={20} className="w-5 h-5 rounded-full object-cover shrink-0 border border-gray-100" />
                )}
                <span
                  className={`text-sm truncate min-w-0 flex-1 ${
                    active ? "text-orange-700 font-semibold" : "text-gray-700"
                  }`}
                >
                  {brand.name}
                </span>
              </label>
            );
          })}
          {visibleBrands.length > 15 && (
            <button
              type="button"
              onClick={() => setShowAllBrands(!showAllBrands)}
              className="text-xs font-semibold text-accent-orange-dark hover:underline pt-1.5 px-1.5 block w-full text-left cursor-pointer"
            >
              {showAllBrands ? "– Show less" : `+ Show all (${visibleBrands.length})`}
            </button>
          )}
        </div>
      </div>

      <div className="shrink-0 rounded-xl border border-gray-100 p-2">
        <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1 px-1">Price Range</p>
        <div className="flex items-center gap-1.5">
          <input
            type="number" min={0} placeholder="Min"
            value={priceInput[0]}
            onChange={(e) => setPriceInput([e.target.value, priceInput[1]])}
            onBlur={(e) => {
              const val = Math.max(0, Number(e.target.value) || 0);
              setPriceInput([String(val), priceInput[1]]);
              setPriceRange([val, priceRange[1]]);
            }}
            className="w-1/2 px-2 py-1 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
          />
          <span className="text-gray-300 text-sm shrink-0">–</span>
          <input
            type="number" min={0} placeholder="Max"
            value={priceInput[1]}
            onChange={(e) => setPriceInput([priceInput[0], e.target.value])}
            onBlur={(e) => {
              const val = e.target.value === "" ? 999999 : Math.max(0, Number(e.target.value) || 0);
              setPriceInput([priceInput[0], e.target.value]);
              setPriceRange([priceRange[0], val]);
            }}
            className="w-1/2 px-2 py-1 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
          />
        </div>
      </div>

      <div className="shrink-0 rounded-xl border border-gray-100 p-2 space-y-0">
        {[
          { label: "In Stock Only", checked: onlyInStock, onChange: () => setOnlyInStock(!onlyInStock) },
          { label: "Featured Products", checked: showFeatured, onChange: () => setShowFeatured(!showFeatured) },
          { label: "New Arrivals", checked: showNewArrival, onChange: () => setShowNewArrival(!showNewArrival) },
        ].map(({ label, checked, onChange }) => (
          <label
            key={label}
            className={`flex items-center gap-2 cursor-pointer rounded-lg px-1.5 py-1 transition-colors ${
              checked ? "bg-orange-50" : "hover:bg-gray-50"
            }`}
          >
            <input type="checkbox" checked={checked} onChange={onChange} className="shrink-0 accent-orange-600" />
            <span className={`text-sm ${checked ? "text-orange-700 font-semibold" : "text-gray-700"}`}>
              {label}
            </span>
          </label>
        ))}
      </div>
    </div>
  );

  const selectedCategoryName =
    dynamicCategories.find((c: any) => c.slug === selectedCategory)?.name || "";

  const chips: { label: string; onRemove: () => void }[] = [];
  if (selectedCategoryName)
    chips.push({ label: selectedCategoryName, onRemove: () => router.push("/products") });
  for (const slug of selectedBrands) {
    const name = dynamicBrands.find((b: any) => b.slug === slug)?.name || slug;
    chips.push({ label: name, onRemove: () => handleBrandToggle(slug) });
  }
  if (priceRange[0] > 0 || priceRange[1] < 999999)
    chips.push({
      label: `₹${priceRange[0].toLocaleString("en-IN")} – ${priceRange[1] < 999999 ? `₹${priceRange[1].toLocaleString("en-IN")}` : "any"}`,
      onRemove: () => {
        setPriceRange([0, 999999]);
        setPriceInput(["0", ""]);
      },
    });
  if (onlyInStock) chips.push({ label: "In Stock", onRemove: () => setOnlyInStock(false) });
  if (showFeatured) chips.push({ label: "Featured", onRemove: () => setShowFeatured(false) });
  if (showNewArrival) chips.push({ label: "New Arrivals", onRemove: () => setShowNewArrival(false) });
  if (searchTerm)
    chips.push({
      label: `"${searchTerm}"`,
      onRemove: () => {
        setSearchText("");
        setSearchTerm("");
      },
    });

  const heroTitle =
    categoryName ||
    customContent?.h1?.trim() ||
    "All Industrial Products — Tools, Hardware & Safety Equipment";
  const topContentHtml = !categoryName ? customContent?.topContent?.trim() || "" : "";

  return (
    <section className="w-full py-3 sm:py-6 px-2 sm:px-4">

      {/* Breadcrumb — matches /category page exactly */}
      <nav
        aria-label="Breadcrumb"
        className="text-xs sm:text-sm text-gray-500 mb-3 sm:mb-4 flex items-center gap-1.5"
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
      <div className="w-full space-y-4 sm:space-y-6">

        {/* H1 + description */}
        <div className="text-left space-y-2 sm:space-y-4">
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
        <div className="space-y-3 sm:space-y-4 pb-4 sm:pb-6 border-b border-gray-200/80">
          {/* Section header row: title + count + mobile filter */}
          <div className="flex items-center justify-between border-b pb-2 sm:pb-3">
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
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-1 sm:gap-2 lg:gap-4">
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

                  <ProductCart products={products} columns={6} eagerCount={4} />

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
                            href={(() => {
                              const params = new URLSearchParams();
                              if (selectedCategory) params.set("category", selectedCategory);
                              if (currentPage - 1 > 1) params.set("page", String(currentPage - 1));
                              const query = params.toString();
                              return `/products${query ? `?${query}` : ""}`;
                            })()}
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
                                href={(() => {
                                  const params = new URLSearchParams();
                                  if (selectedCategory) params.set("category", selectedCategory);
                                  if (p > 1) params.set("page", String(p));
                                  const query = params.toString();
                                  return `/products${query ? `?${query}` : ""}`;
                                })()}
                                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                                className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-xl text-sm font-bold text-gray-500 hover:bg-gray-50 hover:text-[#F6550C] transition-all duration-300"
                              >{p}</Link>
                            )
                          )}
                        </div>

                        {currentPage < totalPages ? (
                          <Link
                            href={(() => {
                              const params = new URLSearchParams();
                              if (selectedCategory) params.set("category", selectedCategory);
                              params.set("page", String(currentPage + 1));
                              return `/products?${params.toString()}`;
                            })()}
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
        <div className="fixed inset-0 bg-black/40 z-40 lg:hidden" onClick={resetMobile} />
      )}
      {hasOpenedMobileFilter && (
        <div
          className={`fixed top-0 left-0 h-full w-[85%] max-w-sm bg-white z-50 flex flex-col shadow-2xl transition-transform duration-300 lg:hidden ${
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
