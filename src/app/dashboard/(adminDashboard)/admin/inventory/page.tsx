"use client";

import WithAuth from "@/lib/utils/withAuth";
import { useEffect, useState, useRef } from "react";
import Axios from "axios";
import { getUrlParam, getUrlNumberParam, updateUrlParams } from "@/lib/utils/urlParams";
import { FaBox, FaExclamationTriangle, FaSearch, FaDownload, FaChevronDown, FaChevronUp, FaEye, FaEdit } from "react-icons/fa";
import { useAppSelector } from "@/app/lib/redux/hook";
import Skeleton from "react-loading-skeleton";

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
  productImages?: string[];
  category: string;
  brand?: string;
  variants?: ProductVariant[];
  stock: number;
  stockQuantity?: number;
  totalStock: number;
  price: number;
  sellerEmail?: string;
  sku?: string;
}

const InventoryManagement = () => {
  const auth = useAppSelector((state: { auth: any }) => state.auth);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [expandedProducts, setExpandedProducts] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [stats, setStats] = useState({ total: 0, inStock: 0, lowStock: 0, outOfStock: 0 });

  const [searchTerm, setSearchTerm] = useState(() => getUrlParam("search", ""));
  const [stockFilter, setStockFilter] = useState(() => getUrlParam("stock", "all"));
  const [categoryFilter, setCategoryFilter] = useState(() => getUrlParam("category", "all"));
  const [sellerFilter, setSellerFilter] = useState(() => getUrlParam("seller", "all"));

  const [currentPage, setCurrentPage] = useState(() => getUrlNumberParam("page", 1));
  const [totalPages, setTotalPages] = useState(1);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const itemsPerPage = 30;

  const [categories, setCategories] = useState<string[]>([]);
  const [sellers, setSellers] = useState<string[]>([]);

  useEffect(() => {
    if (!auth?.isInitialized) return;
    if (auth?.user?.role !== "admin") {
      setError("You are not authorized to view this page.");
      return;
    }

    Axios.get(`${process.env.NEXT_PUBLIC_API_URL}/product/inventory-stats`, {
      withCredentials: true,
    }).then(res => {
      const d = res.data.data;
      setStats({ total: d.total, inStock: d.inStock, lowStock: d.lowStock, outOfStock: d.outOfStock });
      setCategories(d.categories || []);
      setSellers(d.sellers || []);
    }).catch(() => setError("Failed to fetch inventory stats."));
  }, [auth?.isInitialized, auth?.user?.role]);

  useEffect(() => {
    if (!auth?.isInitialized) return;
    if (auth?.user?.role !== "admin") { setError("You are not authorized to view this page."); return; }

    const params = new URLSearchParams({
      page: String(currentPage),
      limit: String(itemsPerPage),
    });
    if (searchTerm) params.set("searchTerm", searchTerm);
    if (categoryFilter !== "all") params.set("category", categoryFilter);

    setLoading(true);
    Axios.get(`${process.env.NEXT_PUBLIC_API_URL}/product?${params.toString()}`, {
      withCredentials: true,
    }).then(res => {
      const products = res.data.data || [];
      const meta = res.data.meta || {};
      const productsWithStock = products.map((product: any) => ({
        ...product,
        totalStock: product.variants?.reduce((acc: number, variant: ProductVariant) =>
          acc + (variant.stock || 0), 0) || product.stock || product.stockQuantity || 0,
      }));
      setAllProducts(productsWithStock);
      setFilteredProducts(productsWithStock);
      setTotalFiltered(meta.total || products.length);
      setTotalPages(meta.totalPage || Math.ceil((meta.total || products.length) / itemsPerPage));
      setLoading(false);
    }).catch(() => {
      setError("Failed to fetch products. Please try again.");
      setLoading(false);
    });
  }, [auth?.user?.role, currentPage, searchTerm, categoryFilter]);

  const isInitialMount = useRef(true);

  // Sync state changes with URL query parameters so refresh keeps all filters
  useEffect(() => {
    updateUrlParams(
      {
        search: searchTerm,
        stock: stockFilter,
        category: categoryFilter,
        seller: sellerFilter,
        page: currentPage,
      },
      {
        search: "",
        stock: "all",
        category: "all",
        seller: "all",
        page: 1,
      }
    );
  }, [searchTerm, stockFilter, categoryFilter, sellerFilter, currentPage]);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    setCurrentPage(1);
  }, [searchTerm, categoryFilter, stockFilter, sellerFilter]);

  const currentProducts = filteredProducts.filter(product => {
    if (stockFilter === "in-stock" && product.totalStock <= 5) return false;
    if (stockFilter === "low-stock" && !(product.totalStock > 0 && product.totalStock <= 5)) return false;
    if (stockFilter === "out-of-stock" && product.totalStock !== 0) return false;
    if (sellerFilter !== "all" && product.sellerEmail !== sellerFilter) return false;
    return true;
  });

  const indexOfFirstItem = (currentPage - 1) * itemsPerPage;
  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

  const toggleProductExpansion = (productId: string) => {
    setExpandedProducts(prev => {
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
            ></div>
          </div>
        ))}
      </div>
    );
  };

  const getStockStatus = (stock: number) => {
    if (stock === 0) return { text: "Out of Stock", color: "bg-red-100 text-red-800" };
    if (stock <= 5) return { text: "Low Stock", color: "bg-yellow-100 text-yellow-800" };
    return { text: "In Stock", color: "bg-green-100 text-green-800" };
  };

  const exportToCSV = () => {
    const headers = ["Product Name", "Category", "Brand", "Total Stock", "Variants Count", "Price", "Seller", "Status"];
    const csvContent = [
      headers.join(","),
      ...filteredProducts.map(product => [
        `"${product.name}"`,
        product.category || "N/A",
        product.brand || "N/A",
        product.totalStock,
        product.variants ? product.variants.length : 0,
        product.price,
        product.sellerEmail || "Admin",
        product.totalStock === 0 ? "Out of Stock" : product.totalStock <= 5 ? "Low Stock" : "In Stock"
      ].join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `inventory-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="w-full p-4 sm:p-6">
        <h1 className="text-3xl sm:text-4xl font-bold text-center text-gray-800 mb-8 sm:mb-10">
          Inventory Management
        </h1>
        <div className="bg-white p-6 rounded-xl shadow-md border">
          <Skeleton style={{ height: 40, width: 300 }} className="mb-4" />
          <Skeleton style={{ height: 200 }} />
        </div>
      </div>
    );
  }

  if (error) return <p className="text-center text-red-500 mt-10">{error}</p>;

  const outOfStockCount = stats.outOfStock;
  const lowStockCount = stats.lowStock;
  const inStockCount = stats.inStock;

  return (
    <div className="w-full p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 gap-4">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-800">
          📦 Inventory Management
        </h1>
        <button
          onClick={exportToCSV}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition w-full sm:w-auto"
        >
          <FaDownload />
          Export CSV
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 mb-6">
        <div className="bg-white p-3 sm:p-6 rounded-xl shadow-md border">
          <div className="flex items-center gap-2 sm:gap-3 mb-2">
            <FaBox className="text-lg sm:text-2xl text-purple-600" />
            <h3 className="text-xs sm:text-lg font-semibold text-gray-700">Total Products</h3>
          </div>
          <p className="text-xl sm:text-3xl font-bold text-purple-600">{stats.total}</p>
        </div>
        
        <div className="bg-white p-3 sm:p-6 rounded-xl shadow-md border">
          <div className="flex items-center gap-2 sm:gap-3 mb-2">
            <FaBox className="text-lg sm:text-2xl text-green-600" />
            <h3 className="text-xs sm:text-lg font-semibold text-gray-700">In Stock</h3>
          </div>
          <p className="text-xl sm:text-3xl font-bold text-green-600">{inStockCount}</p>
        </div>
        
        <div className="bg-white p-3 sm:p-6 rounded-xl shadow-md border">
          <div className="flex items-center gap-2 sm:gap-3 mb-2">
            <FaExclamationTriangle className="text-lg sm:text-2xl text-accent-orange-dark" />
            <h3 className="text-xs sm:text-lg font-semibold text-gray-700">Low Stock</h3>
          </div>
          <p className="text-xl sm:text-3xl font-bold text-accent-orange-dark">{lowStockCount}</p>
        </div>
        
        <div className="bg-white p-3 sm:p-6 rounded-xl shadow-md border">
          <div className="flex items-center gap-2 sm:gap-3 mb-2">
            <FaExclamationTriangle className="text-lg sm:text-2xl text-red-600" />
            <h3 className="text-xs sm:text-lg font-semibold text-gray-700">Out of Stock</h3>
          </div>
          <p className="text-xl sm:text-3xl font-bold text-red-600">{outOfStockCount}</p>
        </div>
      </div>

      <div className="bg-white p-4 sm:p-6 rounded-xl shadow-md border mb-6">
        <div className="space-y-4">
          <div className="relative">
            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value)}
              className="px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            >
              <option value="all">All Stock</option>
              <option value="in-stock">In Stock</option>
              <option value="low-stock">Low Stock</option>
              <option value="out-of-stock">Out of Stock</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            >
              <option value="all">All Categories</option>
              {categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>

            <select
              value={sellerFilter}
              onChange={(e) => setSellerFilter(e.target.value)}
              className="px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            >
              <option value="all">All Sellers</option>
              {sellers.map(seller => (
                <option key={seller} value={seller}>{seller}</option>
              ))}
            </select>

            <button
              onClick={() => {
                setSearchTerm("");
                setStockFilter("all");
                setCategoryFilter("all");
                setSellerFilter("all");
              }}
              className="px-3 py-3 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition text-sm font-medium"
            >
              Clear
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-md border overflow-hidden">
        <div className="p-6 border-b">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-700">
              Products ({totalFiltered})
            </h2>
            <div className="flex gap-2">
              <span className="px-3 py-1 bg-red-100 text-red-800 rounded text-sm">
                Out of Stock: {currentProducts.filter(p => p.totalStock === 0).length}
              </span>
              <span className="px-3 py-1 bg-orange-100 text-orange-800 rounded text-sm">
                Low Stock: {currentProducts.filter(p => p.totalStock > 0 && p.totalStock <= 5).length}
              </span>
              <span className="px-3 py-1 bg-green-100 text-green-800 rounded text-sm">
                In Stock: {currentProducts.filter(p => p.totalStock > 5).length}
              </span>
            </div>
          </div>
        </div>
        
        <div className="hidden md:block overflow-x-auto">
          <table className="table-auto w-full text-left">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Category/Brand</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Variants</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Total Stock</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {currentProducts.map((product: Product) => (
                <tr key={product._id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap align-top">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-12 w-12">
                        <img
                          className="h-12 w-12 rounded-lg object-cover"
                          src={product.productImages?.[0] || "/placeholder-product.jpg"}
                          alt={product.name}
                        />
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{product.name}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap align-top">
                    <div className="text-sm text-gray-900">{product.category}</div>
                    <div className="text-sm text-gray-500">{product.brand || 'N/A'}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div>
                      <button
                        onClick={() => toggleProductExpansion(product._id)}
                        className="flex items-center gap-2 w-full text-left p-2 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                      >
                        <span className="text-sm font-medium text-gray-800">
                          {product.variants?.length ?? 0} Variants
                        </span>
                        {expandedProducts.has(product._id) ? (
                          <FaChevronUp className="text-gray-500" />
                        ) : (
                          <FaChevronDown className="text-gray-500" />
                        )}
                      </button>
                      
                      {expandedProducts.has(product._id) && (
                        <div className="mt-2 space-y-2">
                          {(product.variants?.length ?? 0) > 0 ? (
                            product.variants!.map((variant, variantIndex) => (
                              <div key={variantIndex} className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm">
                                <div className="flex items-center justify-between mb-2">
                                  <div className="text-sm font-medium text-gray-800">
                                    {variant.innerSlug || "N/A"}
                                  </div>
                                  <div className={`px-3 py-1 rounded-full text-xs font-semibold ${getStockStatus(variant.stock).color}`}>
                                    Stock: {variant.stock}
                                  </div>
                                </div>
                                <div className="text-sm text-gray-600 mb-2">
                                  {variant.innerSubSlug || "N/A"}
                                </div>
                                <div className="text-sm text-gray-600 mb-2">
                                  Size: {variant.size?.join(", ") || "N/A"}
                                </div>
                                <div className="flex items-center gap-2 text-sm text-gray-600">
                                  <span>Color:</span>
                                  {variant.color?.length > 0 ? renderColorDisplay(variant.color) : "N/A"}
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm">
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-gray-800">Base Product</span>
                                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStockStatus(product.stock).color}`}>
                                  Stock: {product.stock}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      product.totalStock === 0 ? 'bg-red-100 text-red-800' : 
                      product.totalStock <= 2 ? 'bg-red-100 text-red-800' : 
                      product.totalStock <= 5 ? 'bg-yellow-100 text-yellow-800' :
                      'bg-green-100 text-green-800'
                    }`}>
                      {product.totalStock} units
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      product.totalStock === 0 ? 'bg-red-100 text-red-800' : 
                      product.totalStock <= 5 ? 'bg-yellow-100 text-yellow-800' :
                      'bg-green-100 text-green-800'
                    }`}>
                      {product.totalStock === 0 ? 'Out of Stock' : 
                       product.totalStock <= 5 ? 'Low Stock' : 'In Stock'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div className="flex items-center gap-3">
                      <button className="text-blue-600 hover:text-blue-800" title="View Product">
                        <FaEye size={16} />
                      </button>
                      <button className="text-green-600 hover:text-green-800" title="Edit Product">
                        <FaEdit size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="md:hidden space-y-4">
          {currentProducts.map((product: Product) => (
            <div key={product._id} className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
              <div className="flex items-start space-x-3 mb-3">
                <img
                  className="w-16 h-16 rounded-lg object-cover flex-shrink-0"
                  src={product.productImages?.[0] || "/placeholder-product.jpg"}
                  alt={product.name}
                />
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-medium text-gray-900 mb-1">{product.name}</h3>
                  <p className="text-xs text-gray-600">{product.category}</p>
                  <p className="text-xs text-gray-500">{product.brand || 'N/A'}</p>
                </div>
                <div className="flex space-x-2">
                  <button className="text-blue-600 hover:text-blue-800" title="View Product">
                    <FaEye size={16} />
                  </button>
                  <button className="text-green-600 hover:text-green-800" title="Edit Product">
                    <FaEdit size={16} />
                  </button>
                </div>
              </div>
              
              <div className="flex items-center justify-between mb-3">
                <div className="text-sm font-medium text-gray-900">
                  Stock: {product.totalStock} units
                </div>
                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                  product.totalStock === 0 ? 'bg-red-100 text-red-800' : 
                  product.totalStock <= 5 ? 'bg-yellow-100 text-yellow-800' :
                  'bg-green-100 text-green-800'
                }`}>
                  {product.totalStock === 0 ? 'Out of Stock' : 
                   product.totalStock <= 5 ? 'Low Stock' : 'In Stock'}
                </span>
              </div>

              <button
                onClick={() => toggleProductExpansion(product._id)}
                className="flex items-center justify-between w-full p-2 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <span className="text-sm font-medium text-gray-800">
                  {product.variants?.length ?? 0} Variants
                </span>
                {expandedProducts.has(product._id) ? (
                  <FaChevronUp className="text-gray-500" />
                ) : (
                  <FaChevronDown className="text-gray-500" />
                )}
              </button>
              
              {expandedProducts.has(product._id) && (
                <div className="mt-3 space-y-2">
                  {(product.variants?.length ?? 0) > 0 ? (
                    product.variants!.map((variant, variantIndex) => (
                      <div key={variantIndex} className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                        <div className="flex items-center justify-between mb-2">
                          <div className="text-sm font-medium text-gray-800">
                            {variant.innerSlug || "N/A"}
                          </div>
                          <div className={`px-2 py-1 rounded-full text-xs font-semibold ${getStockStatus(variant.stock).color}`}>
                            {variant.stock}
                          </div>
                        </div>
                        <div className="text-xs text-gray-600 mb-1">
                          {variant.innerSubSlug || "N/A"}
                        </div>
                        <div className="text-xs text-gray-600 mb-1">
                          Size: {variant.size?.join(", ") || "N/A"}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-600">
                          <span>Color:</span>
                          {variant.color?.length > 0 ? renderColorDisplay(variant.color) : "N/A"}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-800">Base Product</span>
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStockStatus(product.stock).color}`}>
                          {product.stock}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {totalPages > 1 && (
          <div className="px-6 py-3 bg-gray-50 border-t">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-700">
                Showing {indexOfFirstItem + 1} to {Math.min(indexOfFirstItem + itemsPerPage, totalFiltered)} of {totalFiltered} results
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => paginate(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-3 py-1 text-sm bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const pageNumber = currentPage <= 3 ? i + 1 : currentPage - 2 + i;
                  if (pageNumber > totalPages) return null;
                  
                  return (
                    <button
                      key={pageNumber}
                      onClick={() => paginate(pageNumber)}
                      className={`px-3 py-1 text-sm border rounded-md ${
                        currentPage === pageNumber
                          ? 'bg-blue-500 text-white border-blue-500'
                          : 'bg-white border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {pageNumber}
                    </button>
                  );
                })}
                
                <button
                  onClick={() => paginate(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1 text-sm bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default function ProtectedInventoryPage() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <InventoryManagement />
    </WithAuth>
  );
}
