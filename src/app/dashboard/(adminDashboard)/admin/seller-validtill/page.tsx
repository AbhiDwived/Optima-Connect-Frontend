"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import toast from "@/app/lib/toast";
import WithAuth from "@/lib/utils/withAuth";
import SellerValiditySkeleton from "../components/skeleton/SellerValiditySkeleton";
import {
  Search,
  Calendar,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Phone,
  Mail,
  Store,
  Package,
  RefreshCw,
  ArrowUpDown,
  Building2,
  Percent,
  MessageCircle,
  Check,
  X,
  Ban,
  UserCheck,
  UserX,
  Power,
  Shield,
  Clock,
} from "lucide-react";

interface SellerBrand {
  name: string;
  slug: string;
  logo?: string;
  banner?: string;
  phone?: string;
  whatsapp?: string;
  description?: string;
  verified?: boolean;
  joinedAt?: string;
  address?: {
    companyName?: string;
    contactPerson?: string;
    city?: string;
    state?: string;
    postalCode?: string;
  };
  gstin?: string;
}

interface Seller {
  _id?: string;
  userEmail: string;
  brand: SellerBrand;
  validTill: string;
  isBlocked?: boolean;
  status?: "active" | "blocked" | "inactive" | string;
  sellerModel?: "subscription" | "commission" | string;
  commissionPercentage?: number;
  productCount?: number;
  followerCount?: number;
  createdAt?: string;
  lastActionTaken?: string;
}

function getValidityStatus(validTillStr: string, isBlocked?: boolean) {
  if (isBlocked) {
    return {
      label: "Blocked",
      badgeClass: "bg-gray-100 text-gray-800 border-gray-300",
      daysLeft: 0,
      isExpired: true,
      isBlocked: true,
    };
  }

  if (!validTillStr) {
    return {
      label: "No Expiry Set",
      badgeClass: "bg-gray-100 text-gray-600 border-gray-200",
      daysLeft: 0,
      isExpired: false,
      isBlocked: false,
    };
  }

  const expiry = new Date(validTillStr).getTime();
  if (isNaN(expiry)) {
    return {
      label: "Invalid Date",
      badgeClass: "bg-gray-100 text-gray-600 border-gray-200",
      daysLeft: 0,
      isExpired: true,
      isBlocked: false,
    };
  }

  const now = Date.now();
  const diffMs = expiry - now;
  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffMs <= 0) {
    return {
      label: "Expired",
      badgeClass: "bg-red-100 text-red-700 border-red-200",
      daysLeft: 0,
      isExpired: true,
      isBlocked: false,
    };
  }

  if (daysLeft <= 7) {
    return {
      label: `Expiring in ${daysLeft}d`,
      badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
      daysLeft,
      isExpired: false,
      isBlocked: false,
    };
  }

  return {
    label: `${daysLeft} days left`,
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    daysLeft,
    isExpired: false,
    isBlocked: false,
  };
}

function formatValidTillDate(dateStr: string) {
  if (!dateStr) return { formattedDate: "Not Set", formattedTime: "" };
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return { formattedDate: "Invalid Date", formattedTime: "" };

  const formattedDate = d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const formattedTime = d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  return { formattedDate, formattedTime };
}

