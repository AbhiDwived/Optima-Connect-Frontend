"use client";

import Loading from "@/app/components/ui/Loading";
import { useEffect, useState, useRef } from "react";
import { useSelector } from "react-redux";
import { getUrlParam, getUrlNumberParam, updateUrlParams } from "@/lib/utils/urlParams";
import Image from "next/image";
import Link from "next/link";
import ProductsRequestSkeleton from "../components/skeleton/ProductsRequestSkeleton";
import { formatPrice } from "@/lib/utils/productUtils";

type Variant = {
  color: string;
  size: string;
  sku: string;
  price: number;
  stock: number;
  images: string[];
};

type Product = {
  slug: any;
  totalReviews: number;
  averageRating: any;
  _id: string;
  name: string;
  description?: string;
  price: number;
  discountPrice?: number;
  stockQuantity: number;
  category?: string;
  brand?: string;
  sellerName?: string;
  sellerEmail?: string;
  productImages?: string[];
  status: "active" | "inactive" | "draft";
  variants?: Variant[];
};

const ProductRequest = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [statusMap, setStatusMap] = useState<Record<string, Product["status"]>>(
    {}
  );
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(() => getUrlNumberParam("page", 1));
  const itemsPerPage = 30;
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [tab, setTab] = useState<"all" | "inactive-draft">(() => {
    const val = getUrlParam("tab", "all");
    return val === "inactive-draft" ? "inactive-draft" : "all";
  });
  const [activatingSeller, setActivatingSeller] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState(() => getUrlParam("search", ""));
  const [debouncedSearch, setDebouncedSearch] = useState(() => getUrlParam("search", ""));
  const [categoryFilter, setCategoryFilter] = useState(() => getUrlParam("category", ""));
  const [brandFilter, setBrandFilter] = useState(() => getUrlParam("brand", ""));
  const [sellerFilter, setSellerFilter] = useState(() => getUrlParam("seller", "")); 
  const [minPrice, setMinPrice] = useState(() => getUrlParam("minPrice", ""));
  const [maxPrice, setMaxPrice] = useState(() => getUrlParam("maxPrice", ""));

  const [sellerOptions, setSellerOptions] = useState<{ email: string; name: string }[]>([]);
  const [categoryOptions, setCategoryOptions] = useState<string[]>([]);
  const [brandOptions, setBrandOptions] = useState<string[]>([]);

  const token = useSelector((state: any) => state.auth?.token);

  const getAuthHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (token && token !== 'cookie-session') {
      headers['Authorization'] = `Bearer ${token}`;
    }
    if (typeof document !== 'undefined') {
      const csrf = document.cookie
        .split('; ')
        .find((part) => part.startsWith('ig_csrf='))
        ?.split('=')
        .slice(1)
        .join('=');
      if (csrf) {
        headers['X-CSRF-Token'] = decodeURIComponent(csrf);
      }
    }
    return headers;
  };

  useEffect(() => {
    const fetchFilterOptions = async () => {
      if (!token) return;
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/product/filter-options`, {
          credentials: 'include',
          headers: getAuthHeaders(),
        });
        const data = await res.json();
        if (data?.data) {
          setSellerOptions(data.data.sellers || []);
          setCategoryOptions(data.data.categories || []);
          setBrandOptions(data.data.brands || []);
        }
      } catch (err) {
        console.error("[ProductRequest] Failed to load filter options:", err);
      }
    };

    fetchFilterOptions();
  }, [token]);

  const isInitialMount = useRef(true);

  // Sync state changes with URL query parameters so refresh keeps all filters
  useEffect(() => {
    updateUrlParams(
      {
        tab,
        search: searchTerm,
        category: categoryFilter,
        brand: brandFilter,
        seller: sellerFilter,
        minPrice,
        maxPrice,
        page: currentPage,
      },
      {
        tab: "all",
        search: "",
        category: "",
        brand: "",
        seller: "",
        minPrice: "",
        maxPrice: "",
        page: 1,
      }
    );
  }, [tab, searchTerm, categoryFilter, brandFilter, sellerFilter, minPrice, maxPrice, currentPage]);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setCurrentPage(1); 
    }, 500);

    return () => clearTimeout(handler);
  }, [searchTerm]);

  const fetchProducts = async () => {
    if (!token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        page: currentPage.toString(),
        limit: itemsPerPage.toString(),
        searchTerm: debouncedSearch,
      });

      if (categoryFilter) queryParams.append('category', categoryFilter);
      if (brandFilter) queryParams.append('brand', brandFilter);
      if (sellerFilter) queryParams.append('sellerEmail', sellerFilter);
      if (minPrice) queryParams.append('minPrice', minPrice);
      if (maxPrice) queryParams.append('maxPrice', maxPrice);

      const endpoint = tab === "inactive-draft"
        ? `${process.env.NEXT_PUBLIC_API_URL}/product/inactive-draft?${queryParams.toString()}`
        : `${process.env.NEXT_PUBLIC_API_URL}/product?${queryParams.toString()}`;

      const res = await fetch(endpoint, {
        credentials: 'include',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
      });

      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }

      const data = await res.json();
      console.log(`[ProductRequest] API Data for tab "${tab}":`, data);
      setProducts(data.data || []);
      setTotalPages(data.meta?.totalPage || 1);
      setTotalItems(data.meta?.total || 0);
    } catch (err) {
      console.error("[ProductRequest] Fetch Error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, tab, currentPage, debouncedSearch, categoryFilter, brandFilter, sellerFilter, minPrice, maxPrice]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentPage]);

  const handleStatusChange = (id: string, newStatus: Product["status"]) => {
    setStatusMap((prev) => ({ ...prev, [id]: newStatus }));
  };

  const updateStatus = async (id: string) => {
    const newStatus = statusMap[id];
    if (!newStatus || !token) return;

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/product/status/${id}`,
        {
          method: "PATCH",
          credentials: 'include',
          headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders(),
          },
          body: JSON.stringify({ status: newStatus }),
        }
      );

      const result = await res.json();
      if (result.success) {
        alert(`✅ Status updated to "${newStatus}"`);
        fetchProducts();
      } else {
        alert(result.message || "❌ Failed to update status.");
      }
    } catch (err) {
    }
  };

  const activateAllForSeller = async (sellerEmail?: string, sellerName?: string) => {
    if (!sellerEmail || !token) return;

    const confirmed = window.confirm(
      `Activate ALL products for seller "${sellerName || sellerEmail}"? This cannot be undone in bulk.`
    );
    if (!confirmed) return;

    setActivatingSeller(sellerEmail);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/product/seller-status`, {
        method: "PATCH",
        credentials: 'include',
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ sellerEmail, status: "active" }),
      });

      const result = await res.json();
      if (result.success) {
        alert(`✅ ${result.message}`);
        fetchProducts();
      } else {
        alert(result.message || "❌ Failed to activate seller's products.");
      }
    } catch (err) {
      alert("❌ Failed to activate seller's products.");
    } finally {
      setActivatingSeller(null);
    }
  };

  return (
    <div className="p-4 sm:p-6 w-full">

      <div className="flex justify-center mb-6 gap-4">
        <button
          onClick={() => setTab("all")}
          className={`px-4 py-2 rounded-md text-sm font-medium ${tab === "all"
            ? "bg-[#F6550C] text-white"
            : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
        >
          All Products
        </button>
        <button
          onClick={() => setTab("inactive-draft")}
          className={`px-4 py-2 rounded-md text-sm font-medium ${tab === "inactive-draft"
            ? "bg-[#F6550C] text-white"
            : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
        >
          Inactive & Draft
        </button>
      </div>

      <div className="bg-white/80 backdrop-blur-md p-6 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100 mb-10 space-y-5">

        <div className="flex flex-col lg:flex-row gap-4">
          <div className="relative flex-grow-[2] lg:min-w-[220px]">
            <input
              type="text"
              placeholder="Search by name, tags, or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3.5 rounded-xl border border-gray-100 bg-gray-50/50 focus:bg-white focus:border-[#F6550C] focus:ring-4 focus:ring-orange-500/10 outline-none transition-all placeholder:text-gray-400 text-gray-700 font-medium shadow-sm"
            />
            <svg className="w-5 h-5 absolute left-4 top-4 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </div>

          <div className="relative flex-grow-[1] lg:min-w-[160px]">
            <select
              value={sellerFilter}
              onChange={(e) => { setSellerFilter(e.target.value); setCurrentPage(1); }}
              className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-gray-100 bg-gray-50/50 focus:bg-white focus:border-[#F6550C] focus:ring-4 focus:ring-orange-500/10 outline-none transition-all text-gray-700 font-medium shadow-sm appearance-none cursor-pointer"
            >
              <option value="">All Sellers</option>
              {sellerOptions.map((seller) => (
                <option key={seller.email} value={seller.email}>
                  {seller.name}
                </option>
              ))}
            </select>
            <svg className="w-5 h-5 absolute left-4 top-4 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => { setCategoryFilter(e.target.value); setCurrentPage(1); }}
            className="flex-grow-[1] lg:min-w-[150px] px-4 py-3.5 rounded-xl border border-gray-100 bg-gray-50/50 focus:bg-white focus:border-[#F6550C] focus:ring-4 focus:ring-orange-500/10 outline-none text-sm text-gray-700 font-medium shadow-sm transition-all cursor-pointer"
          >
            <option value="">All Categories</option>
            {categoryOptions.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>

          <select
            value={brandFilter}
            onChange={(e) => { setBrandFilter(e.target.value); setCurrentPage(1); }}
            className="flex-grow-[1] lg:min-w-[150px] px-4 py-3.5 rounded-xl border border-gray-100 bg-gray-50/50 focus:bg-white focus:border-[#F6550C] focus:ring-4 focus:ring-orange-500/10 outline-none text-sm text-gray-700 font-medium shadow-sm transition-all cursor-pointer"
          >
            <option value="">All Brands</option>
            {brandOptions.map((brand) => (
              <option key={brand} value={brand}>{brand}</option>
            ))}
          </select>

          <input
            type="number"
            placeholder="Min ₹"
            value={minPrice}
            onChange={(e) => { setMinPrice(e.target.value); setCurrentPage(1); }}
            className="lg:w-24 px-4 py-3.5 rounded-xl border border-gray-100 bg-gray-50/50 focus:bg-white focus:border-[#F6550C] focus:ring-4 focus:ring-orange-500/10 outline-none text-sm placeholder:text-gray-400 text-gray-700 font-medium shadow-sm transition-all"
          />
          <input
            type="number"
            placeholder="Max ₹"
            value={maxPrice}
            onChange={(e) => { setMaxPrice(e.target.value); setCurrentPage(1); }}
            className="lg:w-24 px-4 py-3.5 rounded-xl border border-gray-100 bg-gray-50/50 focus:bg-white focus:border-[#F6550C] focus:ring-4 focus:ring-orange-500/10 outline-none text-sm placeholder:text-gray-400 text-gray-700 font-medium shadow-sm transition-all"
          />
        </div>

        {sellerFilter && (
          <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-xl px-4 py-3">
            <span className="text-sm text-green-800 font-medium">
              Showing products for{" "}
              <strong>{sellerOptions.find((s) => s.email === sellerFilter)?.name || sellerFilter}</strong>
            </span>
            <button
              onClick={() =>
                activateAllForSeller(
                  sellerFilter,
                  sellerOptions.find((s) => s.email === sellerFilter)?.name
                )
              }
              disabled={activatingSeller === sellerFilter}
              className="bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all"
            >
              {activatingSeller === sellerFilter ? "Activating..." : "⚡ Approve All Products"}
            </button>
          </div>
        )}

        {(searchTerm || categoryFilter || brandFilter || minPrice || maxPrice || sellerFilter) && (
          <div className="flex justify-end pt-2 border-t border-gray-50 mt-2">
            <button
              onClick={() => {
                setSearchTerm("");
                setCategoryFilter("");
                setBrandFilter("");
                setSellerFilter("");
                setMinPrice("");
                setMaxPrice("");
                setCurrentPage(1);
              }}
              className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-red-500 hover:text-red-600 font-bold transition-all bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              Clear Filters
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <ProductsRequestSkeleton></ProductsRequestSkeleton>
      ) : products.length === 0 ? (
        <div className="text-center text-gray-500 p-8">
          <p className="text-lg mb-2">No products found for "{tab}" tab.</p>
          <p className="text-sm">Try switching tabs or add some products first.</p>
          <p className="text-xs mt-2 text-gray-400">Current API endpoint: {tab === "all" ? "/product" : "/product/inactive-draft"}</p>
        </div>
      ) : (
        <div className="space-y-8">

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {products.map((product) => {
              return (
                <div
                  key={product._id}
                  className="bg-white rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden border border-gray-100 group"
                >
                  <div className="h-32 bg-gray-50 relative border-b border-gray-100 p-2 shrink-0">
                    {product.productImages?.[0] ? (
                      <Image
                        src={product.productImages[0]}
                        alt={product.name || "Product"}
                        fill
                        unoptimized
                        className="object-contain p-2 group-hover:scale-110 transition-transform duration-500"
                      />
                    ) : (
                      <div className="flex items-center justify-center w-full h-full text-xs text-gray-400 font-bold uppercase tracking-widest">
                        No Image
                      </div>
                    )}
                    <div className="absolute top-2 left-2 flex flex-col gap-1">
                      <span className={`px-1.5 py-0.5 text-[9px] font-black rounded uppercase tracking-wider shadow-sm ${product.status === "active" ? "bg-green-500 text-white" :
                        product.status === "inactive" ? "bg-red-500 text-white" :
                          "bg-orange-500 text-white"
                        }`}>
                        {product.status || 'Draft'}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 flex-1 flex flex-col">
                    <div className="mb-2">
                      <h2 className="text-xs font-extrabold text-black leading-tight line-clamp-1 mb-1">
                        {product.name || "Unnamed Product"}
                      </h2>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-sm font-black text-[#F6550C]">
                          ₹{formatPrice(product.discountPrice || product.price || 0)}
                        </span>
                        {product.discountPrice && product.price > product.discountPrice && (
                          <span className="text-[10px] line-through text-gray-400 font-bold">
                            ₹{formatPrice(product.price)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="pt-2 mt-auto border-t border-gray-50">
                      <div className="flex justify-between items-center gap-1 mb-1.5">
                        <span className="text-[10px] font-bold text-gray-900 truncate min-w-0">
                          {product.sellerName || "Verified Vendor"}
                        </span>
                        <Link
                          href={`/product/${typeof product.slug === 'object' ? product.slug.slug : (product.slug || product._id)}`}
                          className="shrink-0 text-[#F6550C] font-black text-[9px] uppercase tracking-widest hover:underline"
                        >
                          Details
                        </Link>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <select
                          value={statusMap[product._id] || product.status}
                          onChange={(e) =>
                            handleStatusChange(
                              product._id,
                              e.target.value as Product["status"]
                            )
                          }
                          className="flex-1 min-w-0 bg-gray-100 border-none text-gray-900 text-[10px] font-bold rounded-md focus:ring-1 focus:ring-orange-500 block p-1.5 outline-none cursor-pointer"
                        >
                          <option value="active">Approve</option>
                          <option value="inactive">Reject</option>
                          <option value="draft">Review</option>
                        </select>

                        <button
                          onClick={() => updateStatus(product._id)}
                          className="shrink-0 bg-black hover:bg-gray-800 text-white px-2 py-1.5 rounded-md text-[9px] font-black uppercase tracking-widest transition-all active:scale-95 shadow-sm shadow-gray-200"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="w-full flex flex-col md:flex-row justify-between items-center bg-white/80 backdrop-blur-md p-5 rounded-2xl border border-gray-100 shadow-sm mt-8 gap-4">
              <div className="text-sm font-medium text-gray-500">
                Showing page <span className="text-gray-900 font-bold">{currentPage}</span> of <span className="text-gray-900 font-bold">{totalPages}</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="w-10 h-10 flex items-center justify-center rounded-xl bg-white border border-gray-200 text-gray-600 hover:bg-[#F6550C] hover:text-white hover:border-[#F6550C] disabled:opacity-40 disabled:hover:bg-white disabled:hover:text-gray-600 transition-all duration-300 shadow-sm"
                  aria-label="Previous Page"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" /></svg>
                </button>

                <div className="flex items-center gap-1.5 px-2">
                  {[...Array(totalPages)].map((_, i) => {
                    const pageNum = i + 1;
                    if (
                      pageNum === 1 ||
                      pageNum === totalPages ||
                      (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
                    ) {
                      return (
                        <button
                          key={pageNum}
                          onClick={() => setCurrentPage(pageNum)}
                          className={`w-10 h-10 flex items-center justify-center rounded-xl text-sm font-bold transition-all duration-300 ${currentPage === pageNum
                            ? "bg-[#F6550C] text-white shadow-[#F6550C]/30 shadow-lg scale-105"
                            : "text-gray-500 hover:bg-white hover:text-[#F6550C] hover:shadow-sm"
                            }`}
                        >
                          {pageNum}
                        </button>
                      );
                    } else if (
                      pageNum === currentPage - 2 ||
                      pageNum === currentPage + 2
                    ) {
                      return <span key={pageNum} className="w-10 h-10 flex items-center justify-center text-gray-300 font-bold tracking-widest">...</span>;
                    }
                    return null;
                  })}
                </div>

                <button
                  onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="w-10 h-10 flex items-center justify-center rounded-xl bg-white border border-gray-200 text-gray-600 hover:bg-[#F6550C] hover:text-white hover:border-[#F6550C] disabled:opacity-40 disabled:hover:bg-white disabled:hover:text-gray-600 transition-all duration-300 shadow-sm"
                  aria-label="Next Page"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" /></svg>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ProductRequest;
