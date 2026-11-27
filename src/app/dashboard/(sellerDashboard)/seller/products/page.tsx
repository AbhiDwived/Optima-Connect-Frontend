"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { getUrlParam, getUrlNumberParam, updateUrlParams } from "@/lib/utils/urlParams";
import toast from "@/app/lib/toast";
import WithAuth from "@/lib/utils/withAuth";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import Link from "next/link";
import ConfirmationModal from "@/app/(commonLayout)/components/ConfirmationModal/ConfirmationModal";
import ProductTableSkeleton from "../components/skeletons/ProductTableSkeleton";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Search, Trash2, Edit } from "lucide-react";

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

const SellerProductPage = () => {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedCategory, setSelectedCategory] = useState<string>(() => getUrlParam("category", ""));
  const [categories, setCategories] = useState<string[]>([]);
  const [minPrice, setMinPrice] = useState<number | "">(() => {
    const val = getUrlParam("minPrice", "");
    return val !== "" ? Number(val) || "" : "";
  });
  const [maxPrice, setMaxPrice] = useState<number | "">(() => {
    const val = getUrlParam("maxPrice", "");
    return val !== "" ? Number(val) || "" : "";
  });
  const [searchInput, setSearchInput] = useState<string>(() => getUrlParam("search", ""));
  const [searchQuery, setSearchQuery] = useState<string>(() => getUrlParam("search", ""));
  const [deleteProductId, setDeleteProductId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState<number>(() => getUrlNumberParam("page", 1));
  const [limit, setLimit] = useState<number>(() => getUrlNumberParam("limit", 30));
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalProducts, setTotalProducts] = useState<number>(0);
  const [jumpPageInput, setJumpPageInput] = useState<string>("");
  const router = useRouter();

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
        category: selectedCategory,
        minPrice: minPrice === "" ? null : minPrice,
        maxPrice: maxPrice === "" ? null : maxPrice,
        page: currentPage,
        limit,
      },
      {
        search: "",
        category: "",
        minPrice: null,
        maxPrice: null,
        page: 1,
        limit: 30,
      }
    );
  }, [searchQuery, selectedCategory, minPrice, maxPrice, currentPage, limit]);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    setCurrentPage(1);
  }, [searchQuery, selectedCategory, minPrice, maxPrice, limit]);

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
            category: selectedCategory || undefined,
            minPrice: minPrice === "" ? undefined : minPrice,
            maxPrice: maxPrice === "" ? undefined : maxPrice,
          },
          withCredentials: true,
          headers: getAuthHeaders(),
        }
      );

      const result = response.data.data;
      const sellerProducts = result.products ?? [];

      setProducts(sellerProducts);
      setTotalPages(result.totalPages ?? 1);
      setTotalProducts(result.total ?? 0);
      setCategories(result.categories ?? []);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Error fetching products!");
      console.error("Fetch products error:", error?.response?.data || error);
    } finally {
      setLoading(false);
    }
  }, [user?.email, currentPage, limit, searchQuery, selectedCategory, minPrice, maxPrice]);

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
    } else {
      toast.error(`Please enter a page between 1 and ${totalPages}`);
    }
  };

  const handleDeleteClick = (productId: string) => {
    setDeleteProductId(productId);
    setIsModalOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteProductId) return;

    try {
      await axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/product/soft-delete/${deleteProductId}`,
        {},
        {
          withCredentials: true,
          headers: getAuthHeaders(),
        }
      );

      setProducts((prevProducts) =>
        prevProducts.filter((product) => product._id !== deleteProductId)
      );
      setTotalProducts((prev) => Math.max(0, prev - 1));
      toast.success("Product deleted successfully!");
    } catch (error) {
      toast.error("Error deleting product!");
    } finally {
      setIsModalOpen(false);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  if (loading && currentPage === 1 && products.length === 0 && !searchQuery && !selectedCategory) {
    return <ProductTableSkeleton />;
  }

  const startIdx = totalProducts === 0 ? 0 : (currentPage - 1) * limit + 1;
  const endIdx = Math.min(currentPage * limit, totalProducts);

  return (
    <div className="w-full p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            Product Management
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage your store catalog, pricing, and stock ({totalProducts} total products)
          </p>
        </div>
        <Link
          href="/dashboard/seller/addproduct"
          className="bg-gradient-to-r from-[#F6550C] to-orange-600 text-white px-4 py-2.5 rounded-lg flex items-center gap-2 hover:from-orange-600 hover:to-orange-700 transition-all duration-200 shadow-md hover:shadow-lg text-sm font-medium whitespace-nowrap"
        >
          Add New Product
        </Link>
      </div>

      <ConfirmationModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onConfirm={handleDelete}
        message="Are you sure you want to delete this product?"
      />

      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Search by name or SKU..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg w-full focus:ring-2 focus:ring-[#F6550C] focus:border-transparent outline-none"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#F6550C] focus:border-transparent outline-none"
          >
            <option value="">All Categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-2">
            <input
              type="number"
              placeholder="Min ₹"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value === "" ? "" : Number(e.target.value))}
              className="w-24 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#F6550C] focus:border-transparent outline-none"
            />
            <span className="text-gray-400 text-sm">-</span>
            <input
              type="number"
              placeholder="Max ₹"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value === "" ? "" : Number(e.target.value))}
              className="w-24 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#F6550C] focus:border-transparent outline-none"
            />
          </div>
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

      <div className="overflow-x-auto bg-white shadow-sm rounded-xl border border-gray-100">
        <table className="min-w-full table-auto">
          <thead>
            <tr className="bg-gray-50/80 border-b border-gray-100 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
              <th className="py-3.5 px-4">Product Name</th>
              <th className="py-3.5 px-4">Price</th>
              <th className="py-3.5 px-4">Category</th>
              <th className="py-3.5 px-4">Stock</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-sm">
            {products.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 px-4 text-center text-gray-500">
                  <div className="max-w-sm mx-auto">
                    <p className="text-base font-medium text-gray-700 mb-1">No products found</p>
                    <p className="text-xs text-gray-400">Try adjusting your filters or search terms.</p>
                  </div>
                </td>
              </tr>
            ) : (
              products.map((product) => (
                <tr key={product._id} className="hover:bg-orange-50/30 transition-colors">
                  <td className="py-3 px-4">
                    <Link
                      href={`/product/${product.urlSlug || product._id}`}
                      className="block hover:text-[#F6550C] font-medium text-gray-900 transition-colors"
                    >
                      <div>{product.name}</div>
                      {typeof product.averageRating === "number" && product.averageRating > 0 && (
                        <div className="flex items-center gap-1 text-xs text-yellow-600 mt-0.5">
                          <span>⭐ {product.averageRating.toFixed(1)}</span>
                          <span className="text-gray-400">({product.totalReviews ?? 0})</span>
                        </div>
                      )}
                    </Link>
                  </td>
                  <td className="py-3 px-4 font-semibold text-gray-800">
                    ₹{Math.round(product.price * 1000) / 1000}
                  </td>
                  <td className="py-3 px-4 text-gray-600">
                    <span className="inline-block bg-gray-100 text-gray-700 px-2.5 py-0.5 rounded-full text-xs font-medium">
                      {product.category || "Uncategorized"}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-gray-600 font-medium">
                    <span className={product.stockQuantity < 5 ? "text-red-600 font-semibold" : ""}>
                      {product.stockQuantity ?? 0}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wide
                        ${product.status === "active" ? "bg-green-50 text-green-700 border border-green-200" : ""}
                        ${product.status === "inactive" ? "bg-red-50 text-red-700 border border-red-200" : ""}
                        ${product.status === "draft" ? "bg-yellow-50 text-yellow-700 border border-yellow-200" : ""}
                      `}
                    >
                      {product.status}
                    </span>
                  </td>

                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => router.push(`/dashboard/seller/products/${product._id}`)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-blue-200 text-blue-600 hover:bg-blue-50 text-xs font-medium transition"
                        title="Edit Product"
                      >
                        <Edit size={14} />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => handleDeleteClick(product._id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-medium transition"
                        title="Delete Product"
                      >
                        <Trash2 size={14} />
                        <span>Delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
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
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["seller"]}>
      <SellerProductPage />
    </WithAuth>
  );
}