function SellerValidTill() {
  const token = useSelector((state: any) => state.auth.token);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [updatingEmail, setUpdatingEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [extraDaysMap, setExtraDaysMap] = useState<Record<string, number | "">>({});
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "expiring_soon" | "expired" | "blocked">("all");
  const [sortBy, setSortBy] = useState<"expiry_asc" | "expiry_desc" | "name_asc" | "products_desc">("expiry_asc");

  // Commission editing modal state
  const [commissionModalSeller, setCommissionModalSeller] = useState<Seller | null>(null);
  const [newCommissionRate, setNewCommissionRate] = useState<number>(10);
  const [commissionReason, setCommissionReason] = useState<string>("");
  const [savingCommission, setSavingCommission] = useState<boolean>(false);

  const getAuthHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (token && token !== "cookie-session") {
      headers["Authorization"] = `Bearer ${token}`;
    }
    if (typeof document !== "undefined") {
      const csrf = document.cookie
        .split("; ")
        .find((part) => part.startsWith("ig_csrf="))
        ?.split("=")
        .slice(1)
        .join("=");
      if (csrf) {
        headers["X-CSRF-Token"] = decodeURIComponent(csrf);
      }
    }
    return headers;
  };

  const fetchSellers = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/seller/all-sellers`, {
        credentials: "include",
        headers: getAuthHeaders(),
      });

      if (!res.ok) throw new Error("Failed to fetch sellers");
      const data = await res.json();

      const normalizedSellers = (data.data || []).map((seller: any) => ({
        ...seller,
        validTill: seller.validTill?.$date || seller.validTill,
        isBlocked: Boolean(seller.isBlocked || seller.status === "blocked"),
      }));

      setSellers(normalizedSellers);
    } catch (err: any) {
      setError(err.message || "Error fetching sellers");
      toast.error(err.message || "Error fetching sellers", {
        position: "top-right",
        autoClose: 5000,
        theme: "colored",
        style: { backgroundColor: "#F6550C", color: "white" },
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchSellers();
  }, [token]);

  // Action 1: Update validity with days or targetDate
  async function handleUpdateValidity(email: string, presetDays?: number, targetDate?: string) {
    const daysToApply = presetDays !== undefined ? presetDays : extraDaysMap[email];

    if (!targetDate && (daysToApply === "" || daysToApply === undefined || daysToApply === 0)) {
      toast.warn("Please enter or select a valid number of days.", {
        position: "top-right",
        autoClose: 4000,
        theme: "colored",
        style: { backgroundColor: "#F6550C", color: "white" },
      });
      return;
    }

    setUpdatingEmail(email);
    try {
      const payload = targetDate
        ? { targetDate }
        : { extraDays: Number(daysToApply) };

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/seller/extend-validity/${encodeURIComponent(email)}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders(),
          },
          body: JSON.stringify(payload),
        }
      );

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || "Failed to update validity");
      }

      const updatedSeller = json.data || json;
      const newValidTill = updatedSeller?.validTill?.$date || updatedSeller?.validTill;

      if (newValidTill) {
        setSellers((prev) =>
          prev.map((seller) =>
            seller.userEmail === email
              ? {
                  ...seller,
                  validTill: newValidTill,
                  lastActionTaken: targetDate
                    ? `Set Validity: ${new Date(targetDate).toLocaleDateString()}`
                    : `Extended +${daysToApply}d`,
                }
              : seller
          )
        );
      } else {
        await fetchSellers();
      }

      const successMsg = targetDate
        ? `Validity set to ${new Date(targetDate).toLocaleDateString()} for ${email}`
        : `${Number(daysToApply) > 0 ? "Extended" : "Reduced"} validity by ${Math.abs(
            Number(daysToApply)
          )} day(s) for ${email}`;

      toast.success(successMsg, {
        position: "top-right",
        autoClose: 4000,
        theme: "colored",
        style: { backgroundColor: "#F6550C", color: "white" },
      });

      setExtraDaysMap((prev) => ({ ...prev, [email]: "" }));
    } catch (err: any) {
      toast.error(err.message || "Update error", {
        position: "top-right",
        autoClose: 5000,
        theme: "colored",
        style: { backgroundColor: "#F6550C", color: "white" },
      });
    } finally {
      setUpdatingEmail(null);
    }
  }

  // Action 2: Toggle Block / Activate Seller & sync all products
  async function handleToggleBlockSeller(seller: Seller) {
    const email = seller.userEmail;
    const isCurrentlyBlocked = Boolean(seller.isBlocked || seller.status === "blocked");
    const willBlock = !isCurrentlyBlocked;

    const confirmMsg = willBlock
      ? `Are you sure you want to BLOCK seller ${seller.brand?.name || email}? This will immediately DEACTIVATE all their active products on the store.`
      : `Are you sure you want to ACTIVATE seller ${seller.brand?.name || email}? This will RESTORE and REACTIVATE all their non-deleted products.`;

    if (!window.confirm(confirmMsg)) return;

    setUpdatingEmail(email);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/seller/toggle-block/${encodeURIComponent(email)}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders(),
          },
          body: JSON.stringify({ isBlocked: willBlock }),
        }
      );

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || "Failed to update seller status");
      }

      const affected = json.data?.affectedProducts ?? 0;

      setSellers((prev) =>
        prev.map((s) =>
          s.userEmail === email
            ? {
                ...s,
                isBlocked: willBlock,
                status: willBlock ? "blocked" : "active",
                lastActionTaken: willBlock
                  ? `Blocked (${affected} products deactivated)`
                  : `Activated (${affected} products restored)`,
              }
            : s
        )
      );

      toast.success(
        willBlock
          ? `🚫 Seller blocked & ${affected} active products deactivated`
          : `✅ Seller activated & ${affected} products restored`,
        {
          position: "top-right",
          autoClose: 5000,
          theme: "colored",
          style: { backgroundColor: willBlock ? "#DC2626" : "#059669", color: "white" },
        }
      );
    } catch (err: any) {
      toast.error(err.message || "Status update failed", {
        position: "top-right",
        autoClose: 5000,
        theme: "colored",
        style: { backgroundColor: "#F6550C", color: "white" },
      });
    } finally {
      setUpdatingEmail(null);
    }
  }

  // Action 3: Toggle Seller Verification Status
  async function handleToggleVerification(seller: Seller) {
    const email = seller.userEmail;
    const currentVerified = Boolean(seller.brand?.verified);
    const newVerified = !currentVerified;

    setUpdatingEmail(email);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/seller/verify/${encodeURIComponent(email)}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders(),
          },
          body: JSON.stringify({ verified: newVerified }),
        }
      );

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || "Failed to update seller verification status");
      }

      setSellers((prev) =>
        prev.map((s) =>
          s.userEmail === email
            ? {
                ...s,
                brand: { ...s.brand, verified: newVerified },
                lastActionTaken: newVerified ? "Marked Verified" : "Unverified",
              }
            : s
        )
      );

      toast.success(
        newVerified
          ? `Seller ${seller.brand?.name || email} is now Verified!`
          : `Seller ${seller.brand?.name || email} is now Unverified.`,
        {
          position: "top-right",
          autoClose: 4000,
          theme: "colored",
          style: { backgroundColor: "#F6550C", color: "white" },
        }
      );
    } catch (err: any) {
      toast.error(err.message || "Verification update failed", {
        position: "top-right",
        autoClose: 5000,
        theme: "colored",
        style: { backgroundColor: "#F6550C", color: "white" },
      });
    } finally {
      setUpdatingEmail(null);
    }
  }

  // Action 4: Save Commission Rate
  async function handleSaveCommission() {
    if (!commissionModalSeller) return;
    const email = commissionModalSeller.userEmail;

    setSavingCommission(true);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/seller/update-commission/${encodeURIComponent(email)}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders(),
          },
          body: JSON.stringify({
            percentage: Number(newCommissionRate),
            effectiveDate: new Date().toISOString(),
            reason: commissionReason || "Admin updated commission rate",
          }),
        }
      );

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || "Failed to update commission rate");
      }

      setSellers((prev) =>
        prev.map((s) =>
          s.userEmail === email
            ? {
                ...s,
                commissionPercentage: Number(newCommissionRate),
                sellerModel: "commission",
                lastActionTaken: `Set Commission: ${newCommissionRate}%`,
              }
            : s
        )
      );

      toast.success(`Commission rate set to ${newCommissionRate}% for ${email}`, {
        position: "top-right",
        autoClose: 4000,
        theme: "colored",
        style: { backgroundColor: "#F6550C", color: "white" },
      });

      setCommissionModalSeller(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to save commission rate", {
        position: "top-right",
        autoClose: 5000,
        theme: "colored",
        style: { backgroundColor: "#F6550C", color: "white" },
      });
    } finally {
      setSavingCommission(false);
    }
  }

  // Summary counts
  const summary = useMemo(() => {
    let active = 0;
    let expiringSoon = 0;
    let expired = 0;
    let blocked = 0;

    const now = Date.now();
    sellers.forEach((s) => {
      if (s.isBlocked || s.status === "blocked") {
        blocked++;
        return;
      }
      const expiry = new Date(s.validTill).getTime();
      const diff = expiry - now;
      if (isNaN(expiry) || diff <= 0) {
        expired++;
      } else if (diff <= 7 * 24 * 60 * 60 * 1000) {
        expiringSoon++;
      } else {
        active++;
      }
    });

    return {
      total: sellers.length,
      active,
      expiringSoon,
      expired,
      blocked,
    };
  }, [sellers]);

  // Filtered & Sorted sellers list
  const processedSellers = useMemo(() => {
    const now = Date.now();
    let list = sellers.filter(({ brand, userEmail, validTill, isBlocked, status }) => {
      const term = searchTerm.toLowerCase().trim();
      const matchesSearch =
        !term ||
        brand?.name?.toLowerCase().includes(term) ||
        brand?.slug?.toLowerCase().includes(term) ||
        userEmail?.toLowerCase().includes(term) ||
        brand?.phone?.toLowerCase().includes(term) ||
        brand?.address?.city?.toLowerCase().includes(term) ||
        brand?.address?.state?.toLowerCase().includes(term) ||
        brand?.gstin?.toLowerCase().includes(term);

      if (!matchesSearch) return false;

      const isSellerBlocked = Boolean(isBlocked || status === "blocked");
      const expiry = new Date(validTill).getTime();
      const diff = expiry - now;

      if (statusFilter === "blocked") {
        return isSellerBlocked;
      }
      if (statusFilter === "active") {
        return !isSellerBlocked && !isNaN(expiry) && diff > 7 * 24 * 60 * 60 * 1000;
      }
      if (statusFilter === "expiring_soon") {
        return !isSellerBlocked && !isNaN(expiry) && diff > 0 && diff <= 7 * 24 * 60 * 60 * 1000;
      }
      if (statusFilter === "expired") {
        return !isSellerBlocked && (isNaN(expiry) || diff <= 0);
      }

      return true;
    });

    // Sorting
    return list.sort((a, b) => {
      const timeA = new Date(a.validTill).getTime() || 0;
      const timeB = new Date(b.validTill).getTime() || 0;

      if (sortBy === "expiry_asc") return timeA - timeB;
      if (sortBy === "expiry_desc") return timeB - timeA;
      if (sortBy === "name_asc") return (a.brand?.name || "").localeCompare(b.brand?.name || "");
      if (sortBy === "products_desc") return (b.productCount || 0) - (a.productCount || 0);
      return 0;
    });
  }, [sellers, searchTerm, statusFilter, sortBy]);

  if (loading) return <SellerValiditySkeleton />;

  return (
    <div className="w-full my-6 px-3 sm:px-6 space-y-6">
      {/* Header & Refresh */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight flex items-center gap-2">
            Seller Validity & Subscription Management
            <span className="text-xs sm:text-sm font-semibold px-2.5 py-0.5 bg-orange-100 text-orange-800 rounded-full border border-orange-200">
              {sellers.length} Sellers
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Manage seller subscription validity, block/activate seller stores, and perform admin actions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchSellers}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 shadow-xs transition-colors"
          >
            <RefreshCw className="w-4 h-4 text-gray-500" />
            <span>Refresh Data</span>
          </button>
        </div>
      </div>

      {/* KPI Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
              Total Sellers
            </div>
            <div className="text-xl font-bold text-gray-900">{summary.total}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
              Active Valid
            </div>
            <div className="text-xl font-bold text-emerald-600">{summary.active}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
              Expiring Soon
            </div>
            <div className="text-xl font-bold text-amber-600">{summary.expiringSoon}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
            <XCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
              Expired
            </div>
            <div className="text-xl font-bold text-red-600">{summary.expired}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs flex items-center gap-3 col-span-2 sm:col-span-1">
          <div className="w-10 h-10 rounded-lg bg-gray-100 text-gray-600 flex items-center justify-center shrink-0">
            <Ban className="w-5 h-5 text-gray-600" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
              Blocked Accounts
            </div>
            <div className="text-xl font-bold text-gray-700">{summary.blocked}</div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search by Brand name, Email, Phone, City, GSTIN..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:bg-white transition-all text-gray-900"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-400 hover:text-gray-600"
              >
                Clear
              </button>
            )}
          </div>

          {/* Sort selector */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-gray-500 shrink-0">
              <ArrowUpDown className="w-3.5 h-3.5 text-gray-400" />
              <span>Sort:</span>
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-3 py-2 text-xs font-medium border border-gray-300 rounded-lg bg-white text-gray-700 focus:ring-1 focus:ring-orange-500"
            >
              <option value="expiry_asc">Expiry Date (Soonest First)</option>
              <option value="expiry_desc">Expiry Date (Furthest First)</option>
              <option value="name_asc">Brand Name (A-Z)</option>
              <option value="products_desc">Most Products First</option>
            </select>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-2 pt-1 border-t border-gray-100 overflow-x-auto pb-1 text-xs">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              statusFilter === "all"
                ? "bg-gray-900 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            All Sellers ({summary.total})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("active")}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              statusFilter === "active"
                ? "bg-emerald-600 text-white"
                : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
            }`}
          >
            Active ({summary.active})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("expiring_soon")}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              statusFilter === "expiring_soon"
                ? "bg-amber-600 text-white"
                : "bg-amber-50 text-amber-700 hover:bg-amber-100"
            }`}
          >
            Expiring Soon ({summary.expiringSoon})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("expired")}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              statusFilter === "expired"
                ? "bg-red-600 text-white"
                : "bg-red-50 text-red-700 hover:bg-red-100"
            }`}
          >
            Expired ({summary.expired})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("blocked")}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              statusFilter === "blocked"
                ? "bg-gray-700 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            Blocked ({summary.blocked})
          </button>
        </div>
      </div>

      {/* Sellers Data Table */}
      {processedSellers.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <Store className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-gray-800">No sellers match your criteria</h3>
          <p className="text-xs text-gray-500 mt-1">Try resetting search keywords or status filter tabs.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm divide-y divide-gray-200">
              <thead className="bg-gray-50 text-gray-700 text-xs uppercase font-semibold">
                <tr>
                  <th className="px-5 py-3.5">Brand / Store</th>
                  <th className="px-5 py-3.5">Contact & Location</th>
                  <th className="px-5 py-3.5 text-center">Model & Products</th>
                  <th className="px-5 py-3.5">Valid Till Date</th>
                  <th className="px-5 py-3.5 text-center">Status</th>
                  <th className="px-5 py-3.5">Extend / Adjust Days</th>
                  <th className="px-5 py-3.5 text-center min-w-[220px]">Admin Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {processedSellers.map((seller) => {
                  const email = seller.userEmail;
                  const brand = seller.brand || ({} as SellerBrand);
                  const isBlocked = Boolean(seller.isBlocked || seller.status === "blocked");
                  const validity = getValidityStatus(seller.validTill, isBlocked);
                  const dateInfo = formatValidTillDate(seller.validTill);
                  const isUpdating = updatingEmail === email;
                  const isVerified = Boolean(brand.verified);
                  const cleanPhone = (brand.phone || "").replace(/[^0-9]/g, "");

                  return (
                    <tr
                      key={email}
                      className={`transition-colors ${
                        isBlocked ? "bg-gray-50/90 opacity-80" : "hover:bg-gray-50/80"
                      }`}
                    >
                      {/* Brand Info (No store route link) */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center shrink-0 overflow-hidden font-bold text-gray-500 text-sm">
                            {brand.logo ? (
                              <img
                                src={brand.logo}
                                alt={brand.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              brand.name?.charAt(0)?.toUpperCase() || "S"
                            )}
                          </div>
                          <div>
                            <div className="font-semibold text-gray-900 flex items-center gap-1.5">
                              <span>{brand.name || "Untitled Brand"}</span>
                              {isVerified ? (
                                <span title="Verified Seller">
                                  <ShieldCheck className="w-4 h-4 text-blue-500 shrink-0" />
                                </span>
                              ) : (
                                <span title="Unverified Seller">
                                  <ShieldAlert className="w-4 h-4 text-gray-300 shrink-0" />
                                </span>
                              )}
                              {isBlocked && (
                                <span className="px-1.5 py-0.2 bg-red-100 text-red-700 text-[10px] font-bold rounded">
                                  BLOCKED
                                </span>
                              )}
                            </div>
                            {(brand.address?.city || brand.address?.state) && (
                              <div className="text-gray-400 text-[11px] flex items-center gap-1 mt-0.5">
                                <Building2 className="w-3 h-3 text-gray-300 shrink-0" />
                                <span>
                                  {[brand.address?.city, brand.address?.state].filter(Boolean).join(", ")}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Contact Info with Direct Outreach Actions */}
                      <td className="px-5 py-4">
                        <div className="text-xs space-y-1.5">
                          <div className="font-mono text-gray-700 flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                            <a
                              href={`mailto:${email}`}
                              className="truncate max-w-[180px] hover:text-orange-600"
                              title={`Email: ${email}`}
                            >
                              {email}
                            </a>
                          </div>
                          {brand.phone && (
                            <div className="flex items-center gap-2">
                              <a
                                href={`tel:${brand.phone}`}
                                className="text-gray-600 flex items-center gap-1 hover:text-orange-600"
                                title="Call seller"
                              >
                                <Phone className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                                <span>{brand.phone}</span>
                              </a>
                              {cleanPhone && (
                                <a
                                  href={`https://wa.me/${cleanPhone.startsWith("91") ? cleanPhone : `91${cleanPhone}`}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-green-50 text-green-700 hover:bg-green-100 text-[10px] font-medium border border-green-200"
                                  title="Chat on WhatsApp"
                                >
                                  <MessageCircle className="w-3 h-3 text-green-600" />
                                  <span>WhatsApp</span>
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Model & Products */}
                      <td className="px-5 py-4 text-center">
                        <div className="inline-flex flex-col items-center gap-1">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              seller.sellerModel === "commission"
                                ? "bg-purple-100 text-purple-700"
                                : "bg-blue-100 text-blue-700"
                            }`}
                          >
                            {seller.sellerModel === "commission"
                              ? `${seller.commissionPercentage || 0}% Comm.`
                              : "Subscription"}
                          </span>
                          <span
                            className={`text-xs font-medium flex items-center gap-1 ${
                              isBlocked ? "text-red-500 line-through" : "text-gray-500"
                            }`}
                            title={isBlocked ? "Products are deactivated while seller is blocked" : undefined}
                          >
                            <Package className="w-3 h-3 text-gray-400" />
                            {seller.productCount || 0} Products
                          </span>
                        </div>
                      </td>

                      {/* Valid Till Date */}
                      <td className="px-5 py-4">
                        <div className="text-xs">
                          <div className="font-semibold text-gray-900 flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                            <span>{dateInfo.formattedDate}</span>
                          </div>
                          {dateInfo.formattedTime && (
                            <div className="text-gray-400 text-[11px] pl-5">
                              {dateInfo.formattedTime}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Simple Status Badge (No live countdown) */}
                      <td className="px-5 py-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${validity.badgeClass}`}
                        >
                          {isBlocked ? (
                            <Ban className="w-3.5 h-3.5" />
                          ) : validity.isExpired ? (
                            <XCircle className="w-3.5 h-3.5" />
                          ) : validity.daysLeft <= 7 ? (
                            <AlertTriangle className="w-3.5 h-3.5" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          <span>{validity.label}</span>
                        </span>
                      </td>

                      {/* Adjust Days / Presets */}
                      <td className="px-5 py-4">
                        <div className="space-y-2">
                          {/* Quick Preset Buttons */}
                          <div className="flex items-center gap-1 flex-wrap">
                            {[7, 30, 90, 365].map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => handleUpdateValidity(email, preset)}
                                disabled={isUpdating}
                                className="px-1.5 py-0.5 text-[11px] font-medium bg-gray-100 hover:bg-orange-50 hover:text-orange-700 text-gray-700 rounded border border-gray-200 transition-colors disabled:opacity-50"
                                title={`Instantly add ${preset} days to validity`}
                              >
                                +{preset >= 365 ? "1y" : `${preset}d`}
                              </button>
                            ))}
                          </div>

                          {/* Custom Number Input */}
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={-365}
                              max={3650}
                              value={extraDaysMap[email] ?? ""}
                              onChange={(e) => {
                                const val = e.target.value;
                                setExtraDaysMap((prev) => ({
                                  ...prev,
                                  [email]: val === "" ? "" : Number(val),
                                }));
                              }}
                              disabled={isUpdating}
                              placeholder="Days (+/-)"
                              className="w-20 px-2.5 py-1 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-orange-500 bg-white"
                            />
                            <button
                              type="button"
                              onClick={() => handleUpdateValidity(email)}
                              disabled={
                                isUpdating ||
                                extraDaysMap[email] === "" ||
                                extraDaysMap[email] === 0 ||
                                extraDaysMap[email] === undefined
                              }
                              className="px-2.5 py-1 text-xs font-semibold bg-orange-700 text-white rounded-md hover:bg-orange-800 disabled:opacity-40 transition-colors shrink-0"
                            >
                              {isUpdating ? "..." : "Apply"}
                            </button>
                          </div>
                        </div>
                      </td>

                      {/* Action Column: Core Admin Actions with Icons & Hover Tooltips */}
                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-1.5 items-center justify-center">
                          {/* Action Icons Strip with Tooltips */}
                          <div className="flex items-center gap-2">
                            {/* Action 1: Block / Activate Seller Icon Button */}
                            <button
                              type="button"
                              onClick={() => handleToggleBlockSeller(seller)}
                              disabled={isUpdating}
                              title={
                                isBlocked
                                  ? "Activate Seller Account (Restores & activates all non-deleted products)"
                                  : "Block Seller Account (Immediately deactivates all active products)"
                              }
                              className={`p-1.5 rounded-lg border transition-all duration-150 ${
                                isBlocked
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100"
                                  : "bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
                              }`}
                            >
                              {isBlocked ? (
                                <UserCheck className="w-4 h-4" />
                              ) : (
                                <UserX className="w-4 h-4" />
                              )}
                            </button>

                            {/* Action 2: Verify / Unverify Seller Icon Button */}
                            <button
                              type="button"
                              onClick={() => handleToggleVerification(seller)}
                              disabled={isUpdating}
                              title={
                                isVerified
                                  ? "Verified Seller (Click to Unverify)"
                                  : "Unverified Seller (Click to Verify)"
                              }
                              className={`p-1.5 rounded-lg border transition-all duration-150 ${
                                isVerified
                                  ? "bg-blue-50 text-blue-700 border-blue-300 hover:bg-blue-100"
                                  : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                              }`}
                            >
                              {isVerified ? (
                                <ShieldCheck className="w-4 h-4 text-blue-600" />
                              ) : (
                                <Shield className="w-4 h-4 text-gray-400" />
                              )}
                            </button>

                            {/* Action 3: Edit Commission Rate Icon Button */}
                            <button
                              type="button"
                              onClick={() => {
                                setCommissionModalSeller(seller);
                                setNewCommissionRate(seller.commissionPercentage || 10);
                                setCommissionReason("");
                              }}
                              title="Update Seller Commission Rate & Business Model"
                              className="p-1.5 rounded-lg border bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100 transition-all duration-150"
                            >
                              <Percent className="w-4 h-4 text-purple-600" />
                            </button>
                          </div>

                          {/* Last Action Taken Status indicator */}
                          {seller.lastActionTaken && (
                            <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-medium mt-0.5">
                              {seller.lastActionTaken}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Commission Rate Update Modal */}
      {commissionModalSeller && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                  <Percent className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">Update Commission Rate</h3>
                  <p className="text-xs text-gray-500">{commissionModalSeller.brand?.name || commissionModalSeller.userEmail}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCommissionModalSeller(null)}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-700 font-semibold mb-1">
                  Commission Percentage (%)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={newCommissionRate}
                    onChange={(e) => setNewCommissionRate(Number(e.target.value))}
                    className="w-full pl-3 pr-8 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 text-gray-900 font-bold"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold">%</span>
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-1">
                  Reason for Rate Change (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Special promotional rate agreement"
                  value={commissionReason}
                  onChange={(e) => setCommissionReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 text-gray-900"
                />
              </div>

              <div className="p-3 bg-purple-50 rounded-lg border border-purple-100 text-purple-800 text-[11px]">
                💡 Setting this commission percentage will automatically update the seller&apos;s business model and notify them.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setCommissionModalSeller(null)}
                disabled={savingCommission}
                className="px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveCommission}
                disabled={savingCommission}
                className="px-4 py-2 text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                {savingCommission ? "Saving..." : "Save Commission"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <SellerValidTill />
    </WithAuth>
  );
}
