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
import Image from "next/image";
import ConfirmationModal from "@/app/(commonLayout)/components/ConfirmationModal/ConfirmationModal";
import ProductManagementSkeleton from "../components/skeleton/ProductManagementSkeleton";

const AdminProductPage = () => {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const [page, setPage] = useState<number>(() => getUrlNumberParam("page", 1));
  const [limit] = useState<number>(30);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalProducts, setTotalProducts] = useState<number>(0);

  const [selectedCategory, setSelectedCategory] = useState<string>(() => getUrlParam("category", ""));
  const [categories, setCategories] = useState<any[]>([]);

  const [selectedSeller, setSelectedSeller] = useState<string>(() => getUrlParam("seller", ""));
  const [sellers, setSellers] = useState<any[]>([]);

  const [minPrice, setMinPrice] = useState<number | "">(() => {
    const val = getUrlParam("minPrice", "");
    return val !== "" ? Number(val) || "" : "";
  });
  const [maxPrice, setMaxPrice] = useState<number | "">(() => {
    const val = getUrlParam("maxPrice", "");
    return val !== "" ? Number(val) || "" : "";
  });
  const [searchQuery, setSearchQuery] = useState<string>(() => getUrlParam("search", ""));

  const [deleteProductId, setDeleteProductId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const fetchFilters = async () => {
      try {
        const [categoryRes, sellerRes] = await Promise.all([
          axios.get(`${process.env.NEXT_PUBLIC_API_URL}/category`),
          axios.get(`${process.env.NEXT_PUBLIC_API_URL}/seller/all-sellers`)
        ]);

        if (categoryRes.data?.data) {
          setCategories(categoryRes.data.data);
        }
        if (sellerRes.data?.data) {
          setSellers(sellerRes.data.data);
        }
      } catch (error) {
        console.error("Error fetching filters:", error);
      }
    };
    fetchFilters();
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = {
        page,
        limit,
        searchTerm: searchQuery || undefined,
        category: selectedCategory || undefined,
        seller: selectedSeller || undefined,
        minPrice: minPrice || undefined,
        maxPrice: maxPrice || undefined,
      };

      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/product`,
        { params }
      );

      const responseData = response.data;
      if (responseData.success) {
        setProducts(responseData.data);
        setTotalPages(responseData.meta?.totalPage || 1);
        setTotalProducts(responseData.meta?.total || 0);
      }
    } catch (error) {
      toast.error("Error fetching products!");
    } finally {
      setLoading(false);
    }
  }, [page, limit, searchQuery, selectedCategory, selectedSeller, minPrice, maxPrice]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const isInitialMount = useRef(true);

  // Sync state changes with URL query parameters so refresh keeps all filters
  useEffect(() => {
    updateUrlParams(
      {
        page,
        category: selectedCategory,
        seller: selectedSeller,
        minPrice: minPrice === "" ? null : minPrice,
        maxPrice: maxPrice === "" ? null : maxPrice,
        search: searchQuery,
      },
      {
        page: 1,
        category: "",
        seller: "",
        minPrice: null,
        maxPrice: null,
        search: "",
      }
    );
  }, [page, selectedCategory, selectedSeller, minPrice, maxPrice, searchQuery]);

  // Reset to page 1 on filter changes, except on initial mount
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    setPage(1);
  }, [searchQuery, selectedCategory, selectedSeller, minPrice, maxPrice]);

  const handleDeleteClick = (productId: string) => {
    setDeleteProductId(productId);
    setIsModalOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteProductId) return;

    try {
      await axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/product/status/${deleteProductId}`,
        { status: "inactive" },
        {
          withCredentials: true,
        }
      );

      setProducts((prevProducts) =>
        prevProducts.map((product) =>
          product._id === deleteProductId
            ? { ...product, status: "inactive" }
            : product
        )
      );

      toast.success("Product status updated to inactive!");
    } catch (error) {
      toast.error("Error updating product status!");
    } finally {
      setIsModalOpen(false);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (loading && page === 1 && products.length === 0) {
    return <ProductManagementSkeleton />;
  }

  return (
    <div className="w-full p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
          Product Management
        </h1>
        <Link
          href="/dashboard/admin/products/add"
          className="inline-flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg font-semibold"
        >
          + Add Product
        </Link>
      </div>

      <ConfirmationModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onConfirm={handleDelete}
        message="Are you sure you want to delete this product?"
      />

      <div className="mb-6 bg-white p-4 rounded-lg shadow-sm border border-gray-100">
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div className="flex gap-3 flex-wrap w-full">
            <input
              type="text"
              placeholder="Search by name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="px-4 py-2 border rounded-lg w-full sm:w-64 focus:ring-2 focus:ring-blue-500 outline-none"
            />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-4 py-2 border rounded-lg w-full sm:w-auto focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value="">All Categories</option>
              {categories.map((cat: any) => (
                <option key={cat._id || cat.name} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
            <select
              value={selectedSeller}
              onChange={(e) => setSelectedSeller(e.target.value)}
              className="px-4 py-2 border rounded-lg w-full sm:w-auto focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value="">All Sellers</option>
              {sellers.map((seller: any) => (
                <option key={seller._id} value={seller.brand?.name}>
                  {seller.brand?.name}
                </option>
              ))}
            </select>
            <div className="flex gap-2 items-center">
              <input
                type="number"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value ? Number(e.target.value) : "")}
                className="px-3 py-2 border rounded-lg w-20 sm:w-24 focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <span className="text-gray-400">-</span>
              <input
                type="number"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value ? Number(e.target.value) : "")}
                className="px-3 py-2 border rounded-lg w-20 sm:w-24 focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {loading && products.length > 0 && (
        <div className="w-full h-1 bg-blue-100 overflow-hidden mb-4 rounded-full">
          <div className="h-full bg-blue-500 animate-progress"></div>
        </div>
      )}

      <div className="block lg:hidden space-y-3 sm:space-y-4">
        {products.length === 0 && !loading ? (
          <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100 text-center">
            <p className="text-gray-500">No products found</p>
          </div>
        ) : (
          products.map((product) => (
            <div key={product._id} className="bg-white rounded-xl shadow-md p-4 sm:p-5 border border-gray-100 hover:shadow-lg transition-shadow">
              <div className="h-48 relative mb-4 rounded-lg overflow-hidden bg-gray-50 border border-gray-100">
                {product.productImages && product.productImages[0] ? (
                  <Image
                    src={product.productImages[0]}
                    alt={product.name}
                    fill
                    className="object-contain"
                  />
                ) : (
                  <div className="flex items-center justify-center w-full h-full text-xs text-gray-400">
                    No Image
                  </div>
                )}
              </div>
              <div className="flex flex-col xs:flex-row xs:justify-between xs:items-start gap-2 xs:gap-0 mb-3">
                <Link
                  href={`/product/${product.urlSlug || product._id}`}
                  className="hover:underline text-gray-800"
                >
                  <h3 className="font-semibold text-gray-900 text-base sm:text-lg break-words">{product.name}</h3>
                  {typeof product.averageRating === "number" && (
                    <div className="flex items-center gap-1 text-yellow-500 font-semibold text-sm">
                      <span>⭐ {product.averageRating.toFixed(1)}</span>
                      <span className="text-gray-500 font-normal">
                        ({product.totalReviews ?? 0})
                      </span>
                    </div>
                  )}
                </Link>
                <span className={`px-2 sm:px-3 py-1 text-xs font-medium rounded-full whitespace-nowrap self-start ${product.status === "active" ? "bg-green-100 text-green-700" :
                  product.status === "inactive" ? "bg-red-100 text-red-700" :
                    "bg-yellow-100 text-yellow-700"
                  }`}>
                  {product.status === "active" ? "✅ Active" :
                    product.status === "inactive" ? "❌ Inactive" :
                      "📝 Draft"}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 mb-4 text-sm">
                <div>
                  <span className="text-gray-500">Price:</span>
                  <span className="ml-1 font-medium">₹{product.price}</span>
                </div>
                <div>
                  <span className="text-gray-500">Stock:</span>
                  <span className="ml-1 font-medium">{product.stockQuantity}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-gray-500">Category:</span>
                  <span className="ml-1 font-medium">{product.category}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-gray-500">Seller:</span>
                  <span className="ml-1 font-medium text-xs break-all">{product.sellerEmail || 'N/A'}</span>
                </div>
              </div>
              <div className="flex flex-col xs:flex-row gap-2 xs:gap-3">
                <button
                  onClick={() => router.push(`/dashboard/admin/products/${product._id}`)}
                  className="flex-1 bg-blue-600 text-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-1.5 sm:gap-2"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDeleteClick(product._id)}
                  className="flex-1 bg-red-600 text-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-medium hover:bg-red-700 transition-colors flex items-center justify-center gap-1.5 sm:gap-2"
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="hidden lg:block bg-white shadow-md rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full table-auto">
            <thead>
              <tr className="bg-gray-100">
                <th className="py-3 px-4 text-left text-sm font-semibold text-gray-600 w-20">
                  Image
                </th>
                <th className="py-3 px-4 text-left text-sm font-semibold text-gray-600">
                  Name
                </th>
                <th className="py-3 px-4 text-left text-sm font-semibold text-gray-600">
                  Price
                </th>
                <th className="py-3 px-4 text-left text-sm font-semibold text-gray-600">
                  Category
                </th>
                <th className="py-3 px-4 text-left text-sm font-semibold text-gray-600">
                  Stock Quantity
                </th>
                <th className="py-3 px-4 text-left text-sm font-semibold text-gray-600">
                  Seller
                </th>
                <th className="py-3 px-4 text-left text-sm font-semibold text-gray-600">
                  Status
                </th>
                <th className="py-3 px-4 text-left text-sm font-semibold text-gray-600">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {products.length === 0 && !loading ? (
                <tr>
                  <td colSpan={8} className="py-8 px-4 text-center text-gray-500">
                    No products found
                  </td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr key={product._id} className="border-b hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm text-gray-800">
                      <div className="w-12 h-12 relative rounded-md overflow-hidden bg-gray-50 border">
                        {product.productImages && product.productImages[0] ? (
                          <Image
                            src={product.productImages[0]}
                            alt={product.name}
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[10px] text-gray-400">
                            No Img
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-800">
                      <Link
                        href={`/product/${product.urlSlug || product._id}`}
                        className="block hover:underline text-gray-800"
                      >
                        <div className="text-sm py-3 px-4 pl-0">
                          {product.name}
                          {typeof product.averageRating === "number" && (
                            <div className="flex items-center gap-1 text-yellow-500 font-semibold">
                              <span>⭐ {product.averageRating.toFixed(1)}</span>
                              <span className="text-gray-500 font-normal">
                                ({product.totalReviews ?? 0})
                              </span>
                            </div>
                          )}
                        </div>
                      </Link>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-800">
                      ₹{product.price}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-800">
                      {product.category}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-800">
                      {product.stockQuantity}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-800">
                      {product.sellerEmail || 'N/A'}
                    </td>
                    <td
                      className={`py-3 px-4 text-sm 
                      ${product.status === "active" ? "text-green-600" : ""}
                      ${product.status === "inactive" ? "text-red-600" : ""}
                      ${product.status === "draft" ? "text-yellow-600" : ""}
                    `}
                    >
                      {product.status}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      <div className="flex justify-start gap-2">
                        <button
                          onClick={() =>
                            router.push(`/dashboard/admin/products/${product._id}`)
                          }
                          className="text-blue-500 hover:text-blue-700 py-1 px-3 rounded-md border border-blue-500 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteClick(product._id)}
                          className="text-red-500 hover:text-red-700 py-1 px-3 rounded-md border border-red-500 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-opacity-50"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {totalPages > 1 && (
        <div className="w-full flex flex-col md:flex-row justify-between items-center bg-white p-5 rounded-2xl border border-gray-100 shadow-sm mt-8 gap-4">
          <div className="text-sm font-medium text-gray-500">
            Showing page <span className="text-gray-900 font-bold">{page}</span> of <span className="text-gray-900 font-bold">{totalPages}</span>
            <span className="ml-1">({totalProducts} items)</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handlePageChange(Math.max(page - 1, 1))}
              disabled={page === 1}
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
                  (pageNum >= page - 1 && pageNum <= page + 1)
                ) {
                  return (
                    <button
                      key={pageNum}
                      onClick={() => handlePageChange(pageNum)}
                      className={`w-10 h-10 flex items-center justify-center rounded-xl text-sm font-bold transition-all duration-300 ${page === pageNum
                          ? "bg-[#F6550C] text-white shadow-[#F6550C]/30 shadow-lg scale-105"
                          : "text-gray-500 hover:bg-white hover:text-[#F6550C] hover:shadow-sm"
                        }`}
                    >
                      {pageNum}
                    </button>
                  );
                } else if (
                  pageNum === page - 2 ||
                  pageNum === page + 2
                ) {
                  return <span key={pageNum} className="w-10 h-10 flex items-center justify-center text-gray-300 font-bold tracking-widest">...</span>;
                }
                return null;
              })}
            </div>

            <button
              onClick={() => handlePageChange(Math.min(page + 1, totalPages))}
              disabled={page === totalPages}
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-white border border-gray-200 text-gray-600 hover:bg-[#F6550C] hover:text-white hover:border-[#F6550C] disabled:opacity-40 disabled:hover:bg-white disabled:hover:text-gray-600 transition-all duration-300 shadow-sm"
              aria-label="Next Page"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" /></svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <AdminProductPage />
    </WithAuth>
  );
}
