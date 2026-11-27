"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useSelector } from "react-redux";
import { getUrlParam, getUrlNumberParam, updateUrlParams } from "@/lib/utils/urlParams";
import { RootState } from "@/app/lib/redux/store";
import axios from "axios";
import {
  Package,
  Search,
  AlertCircle,
  Edit,
  Eye,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";

interface ProductVariant {
  _id?: string;
  size: string[];
  color: string[];
  stock: number;
  finalprice: number;
  sku?: string;
  innerSlug?: string;
  innerSubSlug?: string;
}

interface Product {
  _id: string;
  name: string;
  urlSlug?: string;
  productImages: string[];
  category: string;
  brand: string;
  variants: ProductVariant[];
  stockQuantity: number;
  totalStock: number;
  status: string;
}

interface StockSummary {
  inStock: number;
  lowStock: number;
  outOfStock: number;
  total: number;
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

function SellerInventoryView() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState(() => getUrlParam("search", ""));
  const [searchQuery, setSearchQuery] = useState(() => getUrlParam("search", ""));
  const [stockFilter, setStockFilter] = useState<"all" | "in" | "low" | "out">(() => {
    const val = getUrlParam("stock", "all");
    return val === "in" || val === "low" || val === "out" ? val : "all";
  });
  const [expandedProducts, setExpandedProducts] = useState<Set<string>>(new Set());

  const [currentPage, setCurrentPage] = useState<number>(() => getUrlNumberParam("page", 1));
  const [limit, setLimit] = useState<number>(() => getUrlNumberParam("limit", 30));
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalProducts, setTotalProducts] = useState<number>(0);
  const [jumpPageInput, setJumpPageInput] = useState<string>("");

  const [stockSummary, setStockSummary] = useState<StockSummary>({
    inStock: 0,
    lowStock: 0,
    outOfStock: 0,
    total: 0,
  });

  const user = useSelector((state: RootState) => state.auth.user);
  const token = useSelector((state: RootState) => state.auth.token);

  const getAuthHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (token && token !== "cookie-session") {
      headers["Authorization"] = `Bearer ${token}`;
    }
    if (typeof document !== "undefined") {
      const csrf = document.cookie
        .split("; ")
        .find((part) => part.startsWith("ig_csrf="))
        ?.split("=")[1];
      if (csrf) {
        headers["X-CSRF-Token"] = decodeURIComponent(csrf);
      }
    }
    return headers;
  };

  useEffect(() => {
    const timeout = setTimeout(() => setSearchQuery(searchInput.trim()), 400);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  const isInitialMount = useRef(true);

  // Sync state changes with URL query parameters so refresh keeps all filters
  useEffect(() => {
    updateUrlParams(
      {
        search: searchQuery,
        stock: stockFilter,
        page: currentPage,
        limit,
      },
      {
        search: "",
        stock: "all",
        page: 1,
        limit: 30,
      }
    );
  }, [searchQuery, stockFilter, currentPage, limit]);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    setCurrentPage(1);
  }, [searchQuery, stockFilter, limit]);

  const fetchProducts = useCallback(async () => {
    if (!user?.email) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/product/seller/${encodeURIComponent(user.email)}`,
        {
          params: {
            page: currentPage,
            limit: limit,
            searchTerm: searchQuery || undefined,
            stockFilter: stockFilter === "all" ? undefined : stockFilter,
          },
          withCredentials: true,
          headers: getAuthHeaders(),
        }
      );

      const result = response.data?.data;
      const sellerProducts = result?.products ?? [];

      const productsWithStock = sellerProducts.map((product: any) => ({
        ...product,
        totalStock:
          product.variants?.length > 0
            ? product.variants.reduce(
                (total: number, variant: ProductVariant) => total + (variant.stock || 0),
                0
              )
            : (product.stockQuantity ?? 0),
      }));

      setProducts(productsWithStock);
      setTotalPages(result?.totalPages ?? 1);
      setTotalProducts(result?.total ?? 0);

      if (result?.stockSummary) {
        setStockSummary(result.stockSummary);
      }
    } catch (error) {
      console.error("Error fetching inventory:", error);
    } finally {
      setLoading(false);
    }
  }, [user?.email, currentPage, limit, searchQuery, stockFilter]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages || newPage === currentPage) return;
    setCurrentPage(newPage);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleJumpPage = (e: React.FormEvent) => {
    e.preventDefault();
    const pageNum = parseInt(jumpPageInput, 10);
    if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= totalPages) {
      handlePageChange(pageNum);
      setJumpPageInput("");
    }
  };

  const getStockStatus = (stock: number) => {
    if (stock === 0) return { text: "Out of Stock", color: "text-red-600 bg-red-50 border border-red-200" };
    if (stock <= 5) return { text: "Low Stock", color: "text-yellow-700 bg-yellow-50 border border-yellow-200" };
    return { text: "In Stock", color: "text-green-700 bg-green-50 border border-green-200" };
  };

  const toggleProductExpansion = (productId: string) => {
    setExpandedProducts((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(productId)) {
        newSet.delete(productId);
      } else {
        newSet.add(productId);
      }
      return newSet;
    });
  };

  const renderColorDisplay = (colors: string[]) => {
    return (
      <div className="flex items-center gap-1 flex-wrap">
        {colors.map((color, index) => (
          <div key={index} className="flex items-center gap-1">
            <div
              className="w-4 h-4 rounded-full border border-gray-300"
              style={{ backgroundColor: color }}
              title={color}
            />
          </div>
        ))}
      </div>
    );
  };

  const startIdx = totalProducts === 0 ? 0 : (currentPage - 1) * limit + 1;
  const endIdx = Math.min(currentPage * limit, totalProducts);

  return (
    <div className="w-full p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-orange-100 rounded-xl text-[#F6550C]">
            <Package size={26} />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Inventory Management</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Monitor catalog stock levels, manage variants, and restock products ({stockSummary.total || totalProducts} total products)
            </p>
          </div>
        </div>
        <button
          onClick={fetchProducts}
          className="px-4 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-orange-50 hover:text-[#F6550C] hover:border-[#F6550C] transition-all flex items-center gap-2 text-sm font-medium shadow-sm"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          onClick={() => setStockFilter(stockFilter === "in" ? "all" : "in")}
          className={`p-5 rounded-xl border transition-all cursor-pointer shadow-sm ${
            stockFilter === "in"
              ? "bg-green-50 border-green-400 ring-2 ring-green-300"
              : "bg-white border-gray-100 hover:border-green-300"
          }`}
        >
          <div className="flex items-center">
            <div className="p-3 bg-green-100 rounded-xl">
              <Package className="text-green-600" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">In Stock</p>
              <p className="text-2xl font-bold text-gray-900 mt-0.5">{stockSummary.inStock}</p>
            </div>
          </div>
        </div>

        <div
          onClick={() => setStockFilter(stockFilter === "low" ? "all" : "low")}
          className={`p-5 rounded-xl border transition-all cursor-pointer shadow-sm ${
            stockFilter === "low"
              ? "bg-yellow-50 border-yellow-400 ring-2 ring-yellow-300"
              : "bg-white border-gray-100 hover:border-yellow-300"
          }`}
        >
          <div className="flex items-center">
            <div className="p-3 bg-yellow-100 rounded-xl">
              <AlertCircle className="text-yellow-600" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Low Stock (≤5)</p>
              <p className="text-2xl font-bold text-gray-900 mt-0.5">{stockSummary.lowStock}</p>
            </div>
          </div>
        </div>

        <div
          onClick={() => setStockFilter(stockFilter === "out" ? "all" : "out")}
          className={`p-5 rounded-xl border transition-all cursor-pointer shadow-sm ${
            stockFilter === "out"
              ? "bg-red-50 border-red-400 ring-2 ring-red-300"
              : "bg-white border-gray-100 hover:border-red-300"
          }`}
        >
          <div className="flex items-center">
            <div className="p-3 bg-red-100 rounded-xl">
              <AlertCircle className="text-red-600" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Out of Stock</p>
              <p className="text-2xl font-bold text-gray-900 mt-0.5">{stockSummary.outOfStock}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Search inventory by name, category, or SKU..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#F6550C] focus:border-transparent outline-none"
            />
          </div>

          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as any)}
            className="px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#F6550C] focus:border-transparent outline-none"
          >
            <option value="all">All Products</option>
            <option value="in">In Stock Only</option>
            <option value="low">Low Stock Only</option>
            <option value="out">Out of Stock Only</option>
          </select>
        </div>

        <div className="flex items-center gap-2 text-sm text-gray-600">
          <span className="whitespace-nowrap">Per page:</span>
          <select
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
            className="px-2.5 py-1.5 border border-gray-200 rounded-lg bg-white font-medium text-sm focus:ring-2 focus:ring-[#F6550C] focus:border-transparent outline-none"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={30}>30</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>
      </div>

      {loading && products.length > 0 && (
        <div className="w-full h-1 bg-orange-100 overflow-hidden rounded-full">
          <div className="h-full bg-[#F6550C] animate-pulse"></div>
        </div>
      )}

      {loading && products.length === 0 ? (
        <div className="bg-white p-12 rounded-xl shadow-sm border border-gray-100 text-center">
          <div className="animate-spin w-8 h-8 border-3 border-[#F6550C] border-t-transparent rounded-full mx-auto mb-3" />
          <p className="text-gray-500 text-sm">Loading inventory items...</p>
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white p-12 rounded-xl shadow-sm border border-gray-100 text-center">
          <Package className="mx-auto text-gray-300 mb-3" size={48} />
          <h3 className="text-lg font-semibold text-gray-800 mb-1">No products found</h3>
          <p className="text-sm text-gray-500">
            {searchInput || stockFilter !== "all"
              ? "Try clearing filters or search terms to view all inventory."
              : "Start by adding products to your store catalog."}
          </p>
        </div>
      ) : (
        <>
          <div className="hidden md:block bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-100">
                <thead className="bg-gray-50/80">
                  <tr className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    <th className="px-6 py-3.5">Product</th>
                    <th className="px-6 py-3.5">Category / Brand</th>
                    <th className="px-6 py-3.5">Variants & Breakdown</th>
                    <th className="px-6 py-3.5">Total Stock</th>
                    <th className="px-6 py-3.5">Stock Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100 text-sm">
                  {products.map((product) => (
                    <tr key={product._id} className="hover:bg-orange-50/20 transition-colors">
                      <td className="px-6 py-4 align-top">
                        <div className="flex items-center gap-3">
                          <img
                            className="h-12 w-12 rounded-lg object-cover border border-gray-100 flex-shrink-0"
                            src={product.productImages?.[0] || "/placeholder-product.jpg"}
                            alt={product.name}
                          />
                          <div className="font-medium text-gray-900 max-w-xs line-clamp-2">
                            {product.name}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap align-top">
                        <div className="font-medium text-gray-900">{product.category || "Uncategorized"}</div>
                        <div className="text-xs text-gray-500">{product.brand || "No Brand"}</div>
                      </td>
                      <td className="px-6 py-4 align-top min-w-[240px]">
                        <div>
                          <button
                            onClick={() => toggleProductExpansion(product._id)}
                            className="flex items-center justify-between w-full p-2 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors border border-gray-100"
                          >
                            <span className="text-xs font-semibold text-gray-700">
                              {product.variants?.length || 0} Variant{(product.variants?.length || 0) === 1 ? "" : "s"}
                            </span>
                            {expandedProducts.has(product._id) ? (
                              <ChevronUp size={14} className="text-gray-500" />
                            ) : (
                              <ChevronDown size={14} className="text-gray-500" />
                            )}
                          </button>

                          {expandedProducts.has(product._id) && (
                            <div className="mt-2 space-y-2">
                              {product.variants?.length > 0 ? (
                                product.variants.map((variant, index) => (
                                  <div
                                    key={index}
                                    className="bg-white border border-gray-200 rounded-lg p-3 shadow-xs text-xs space-y-1"
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="font-semibold text-gray-800">
                                        {variant.innerSlug || variant.sku || `Variant #${index + 1}`}
                                      </span>
                                      <span
                                        className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                                          getStockStatus(variant.stock).color
                                        }`}
                                      >
                                        Stock: {variant.stock ?? 0}
                                      </span>
                                    </div>
                                    {variant.innerSubSlug && (
                                      <div className="text-gray-600">{variant.innerSubSlug}</div>
                                    )}
                                    {variant.size?.length > 0 && (
                                      <div className="text-gray-600">Size: {variant.size.join(", ")}</div>
                                    )}
                                    {variant.color?.length > 0 && (
                                      <div className="flex items-center gap-1 text-gray-600">
                                        <span>Color:</span>
                                        {renderColorDisplay(variant.color)}
                                      </div>
                                    )}
                                  </div>
                                ))
                              ) : (
                                <div className="bg-white border border-gray-200 rounded-lg p-2.5 text-xs">
                                  <div className="flex items-center justify-between">
                                    <span className="font-medium text-gray-700">Base Product</span>
                                    <span
                                      className={`px-2 py-0.5 rounded-full font-bold ${
                                        getStockStatus(product.stockQuantity).color
                                      }`}
                                    >
                                      Stock: {product.stockQuantity ?? 0}
                                    </span>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap align-top font-bold text-gray-900">
                        {product.totalStock}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap align-top">
                        <span
                          className={`inline-flex px-2.5 py-0.5 text-xs font-semibold rounded-full ${
                            getStockStatus(product.totalStock).color
                          }`}
                        >
                          {getStockStatus(product.totalStock).text}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap align-top text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => window.open(`/product/${product.urlSlug || product._id}`, "_blank")}
                            className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-orange-50 hover:text-[#F6550C] hover:border-[#F6550C] transition"
                            title="View Product on Storefront"
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            onClick={() => window.open(`/dashboard/seller/products/${product._id}`, "_blank")}
                            className="p-1.5 rounded-lg border border-blue-200 text-blue-600 hover:bg-blue-50 transition"
                            title="Edit Product & Stock"
                          >
                            <Edit size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="md:hidden space-y-4">
            {products.map((product) => (
              <div key={product._id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
                <div className="flex items-start gap-3 mb-3">
                  <img
                    className="w-16 h-16 rounded-lg object-cover flex-shrink-0 border border-gray-100"
                    src={product.productImages?.[0] || "/placeholder-product.jpg"}
                    alt={product.name}
                  />
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-gray-900 line-clamp-2">{product.name}</h3>
                    <p className="text-xs text-gray-500 mt-0.5">{product.category}</p>
                    <p className="text-xs text-gray-400">{product.brand}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between py-2 border-t border-b border-gray-100 mb-3 text-sm">
                  <span className="text-gray-600">Total Stock: <strong className="text-gray-900">{product.totalStock}</strong></span>
                  <span
                    className={`inline-flex px-2.5 py-0.5 text-xs font-semibold rounded-full ${
                      getStockStatus(product.totalStock).color
                    }`}
                  >
                    {getStockStatus(product.totalStock).text}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={() => toggleProductExpansion(product._id)}
                    className="flex-1 text-xs font-medium py-2 px-3 bg-gray-50 hover:bg-gray-100 rounded-lg flex items-center justify-center gap-1"
                  >
                    <span>{product.variants?.length || 0} Variants</span>
                    {expandedProducts.has(product._id) ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>

                  <button
                    onClick={() => window.open(`/dashboard/seller/products/${product._id}`, "_blank")}
                    className="px-3 py-2 bg-blue-50 text-blue-600 rounded-lg text-xs font-medium flex items-center gap-1"
                  >
                    <Edit size={14} /> Edit
                  </button>
                </div>

                {expandedProducts.has(product._id) && (
                  <div className="mt-3 space-y-2 border-t pt-3">
                    {product.variants?.length > 0 ? (
                      product.variants.map((variant, index) => (
                        <div key={index} className="bg-gray-50 rounded-lg p-2.5 text-xs space-y-1">
                          <div className="flex items-center justify-between font-semibold">
                            <span>{variant.innerSlug || variant.sku || `Variant #${index + 1}`}</span>
                            <span className={getStockStatus(variant.stock).color}>
                              Stock: {variant.stock}
                            </span>
                          </div>
                          {variant.size?.length > 0 && <div>Size: {variant.size.join(", ")}</div>}
                        </div>
                      ))
                    ) : (
                      <div className="bg-gray-50 rounded-lg p-2.5 text-xs flex justify-between">
                        <span>Base Product</span>
                        <span className={getStockStatus(product.stockQuantity).color}>
                          Stock: {product.stockQuantity}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3 text-sm text-gray-600">
                <span>
                  Showing <strong className="text-gray-900">{startIdx}</strong>–<strong className="text-gray-900">{endIdx}</strong> of{" "}
                  <strong className="text-gray-900">{totalProducts}</strong> products
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <button
                  onClick={() => handlePageChange(1)}
                  disabled={currentPage === 1}
                  className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-orange-50 hover:text-[#F6550C] hover:border-[#F6550C] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                  title="First Page"
                  aria-label="First Page"
                >
                  <ChevronsLeft size={16} />
                </button>

                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-orange-50 hover:text-[#F6550C] hover:border-[#F6550C] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                  title="Previous Page"
                  aria-label="Previous Page"
                >
                  <ChevronLeft size={16} />
                </button>

                {pageNumbers(currentPage, totalPages).map((p, i) =>
                  p === "…" ? (
                    <span
                      key={`ellipsis-${i}`}
                      className="w-9 h-9 flex items-center justify-center text-gray-400 font-bold select-none text-sm"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={p}
                      onClick={() => handlePageChange(p)}
                      aria-current={currentPage === p ? "page" : undefined}
                      className={`w-9 h-9 flex items-center justify-center rounded-lg text-sm font-semibold transition-all duration-150 ${
                        currentPage === p
                          ? "bg-[#F6550C] text-white shadow-sm border border-[#F6550C]"
                          : "border border-gray-200 text-gray-700 hover:bg-orange-50 hover:text-[#F6550C] hover:border-[#F6550C]"
                      }`}
                    >
                      {p}
                    </button>
                  )
                )}

                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-orange-50 hover:text-[#F6550C] hover:border-[#F6550C] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                  title="Next Page"
                  aria-label="Next Page"
                >
                  <ChevronRight size={16} />
                </button>

                <button
                  onClick={() => handlePageChange(totalPages)}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-orange-50 hover:text-[#F6550C] hover:border-[#F6550C] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                  title="Last Page"
                  aria-label="Last Page"
                >
                  <ChevronsRight size={16} />
                </button>
              </div>

              {totalPages > 5 && (
                <form onSubmit={handleJumpPage} className="flex items-center gap-2 text-sm">
                  <span className="text-gray-500 text-xs whitespace-nowrap">Go to:</span>
                  <input
                    type="number"
                    min={1}
                    max={totalPages}
                    value={jumpPageInput}
                    onChange={(e) => setJumpPageInput(e.target.value)}
                    placeholder={`${currentPage}`}
                    className="w-14 px-2 py-1 text-center border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-[#F6550C] focus:border-transparent outline-none"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1 bg-gray-100 hover:bg-[#F6550C] hover:text-white text-gray-700 rounded-lg text-xs font-semibold transition-colors"
                  >
                    Go
                  </button>
                </form>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function ProtectedInventoryPage() {
  return (
    <WithAuth requiredRoles={["seller"]}>
      <SellerInventoryView />
    </WithAuth>
  );
}