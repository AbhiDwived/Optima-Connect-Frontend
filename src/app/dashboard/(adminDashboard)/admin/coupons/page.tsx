"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import axios from "axios";
import { getUrlParam, updateUrlParams } from "@/lib/utils/urlParams";
import Image from "next/image";
import {
  Plus,
  Edit,
  Trash2,
  Percent,
  Search,
  Check,
  Copy,
  Calendar,
  Sparkles,
  Tag,
  AlertCircle,
  Clock,
  ChevronDown,
  Globe,
  Store,
  RefreshCw,
  X,
  TrendingUp,
  CheckCircle2,
  XCircle,
  Package,
} from "lucide-react";
import { FaTicketAlt, FaBoxes } from "react-icons/fa";
import { formatDateTime } from "@/lib/utils/date";
import toast from "@/app/lib/toast";
import CouponStatsCards from "./components/CouponStatsCards";
import CouponModal from "./components/CouponModal";

interface Product {
  _id: string;
  name: string;
  price: number;
  productImages?: string[];
  sellerName?: string;
  sellerEmail?: string;
  sku?: string;
  category?: string;
}

interface SellerInfo {
  _id: string;
  name?: string;
  email?: string;
  role?: string;
}

interface Coupon {
  _id: string;
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  productId?: Product | null;
  sellerId?: SellerInfo | string | null;
  isActive: boolean;
  usageLimit?: number;
  usedCount: number;
  startsAt?: string;
  expiresAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [sellers, setSellers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);

  const [couponType, setCouponType] = useState<"global" | "product">("global");
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [productSearchTerm, setProductSearchTerm] = useState("");
  const [isProductDropdownOpen, setIsProductDropdownOpen] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">("fixed");
  const [discountValue, setDiscountValue] = useState("");
  const [usageLimit, setUsageLimit] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isActive, setIsActive] = useState(true);

  const [searchQuery, setSearchQuery] = useState(() => getUrlParam("search", ""));
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive" | "expired">(() => {
    const val = getUrlParam("status", "all") as "all" | "active" | "inactive" | "expired";
    return ["all", "active", "inactive", "expired"].includes(val) ? val : "all";
  });
  const [couponTypeFilter, setCouponTypeFilter] = useState<"all" | "global" | "product">(() => {
    const val = getUrlParam("couponType", "all") as "all" | "global" | "product";
    return ["all", "global", "product"].includes(val) ? val : "all";
  });
  const [discountTypeFilter, setDiscountTypeFilter] = useState<"all" | "percentage" | "fixed">(() => {
    const val = getUrlParam("discountType", "all") as "all" | "percentage" | "fixed";
    return ["all", "percentage", "fixed"].includes(val) ? val : "all";
  });
  const [sellerFilter, setSellerFilter] = useState<string>(() => getUrlParam("seller", "all"));

  // Sync state changes with URL query parameters so refresh keeps all filters
  useEffect(() => {
    updateUrlParams(
      {
        search: searchQuery,
        status: statusFilter,
        couponType: couponTypeFilter,
        discountType: discountTypeFilter,
        seller: sellerFilter,
      },
      {
        search: "",
        status: "all",
        couponType: "all",
        discountType: "all",
        seller: "all",
      }
    );
  }, [searchQuery, statusFilter, couponTypeFilter, discountTypeFilter, sellerFilter]);

  const [couponToDelete, setCouponToDelete] = useState<Coupon | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [togglingId, setTogglingId] = useState<string | null>(null);

  const getAuthToken = () => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("accessToken");
    }
    return null;
  };

  const fetchCoupons = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/coupon/all`, {
        withCredentials: true,
      });

      if (response.data.success) {
        setCoupons(response.data.data || []);
      }
    } catch (error: any) {
      try {
        const fallbackRes = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/coupon`, {
          withCredentials: true,
        });
        if (fallbackRes.data.success) {
          setCoupons(fallbackRes.data.data || []);
        }
      } catch (err: any) {
        toast.error(error?.response?.data?.message || "Failed to load coupons");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const fetchProductsAndSellers = useCallback(async () => {
    try {
      const [prodRes, sellerRes] = await Promise.allSettled([
        axios.get(`${process.env.NEXT_PUBLIC_API_URL}/product?limit=1000`),
        axios.get(`${process.env.NEXT_PUBLIC_API_URL}/seller/all-sellers`),
      ]);

      if (prodRes.status === "fulfilled" && prodRes.value.data?.success) {
        setProducts(prodRes.value.data.data || []);
      }
      if (sellerRes.status === "fulfilled" && sellerRes.value.data?.success) {
        setSellers(sellerRes.value.data.data || []);
      }
    } catch (error) {
      console.error("Error fetching auxiliary data:", error);
    }
  }, []);

  useEffect(() => {
    fetchCoupons();
    fetchProductsAndSellers();
  }, [fetchCoupons, fetchProductsAndSellers]);

  const selectedProduct = useMemo(() => {
    return products.find((p) => p._id === selectedProductId) || null;
  }, [products, selectedProductId]);

  const filteredProductsForSelect = useMemo(() => {
    if (!productSearchTerm.trim()) return products.slice(0, 50);
    const lower = productSearchTerm.toLowerCase();
    return products
      .filter(
        (p) =>
          p.name?.toLowerCase().includes(lower) ||
          p.sku?.toLowerCase().includes(lower) ||
          p.sellerEmail?.toLowerCase().includes(lower) ||
          p.sellerName?.toLowerCase().includes(lower) ||
          p.category?.toLowerCase().includes(lower)
      )
      .slice(0, 50);
  }, [products, productSearchTerm]);

  const stats = useMemo(() => {
    const now = new Date();
    let active = 0;
    let expired = 0;
    let inactive = 0;
    let globalCount = 0;
    let productCount = 0;
    let totalUsage = 0;

    coupons.forEach((c) => {
      totalUsage += c.usedCount || 0;
      if (c.productId) {
        productCount++;
      } else {
        globalCount++;
      }

      const isExpiredDate = c.expiresAt && new Date(c.expiresAt) < now;
      const isUpcoming = c.startsAt && new Date(c.startsAt) > now;

      if (!c.isActive) {
        inactive++;
      } else if (isExpiredDate) {
        expired++;
      } else if (!isUpcoming) {
        active++;
      } else {
        active++;
      }
    });

    return {
      total: coupons.length,
      globalCount,
      productCount,
      active,
      expired,
      inactive,
      totalUsage,
    };
  }, [coupons]);

  const filteredCoupons = useMemo(() => {
    const now = new Date();
    return coupons.filter((coupon) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const codeMatch = coupon.code?.toLowerCase().includes(q);
        const productNameMatch =
          typeof coupon.productId === "object" &&
          coupon.productId?.name?.toLowerCase().includes(q);
        const sellerEmailMatch =
          (typeof coupon.productId === "object" &&
            coupon.productId?.sellerEmail?.toLowerCase().includes(q)) ||
          (typeof coupon.sellerId === "object" &&
            coupon.sellerId?.email?.toLowerCase().includes(q));
        const sellerNameMatch =
          (typeof coupon.productId === "object" &&
            coupon.productId?.sellerName?.toLowerCase().includes(q)) ||
          (typeof coupon.sellerId === "object" &&
            coupon.sellerId?.name?.toLowerCase().includes(q));

        if (!codeMatch && !productNameMatch && !sellerEmailMatch && !sellerNameMatch) {
          return false;
        }
      }

      const isExpired = coupon.expiresAt && new Date(coupon.expiresAt) < now;
      if (statusFilter === "active") {
        if (!coupon.isActive || isExpired) return false;
      } else if (statusFilter === "inactive") {
        if (coupon.isActive) return false;
      } else if (statusFilter === "expired") {
        if (!isExpired) return false;
      }

      if (couponTypeFilter === "global" && coupon.productId) return false;
      if (couponTypeFilter === "product" && !coupon.productId) return false;

      if (discountTypeFilter !== "all" && coupon.discountType !== discountTypeFilter) {
        return false;
      }

      if (sellerFilter !== "all") {
        const prodSeller =
          typeof coupon.productId === "object" ? coupon.productId?.sellerEmail : null;
        const directSeller =
          typeof coupon.sellerId === "object" ? coupon.sellerId?.email : coupon.sellerId;
        if (prodSeller !== sellerFilter && directSeller !== sellerFilter) {
          return false;
        }
      }

      return true;
    });
  }, [coupons, searchQuery, statusFilter, couponTypeFilter, discountTypeFilter, sellerFilter]);

  const openCreateModal = (type: "global" | "product" = "global") => {
    setEditingCoupon(null);
    setCouponType(type);
    setSelectedProductId("");
    setProductSearchTerm("");
    setCouponCode("");
    setDiscountType("fixed");
    setDiscountValue("");
    setUsageLimit("");
    setStartDate("");
    setEndDate("");
    setIsActive(true);
    setShowModal(true);
  };

  const openEditModal = (coupon: Coupon) => {
    setEditingCoupon(coupon);
    if (coupon.productId) {
      setCouponType("product");
      setSelectedProductId(
        typeof coupon.productId === "object" ? coupon.productId._id : coupon.productId
      );
    } else {
      setCouponType("global");
      setSelectedProductId("");
    }
    setProductSearchTerm("");
    setCouponCode(coupon.code);
    setDiscountType(coupon.discountType);
    setDiscountValue(coupon.discountValue?.toString() || "");
    setUsageLimit(coupon.usageLimit ? coupon.usageLimit.toString() : "");
    setStartDate(coupon.startsAt ? new Date(coupon.startsAt).toISOString().slice(0, 16) : "");
    setEndDate(coupon.expiresAt ? new Date(coupon.expiresAt).toISOString().slice(0, 16) : "");
    setIsActive(coupon.isActive);
    setShowModal(true);
  };

  const handleGenerateCode = () => {
    const prefixes =
      couponType === "global"
        ? ["SITEWIDE", "GLOBAL", "SAVE", "FLAT", "SUPER", "FESTIVE", "SPECIAL", "ALL"]
        : ["DEAL", "PROMO", "OFFER", "MEGA", "EXTRA"];
    const randomPrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const randomNum = Math.floor(10 + Math.random() * 90);
    setCouponCode(`${randomPrefix}${randomNum}`);
  };

  const handleSubmitCoupon = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!couponCode.trim()) {
      toast.error("Please enter a coupon code");
      return;
    }

    const val = parseFloat(discountValue);
    if (isNaN(val) || val <= 0) {
      toast.error("Please enter a valid discount value greater than 0");
      return;
    }

    if (discountType === "percentage" && val > 100) {
      toast.error("Percentage discount cannot exceed 100%");
      return;
    }

    if (couponType === "product" && !selectedProductId) {
      toast.error("Please choose a product or switch to Global Website-Wide coupon");
      return;
    }

    if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
      toast.error("End date must be after start date");
      return;
    }

    setModalLoading(true);

    try {
      const token = getAuthToken();
      const payload: any = {
        code: couponCode.trim().toUpperCase(),
        discountType,
        discountValue: val,
        isActive,
        productId: couponType === "product" ? selectedProductId : undefined,
        usageLimit: usageLimit ? parseInt(usageLimit, 10) : undefined,
        startsAt: startDate ? new Date(startDate).toISOString() : undefined,
        expiresAt: endDate ? new Date(endDate).toISOString() : undefined,
      };

      if (editingCoupon) {
        const res = await axios.put(
          `${process.env.NEXT_PUBLIC_API_URL}/coupon/${editingCoupon._id}`,
          payload,
          {
            withCredentials: true,
          }
        );
        if (res.data.success) {
          toast.success("Coupon updated successfully!");
          setShowModal(false);
          fetchCoupons();
        }
      } else {
        const res = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/coupon`, payload, {
          withCredentials: true,
        });
        if (res.data.success) {
          toast.success(
            couponType === "global"
              ? "Global website-wide coupon created successfully!"
              : "Product coupon created successfully!"
          );
          setShowModal(false);
          fetchCoupons();
        }
      }
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ||
          `Failed to ${editingCoupon ? "update" : "create"} coupon`
      );
    } finally {
      setModalLoading(false);
    }
  };

  const handleToggleStatus = async (coupon: Coupon) => {
    setTogglingId(coupon._id);
    const newStatus = !coupon.isActive;

    setCoupons((prev) =>
      prev.map((c) => (c._id === coupon._id ? { ...c, isActive: newStatus } : c))
    );

    try {
      await axios.put(
        `${process.env.NEXT_PUBLIC_API_URL}/coupon/${coupon._id}`,
        { isActive: newStatus },
        {
          withCredentials: true,
        }
      );
      toast.success(`Coupon marked as ${newStatus ? "Active" : "Inactive"}`);
    } catch (error: any) {
      setCoupons((prev) =>
        prev.map((c) => (c._id === coupon._id ? { ...c, isActive: coupon.isActive } : c))
      );
      toast.error(error?.response?.data?.message || "Failed to update coupon status");
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeleteCoupon = async () => {
    if (!couponToDelete) return;
    setIsDeleting(true);

    try {
      await axios.delete(
        `${process.env.NEXT_PUBLIC_API_URL}/coupon/${couponToDelete._id}`,
        {
          withCredentials: true,
        }
      );
      toast.success(`Coupon ${couponToDelete.code} deleted successfully`);
      setCoupons((prev) => prev.filter((c) => c._id !== couponToDelete._id));
      setCouponToDelete(null);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to delete coupon");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCopyCode = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    toast.success(`Copied "${code}" to clipboard!`);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const calculateDiscountedPrice = (origPrice: number, type: string, value: number) => {
    if (type === "percentage") {
      const discountAmount = (origPrice * value) / 100;
      return Math.max(0, origPrice - discountAmount);
    }
    return Math.max(0, origPrice - value);
  };

  const getCouponStatusBadge = (coupon: Coupon) => {
    const now = new Date();
    const isExpired = coupon.expiresAt && new Date(coupon.expiresAt) < now;
    const isUpcoming = coupon.startsAt && new Date(coupon.startsAt) > now;

    if (!coupon.isActive) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 border border-gray-200">
          <XCircle size={12} className="text-gray-500" />
          Inactive
        </span>
      );
    }

    if (isExpired) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700 border border-red-200">
          <AlertCircle size={12} className="text-red-500" />
          Expired
        </span>
      );
    }

    if (isUpcoming) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
          <Clock size={12} className="text-amber-600" />
          Upcoming
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
        <CheckCircle2 size={12} className="text-emerald-600" />
        Live & Active
      </span>
    );
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="p-2.5 bg-[#F6550C]/10 text-[#F6550C] rounded-xl">
              <FaTicketAlt className="text-2xl" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
                Discount Coupons Management
              </h1>
              <p className="text-sm text-gray-500">
                Create global website-wide promo coupons (any product) or single seller product discounts
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => fetchCoupons(true)}
            disabled={refreshing}
            className="p-2.5 text-gray-600 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 rounded-xl transition flex items-center gap-2 text-sm font-medium"
            title="Refresh list"
          >
            <RefreshCw size={18} className={refreshing ? "animate-spin text-[#F6550C]" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            onClick={() => openCreateModal("global")}
            className="inline-flex items-center gap-2 bg-[#F6550C] text-white px-4 py-2.5 rounded-xl font-medium shadow-md shadow-orange-500/20 hover:bg-[#e04b08] active:scale-95 transition text-sm"
            title="Create coupon directly for any product on complete website"
          >
            <Globe size={18} />
            <span>+ Global Website Coupon</span>
          </button>

          <button
            onClick={() => openCreateModal("product")}
            className="inline-flex items-center gap-2 bg-orange-50 text-[#F6550C] border border-orange-200 px-4 py-2.5 rounded-xl font-medium hover:bg-orange-100 active:scale-95 transition text-sm"
          >
            <Plus size={18} />
            <span>+ Product Coupon</span>
          </button>
        </div>
      </div>

      <CouponStatsCards stats={stats} />

      <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by coupon code, product title, or seller..."
              className="w-full pl-10 pr-10 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#F6550C]/20 focus:border-[#F6550C]"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <div className="flex items-center bg-gray-100 p-1 rounded-xl gap-1 overflow-x-auto text-xs font-medium text-gray-600">
            {[
              { id: "all", label: "All Coupons" },
              { id: "active", label: "Active" },
              { id: "expired", label: "Expired" },
              { id: "inactive", label: "Inactive" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id as any)}
                className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                  statusFilter === tab.id
                    ? "bg-white text-gray-900 shadow-sm font-semibold"
                    : "hover:text-gray-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-gray-100 text-xs">
          <div>
            <label className="block text-gray-500 font-medium mb-1">Coupon Type</label>
            <select
              value={couponTypeFilter}
              onChange={(e) => setCouponTypeFilter(e.target.value as any)}
              className="w-full p-2 border border-gray-200 rounded-lg text-gray-700 bg-white focus:outline-none focus:border-[#F6550C]"
            >
              <option value="all">All Coupon Types</option>
              <option value="global">🌐 Global Website-Wide (Any Product)</option>
              <option value="product">📦 Product-Specific (Single Item)</option>
            </select>
          </div>

          <div>
            <label className="block text-gray-500 font-medium mb-1">Discount Type</label>
            <select
              value={discountTypeFilter}
              onChange={(e) => setDiscountTypeFilter(e.target.value as any)}
              className="w-full p-2 border border-gray-200 rounded-lg text-gray-700 bg-white focus:outline-none focus:border-[#F6550C]"
            >
              <option value="all">All Discount Types</option>
              <option value="fixed">Fixed Amount (₹) Flat Discount</option>
              <option value="percentage">Percentage (%) Discount</option>
            </select>
          </div>

          <div>
            <label className="block text-gray-500 font-medium mb-1">Filter by Seller</label>
            <select
              value={sellerFilter}
              onChange={(e) => setSellerFilter(e.target.value)}
              className="w-full p-2 border border-gray-200 rounded-lg text-gray-700 bg-white focus:outline-none focus:border-[#F6550C]"
            >
              <option value="all">All Sellers</option>
              {sellers.map((s: any) => (
                <option key={s._id || s.userEmail} value={s.userEmail || s.email}>
                  {s.brand?.name || s.name || s.userEmail || s.email}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div
              key={i}
              className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm animate-pulse space-y-4"
            >
              <div className="h-6 bg-gray-200 rounded w-1/3"></div>
              <div className="h-10 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              <div className="h-16 bg-gray-100 rounded-xl"></div>
            </div>
          ))}
        </div>
      ) : filteredCoupons.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-gray-100 shadow-sm space-y-4">
          <div className="w-16 h-16 bg-orange-50 text-[#F6550C] rounded-2xl flex items-center justify-center mx-auto">
            <FaTicketAlt className="text-3xl" />
          </div>
          <div className="max-w-md mx-auto">
            <h3 className="text-lg font-bold text-gray-900">No coupons found</h3>
            <p className="text-sm text-gray-500 mt-1">
              {searchQuery ||
              statusFilter !== "all" ||
              couponTypeFilter !== "all" ||
              discountTypeFilter !== "all" ||
              sellerFilter !== "all"
                ? "Try clearing or adjusting your search filters to find coupons."
                : "Create your first global website coupon (valid on any product) or product-specific discount."}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={() => openCreateModal("global")}
              className="inline-flex items-center gap-2 bg-[#F6550C] text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-[#e04b08] transition shadow-md shadow-orange-500/20"
            >
              <Globe size={16} />
              Create Global Website Coupon
            </button>
            <button
              onClick={() => openCreateModal("product")}
              className="inline-flex items-center gap-2 bg-orange-50 text-[#F6550C] border border-orange-200 px-4 py-2 rounded-xl text-sm font-medium hover:bg-orange-100 transition"
            >
              <Plus size={16} />
              Create Product Coupon
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-4 gap-6">
          {filteredCoupons.map((coupon) => {
            const isGlobal = !coupon.productId;
            const product =
              typeof coupon.productId === "object" ? coupon.productId : null;
            const productImg =
              product?.productImages && product.productImages.length > 0
                ? product.productImages[0]
                : null;
            const sellerEmail =
              product?.sellerEmail ||
              (typeof coupon.sellerId === "object" ? coupon.sellerId?.email : null);
            const sellerName =
              product?.sellerName ||
              (typeof coupon.sellerId === "object" ? coupon.sellerId?.name : null);

            const origPrice = product?.price || 0;
            const discountedPrice = origPrice
              ? calculateDiscountedPrice(origPrice, coupon.discountType, coupon.discountValue)
              : 0;

            return (
              <div
                key={coupon._id}
                className={`bg-white rounded-2xl border transition-all duration-200 shadow-sm hover:shadow-md flex flex-col justify-between overflow-hidden ${
                  !coupon.isActive
                    ? "border-gray-200 opacity-80"
                    : isGlobal
                    ? "border-orange-200/90 ring-1 ring-orange-100/60"
                    : "border-gray-200/80"
                }`}
              >
                <div
                  className={`p-5 border-b border-gray-100 ${
                    isGlobal
                      ? "bg-gradient-to-br from-orange-50/50 via-white to-amber-50/30"
                      : "bg-gradient-to-br from-white to-gray-50/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    {isGlobal ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider bg-[#F6550C]/10 text-[#F6550C] border border-orange-200/60">
                        <Globe size={11} /> Global Any Product
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider bg-gray-100 text-gray-700 border border-gray-200">
                        <Package size={11} /> Product Specific
                      </span>
                    )}

                    {getCouponStatusBadge(coupon)}
                  </div>

                  <div className="flex items-start justify-between gap-3 mb-3">
                    <button
                      onClick={() => handleCopyCode(coupon.code, coupon._id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono font-bold text-sm transition group bg-orange-50 border-orange-200/80 text-[#F6550C] hover:bg-orange-100"
                      title="Click to copy code"
                    >
                      <FaTicketAlt className="text-xs" />
                      <span>{coupon.code}</span>
                      {copiedId === coupon._id ? (
                        <Check size={14} className="text-emerald-600 ml-1 animate-in fade-in" />
                      ) : (
                        <Copy
                          size={12}
                          className="opacity-50 group-hover:opacity-100 transition ml-1"
                        />
                      )}
                    </button>

                    <button
                      onClick={() => handleToggleStatus(coupon)}
                      disabled={togglingId === coupon._id}
                      className={`text-xs px-2.5 py-1 rounded-md font-medium transition flex items-center gap-1 ${
                        coupon.isActive
                          ? "bg-emerald-50 text-emerald-700 hover:bg-red-50 hover:text-red-700"
                          : "bg-gray-100 text-gray-600 hover:bg-emerald-50 hover:text-emerald-700"
                      }`}
                      title={coupon.isActive ? "Click to deactivate" : "Click to activate"}
                    >
                      {togglingId === coupon._id ? (
                        <RefreshCw size={12} className="animate-spin" />
                      ) : coupon.isActive ? (
                        "Active"
                      ) : (
                        "Paused"
                      )}
                    </button>
                  </div>

                  <div className="mt-1">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-2xl font-black text-gray-900 tracking-tight">
                        {coupon.discountType === "percentage"
                          ? `${coupon.discountValue}% OFF`
                          : `₹${coupon.discountValue} OFF`}
                      </span>
                      {isGlobal && (
                        <span className="text-xs font-semibold text-[#F6550C]">
                          (Any Product)
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-gray-500 block mt-0.5">
                      {isGlobal
                        ? coupon.discountType === "percentage"
                          ? "Percentage discount on any product in complete website"
                          : "Direct flat instant discount on any product in complete website"
                        : coupon.discountType === "percentage"
                        ? "Percentage discount on selected product"
                        : "Flat instant discount on selected product"}
                    </span>
                  </div>
                </div>

                <div className="p-5 space-y-4 flex-1">
                  {isGlobal ? (
                    <div className="bg-gradient-to-br from-orange-50/60 to-amber-50/40 p-4 rounded-xl border border-orange-200/70 flex items-start gap-3 text-gray-900">
                      <div className="p-2.5 bg-[#F6550C] text-white rounded-xl shadow-sm flex-shrink-0">
                        <Sparkles size={18} />
                      </div>
                      <div className="space-y-1 min-w-0">
                        <p className="text-xs font-bold text-gray-900">
                          Complete Website Coupon
                        </p>
                        <p className="text-[11px] text-gray-600 leading-relaxed">
                          No product selection required. Shoppers can apply promo code{" "}
                          <strong className="font-mono bg-white border border-orange-200 text-[#F6550C] px-1 py-0.5 rounded">
                            {coupon.code}
                          </strong>{" "}
                          for a flat ₹{coupon.discountValue} / {coupon.discountValue}% off on{" "}
                          <strong>ANY product</strong> across the entire website.
                        </p>
                      </div>
                    </div>
                  ) : product ? (
                    <div className="bg-gray-50/70 p-3.5 rounded-xl border border-gray-100 space-y-2.5">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg bg-white border border-gray-200 flex-shrink-0 relative overflow-hidden flex items-center justify-center">
                          {productImg ? (
                            <Image
                              src={productImg}
                              alt={product.name || "Product"}
                              fill
                              className="object-contain p-1"
                              sizes="48px"
                            />
                          ) : (
                            <FaBoxes className="text-gray-400 text-lg" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-gray-900 truncate" title={product.name}>
                            {product.name}
                          </p>
                          <div className="flex items-center gap-1.5 text-[11px] text-gray-500 mt-0.5">
                            <Store size={11} className="text-gray-400" />
                            <span className="truncate">{sellerName || sellerEmail || "Platform Seller"}</span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-gray-200/60 text-center">
                        <div>
                          <span className="text-[10px] text-gray-400 uppercase font-semibold block">
                            Original
                          </span>
                          <span className="text-xs font-medium text-gray-600 line-through">
                            ₹{origPrice}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-gray-400 uppercase font-semibold block">
                            Discount
                          </span>
                          <span className="text-xs font-semibold text-[#F6550C]">
                            {coupon.discountType === "percentage"
                              ? `${coupon.discountValue}%`
                              : `₹${coupon.discountValue}`}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-gray-400 uppercase font-semibold block">
                            Final Price
                          </span>
                          <span className="text-xs font-bold text-emerald-600">
                            ₹{discountedPrice.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  <div className="space-y-2 text-xs text-gray-600">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-gray-500">
                        <Calendar size={13} className="text-gray-400" />
                        Validity Period
                      </span>
                      <span className="font-medium text-gray-800 text-[11px]">
                        {coupon.startsAt ? formatDateTime(coupon.startsAt) : "Immediate"}
                        {" → "}
                        {coupon.expiresAt ? formatDateTime(coupon.expiresAt) : "No Expiry"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-gray-500">
                        <TrendingUp size={13} className="text-gray-400" />
                        Redemptions
                      </span>
                      <span className="font-medium text-gray-800 text-[11px]">
                        <strong className="text-[#F6550C]">
                          {coupon.usedCount || 0}
                        </strong>
                        {coupon.usageLimit ? ` / ${coupon.usageLimit} max` : " (Unlimited)"}
                      </span>
                    </div>

                    {coupon.usageLimit && (
                      <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="h-1.5 rounded-full bg-[#F6550C]"
                          style={{
                            width: `${Math.min(
                              100,
                              ((coupon.usedCount || 0) / coupon.usageLimit) * 100
                            )}%`,
                          }}
                        ></div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-5 py-3.5 bg-gray-50 border-t border-gray-100 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-gray-400">
                    Created {coupon.createdAt ? formatDateTime(coupon.createdAt) : "Recently"}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditModal(coupon)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                      title="Edit Coupon"
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      onClick={() => setCouponToDelete(coupon)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                      title="Delete Coupon"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <CouponModal
        showModal={showModal}
        editingCoupon={editingCoupon}
        modalLoading={modalLoading}
        couponType={couponType}
        setCouponType={setCouponType}
        selectedProductId={selectedProductId}
        setSelectedProductId={setSelectedProductId}
        productSearchTerm={productSearchTerm}
        setProductSearchTerm={setProductSearchTerm}
        isProductDropdownOpen={isProductDropdownOpen}
        setIsProductDropdownOpen={setIsProductDropdownOpen}
        couponCode={couponCode}
        setCouponCode={setCouponCode}
        discountType={discountType}
        setDiscountType={setDiscountType}
        discountValue={discountValue}
        setDiscountValue={setDiscountValue}
        usageLimit={usageLimit}
        setUsageLimit={setUsageLimit}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
        isActive={isActive}
        setIsActive={setIsActive}
        selectedProduct={selectedProduct}
        filteredProductsForSelect={filteredProductsForSelect}
        onClose={() => setShowModal(false)}
        onSubmit={handleSubmitCoupon}
        onGenerateCode={handleGenerateCode}
        calculateDiscountedPrice={calculateDiscountedPrice}
      />

      {couponToDelete && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl border border-gray-100 space-y-4 animate-in fade-in zoom-in-95">
            <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 size={24} />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-gray-900">Delete Coupon?</h3>
              <p className="text-xs text-gray-500">
                Are you sure you want to delete coupon{" "}
                <strong className="text-gray-800">{couponToDelete.code}</strong>? This action
                cannot be undone.
              </p>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCouponToDelete(null)}
                disabled={isDeleting}
                className="flex-1 px-4 py-2 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteCoupon}
                disabled={isDeleting}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-xl text-xs font-semibold hover:bg-red-700 disabled:opacity-50 transition flex items-center justify-center gap-2"
              >
                {isDeleting ? <RefreshCw size={14} className="animate-spin" /> : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
