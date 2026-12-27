"use client";

import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { getUrlParam, updateUrlParams } from "@/lib/utils/urlParams";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import WithAuth from "@/lib/utils/withAuth";
import toast from "@/app/lib/toast";
import SellerRequestSkeleton from "../components/skeleton/SellerRequestSkeleton";
import { formatDateTime, formatDateShortMonth } from "@/lib/utils/date";
import {
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Store,
  Phone,
  Mail,
  Building2,
  Calendar,
  RefreshCw,
  Eye,
  Copy,
  Check,
  AlertCircle,
  X,
  ArrowUpDown,
  Filter,
  ShieldCheck,
  MessageCircle,
  Trash2,
} from "lucide-react";

interface SellerRequestUser {
  _id?: string;
  name?: string;
  email?: string;
}

interface SellerRequest {
  _id: string;
  productType: string;
  phone?: string;
  company?: string;
  gstDetails?: string;
  additionalInfo?: string;
  email?: string;
  status: "pending" | "approved" | "rejected";
  createdAt?: string;
  updatedAt?: string;
  user?: SellerRequestUser;
}

type FilterStatus = "all" | "pending" | "approved" | "rejected";
type SortOption = "newest" | "oldest" | "name-asc" | "status";

const AdminSellerRequests: React.FC = () => {
  const [requests, setRequests] = useState<SellerRequest[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>(() => getUrlParam("search", ""));
  const [statusFilter, setStatusFilter] = useState<FilterStatus>(() => {
    const val = getUrlParam("status", "all");
    return ["all", "pending", "approved", "rejected"].includes(val) ? (val as FilterStatus) : "all";
  });
  const [categoryFilter, setCategoryFilter] = useState<string>(() => getUrlParam("category", "all"));
  const [sortBy, setSortBy] = useState<SortOption>(() => {
    const val = getUrlParam("sortBy", "newest");
    return ["newest", "oldest", "name-asc", "status"].includes(val) ? (val as SortOption) : "newest";
  });

  // Sync state changes with URL query parameters so refresh keeps all filters
  useEffect(() => {
    updateUrlParams(
      {
        search: searchTerm,
        status: statusFilter,
        category: categoryFilter,
        sortBy,
      },
      {
        search: "",
        status: "all",
        category: "all",
        sortBy: "newest",
      }
    );
  }, [searchTerm, statusFilter, categoryFilter, sortBy]);

  // Interactive Modal States
  const [detailModalRequest, setDetailModalRequest] = useState<SellerRequest | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    action: "approve" | "reject" | "delete";
    request: SellerRequest;
  } | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [copiedEmailId, setCopiedEmailId] = useState<string | null>(null);

  const token = useSelector((state: RootState) => state.auth.token);

  const getAuthHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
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

  const fetchRequests = async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const response = await axios.get<{ data: SellerRequest[] }>(
        `${process.env.NEXT_PUBLIC_API_URL}/seller-request/all`,
        {
          headers: getAuthHeaders(),
          withCredentials: true,
        }
      );

      const data = response.data?.data || [];
      setRequests(data);
      if (isManualRefresh) {
        toast.success("Requests refreshed successfully");
      }
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || "Failed to load seller requests");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchRequests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Extract unique categories for category dropdown filter
  const categoryOptions = useMemo(() => {
    const categories = new Set<string>();
    requests.forEach((req) => {
      if (req.productType && req.productType.trim()) {
        categories.add(req.productType.trim());
      }
    });
    return Array.from(categories).sort();
  }, [requests]);

  // Calculate high-level KPIs
  const stats = useMemo(() => {
    const total = requests.length;
    const pending = requests.filter((r) => r.status === "pending").length;
    const approved = requests.filter((r) => r.status === "approved").length;
    const rejected = requests.filter((r) => r.status === "rejected").length;
    return { total, pending, approved, rejected };
  }, [requests]);

  // Filtering & Sorting Logic
  const filteredAndSortedRequests = useMemo(() => {
    let result = [...requests];

    // Status filter
    if (statusFilter !== "all") {
      result = result.filter((req) => req.status === statusFilter);
    }

    // Category filter
    if (categoryFilter !== "all") {
      result = result.filter(
        (req) =>
          req.productType?.toLowerCase() === categoryFilter.toLowerCase()
      );
    }

    // Search query filter
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim();
      result = result.filter((req) => {
        const name = req.user?.name?.toLowerCase() || "";
        const email = (req.user?.email || req.email || "").toLowerCase();
        const phone = (req.phone || "").toLowerCase();
        const company = (req.company || "").toLowerCase();
        const productType = (req.productType || "").toLowerCase();
        const additionalInfo = (req.additionalInfo || "").toLowerCase();

        return (
          name.includes(term) ||
          email.includes(term) ||
          phone.includes(term) ||
          company.includes(term) ||
          productType.includes(term) ||
          additionalInfo.includes(term)
        );
      });
    }

    // Sorting
    result.sort((a, b) => {
      if (sortBy === "newest") {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA;
      }
      if (sortBy === "oldest") {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateA - dateB;
      }
      if (sortBy === "name-asc") {
        const nameA = a.user?.name || a.company || "";
        const nameB = b.user?.name || b.company || "";
        return nameA.localeCompare(nameB);
      }
      if (sortBy === "status") {
        const order: Record<SellerRequest["status"], number> = {
          pending: 0,
          approved: 1,
          rejected: 2,
        };
        return order[a.status] - order[b.status];
      }
      return 0;
    });

    return result;
  }, [requests, statusFilter, categoryFilter, searchTerm, sortBy]);

  // Handle Approve action
  const handleApproveConfirm = async () => {
    if (!confirmModal) return;
    const { request } = confirmModal;
    setProcessingId(request._id);

    try {
      await axios.put(
        `${process.env.NEXT_PUBLIC_API_URL}/seller-request/approve/${request._id}`,
        {},
        {
          headers: getAuthHeaders(),
          withCredentials: true,
        }
      );

      setRequests((prev) =>
        prev.map((r) =>
          r._id === request._id ? { ...r, status: "approved" } : r
        )
      );

      if (detailModalRequest?._id === request._id) {
        setDetailModalRequest((prev) =>
          prev ? { ...prev, status: "approved" } : null
        );
      }

      toast.success(
        `Seller request for ${request.user?.name || "applicant"} approved!`
      );
      setConfirmModal(null);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(
        err.response?.data?.message || "Failed to approve seller request"
      );
    } finally {
      setProcessingId(null);
    }
  };

  // Handle Reject action
  const handleRejectConfirm = async () => {
    if (!confirmModal) return;
    const { request } = confirmModal;
    setProcessingId(request._id);

    try {
      await axios.put(
        `${process.env.NEXT_PUBLIC_API_URL}/seller-request/reject/${request._id}`,
        {},
        {
          headers: getAuthHeaders(),
          withCredentials: true,
        }
      );

      setRequests((prev) =>
        prev.map((r) =>
          r._id === request._id ? { ...r, status: "rejected" } : r
        )
      );

      if (detailModalRequest?._id === request._id) {
        setDetailModalRequest((prev) =>
          prev ? { ...prev, status: "rejected" } : null
        );
      }

      toast.success(
        `Seller request for ${request.user?.name || "applicant"} rejected.`
      );
      setConfirmModal(null);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(
        err.response?.data?.message || "Failed to reject seller request"
      );
    } finally {
      setProcessingId(null);
    }
  };

  // Handle Delete action
  const handleDeleteConfirm = async () => {
    if (!confirmModal) return;
    const { request } = confirmModal;
    setProcessingId(request._id);

    try {
      await axios.delete(
        `${process.env.NEXT_PUBLIC_API_URL}/seller-request/${request._id}`,
        {
          headers: getAuthHeaders(),
          withCredentials: true,
        }
      );

      setRequests((prev) => prev.filter((r) => r._id !== request._id));

      if (detailModalRequest?._id === request._id) {
        setDetailModalRequest(null);
      }

      toast.success(
        `Seller request for ${request.user?.name || "applicant"} deleted successfully.`
      );
      setConfirmModal(null);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(
        err.response?.data?.message || "Failed to delete seller request"
      );
    } finally {
      setProcessingId(null);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedEmailId(id);
    toast.success("Email copied to clipboard");
    setTimeout(() => {
      setCopiedEmailId(null);
    }, 2000);
  };

  const getStatusBadge = (status: SellerRequest["status"]) => {
    switch (status) {
      case "approved":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Approved
          </span>
        );
      case "rejected":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3.5 h-3.5 text-rose-600" />
            Not Approved
          </span>
        );
      case "pending":
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 animate-pulse">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            Pending Review
          </span>
        );
    }
  };

  const getApplicantInitials = (name?: string, fallback = "AP") => {
    if (!name) return fallback;
    const parts = name.trim().split(" ");
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  if (loading) return <SellerRequestSkeleton />;

  return (
    <div className="w-full min-h-screen p-4 sm:p-6 lg:p-8 bg-slate-50/60 font-sans">
      <div className="w-full space-y-6">
        {/* Page Top Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#F6550C]/10 flex items-center justify-center text-[#F6550C]">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  Seller Onboarding Requests
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Review and verify industrial vendor applications, verify vendor credentials, and approve marketplace selling rights.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => fetchRequests(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition shadow-sm hover:border-slate-300 disabled:opacity-60"
            >
              <RefreshCw
                className={`w-4 h-4 text-slate-500 ${
                  refreshing ? "animate-spin text-[#F6550C]" : ""
                }`}
              />
              <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
            </button>
          </div>
        </div>

        {/* Dynamic Metric KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Requests */}
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`p-5 rounded-2xl border transition-all text-left group bg-white ${
              statusFilter === "all"
                ? "ring-2 ring-[#F6550C] border-[#F6550C]/30 shadow-md"
                : "border-slate-200 hover:border-slate-300 hover:shadow-sm"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Total Requests
              </span>
              <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600 group-hover:bg-[#F6550C]/10 group-hover:text-[#F6550C] transition">
                <Store className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-bold text-slate-900">
                {stats.total}
              </span>
              <span className="text-xs text-slate-400">Applications</span>
            </div>
          </button>

          {/* Pending Review */}
          <button
            type="button"
            onClick={() => setStatusFilter("pending")}
            className={`p-5 rounded-2xl border transition-all text-left group bg-white ${
              statusFilter === "pending"
                ? "ring-2 ring-amber-500 border-amber-400 shadow-md"
                : "border-slate-200 hover:border-amber-200 hover:shadow-sm"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-amber-700 uppercase tracking-wider">
                Pending Review
              </span>
              <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 group-hover:bg-amber-100 transition">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-bold text-amber-600">
                {stats.pending}
              </span>
              <span className="text-xs font-medium text-amber-600/80 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200/60">
                Action Needed
              </span>
            </div>
          </button>

          {/* Approved */}
          <button
            type="button"
            onClick={() => setStatusFilter("approved")}
            className={`p-5 rounded-2xl border transition-all text-left group bg-white ${
              statusFilter === "approved"
                ? "ring-2 ring-emerald-500 border-emerald-400 shadow-md"
                : "border-slate-200 hover:border-emerald-200 hover:shadow-sm"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">
                Approved Sellers
              </span>
              <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 group-hover:bg-emerald-100 transition">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-bold text-emerald-600">
                {stats.approved}
              </span>
              <span className="text-xs text-emerald-600/80">Active</span>
            </div>
          </button>

          {/* Not Approved */}
          <button
            type="button"
            onClick={() => setStatusFilter("rejected")}
            className={`p-5 rounded-2xl border transition-all text-left group bg-white ${
              statusFilter === "rejected"
                ? "ring-2 ring-rose-500 border-rose-400 shadow-md"
                : "border-slate-200 hover:border-rose-200 hover:shadow-sm"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-rose-700 uppercase tracking-wider">
                Not Approved
              </span>
              <div className="w-9 h-9 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600 group-hover:bg-rose-100 transition">
                <XCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-bold text-rose-600">
                {stats.rejected}
              </span>
              <span className="text-xs text-rose-500/80">Closed</span>
            </div>
          </button>
        </div>

        {/* Search, Filter Tabs & Control Toolbar */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
          {/* Search, Status & Category Filter Row */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            {/* Search Input */}
            <div className="sm:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search by vendor name, email, phone, company, or category..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#F6550C] focus:border-[#F6550C] transition shadow-xs"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-full"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Status Filter */}
            <div className="sm:col-span-3">
              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as FilterStatus)}
                  className="w-full appearance-none pl-3.5 pr-8 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#F6550C] focus:border-[#F6550C] transition cursor-pointer"
                >
                  <option value="all">All Statuses ({stats.total})</option>
                  <option value="pending">Pending Review ({stats.pending})</option>
                  <option value="approved">Approved ({stats.approved})</option>
                  <option value="rejected">Not Approved ({stats.rejected})</option>
                </select>
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Category Filter */}
            <div className="sm:col-span-2">
              <div className="relative">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full appearance-none pl-3.5 pr-8 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#F6550C] focus:border-[#F6550C] transition cursor-pointer"
                >
                  <option value="all">All Categories</option>
                  {categoryOptions.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <Filter className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Sort Select */}
            <div className="sm:col-span-2">
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="w-full appearance-none pl-3.5 pr-8 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#F6550C] focus:border-[#F6550C] transition cursor-pointer"
                >
                  <option value="newest">Sort: Newest</option>
                  <option value="oldest">Sort: Oldest</option>
                  <option value="name-asc">Sort: Name (A-Z)</option>
                  <option value="status">Sort: Pending</option>
                </select>
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Active Filter Indicators */}
          {(searchTerm || statusFilter !== "all" || categoryFilter !== "all") && (
            <div className="flex items-center gap-2 pt-2 text-xs text-slate-500 flex-wrap">
              <span>Showing filtered results:</span>
              <span className="font-semibold text-slate-800">
                {filteredAndSortedRequests.length} of {requests.length} applications
              </span>
              <button
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("all");
                  setCategoryFilter("all");
                }}
                className="ml-auto text-[#F6550C] hover:underline font-medium inline-flex items-center gap-1"
              >
                Reset filters
              </button>
            </div>
          )}
        </div>

        {/* Content Section: Empty or Results */}
        {filteredAndSortedRequests.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center shadow-xs">
            <div className="w-16 h-16 rounded-2xl bg-orange-50 text-[#F6550C] flex items-center justify-center mx-auto mb-4 border border-orange-100">
              <Store className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              No seller requests found
            </h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
              {searchTerm || statusFilter !== "all" || categoryFilter !== "all"
                ? "No applications match your current search and filter criteria. Try adjusting your search term or clearing filters."
                : "There are currently no seller onboarding applications submitted on the platform."}
            </p>
            {(searchTerm || statusFilter !== "all" || categoryFilter !== "all") && (
              <button
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("all");
                  setCategoryFilter("all");
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F6550C] hover:bg-[#E04900] text-white text-sm font-semibold transition shadow-xs"
              >
                Clear all filters
              </button>
            )}
          </div>
        ) : (
          /* ========================================================================= */
          /* ADMINISTRATIVE ROW / TABLE VIEW (FULL-WIDTH)                              */
          /* ========================================================================= */
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden w-full">
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-slate-50/80 text-xs uppercase font-semibold text-slate-500 border-b border-slate-200">
                  <tr>
                    <th scope="col" className="px-6 py-4">
                      Applicant & Enterprise
                    </th>
                    <th scope="col" className="px-6 py-4">
                      Category Focus
                    </th>
                    <th scope="col" className="px-6 py-4">
                      Contact Information
                    </th>
                    <th scope="col" className="px-6 py-4">
                      Proposal / Notes
                    </th>
                    <th scope="col" className="px-6 py-4">
                      Applied Date
                    </th>
                    <th scope="col" className="px-6 py-4">
                      Decision Status
                    </th>
                    <th scope="col" className="px-6 py-4 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAndSortedRequests.map((request) => {
                    const applicantName = request.user?.name || "Independent Vendor";
                    const applicantEmail = request.user?.email || request.email || "-";
                    const cleanPhone = (request.phone || "").replace(/[^0-9+]/g, "");

                    return (
                      <tr
                        key={request._id}
                        className="hover:bg-slate-50/80 transition group"
                      >
                        {/* Applicant Column */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white font-bold flex items-center justify-center text-xs shrink-0 shadow-xs">
                              {getApplicantInitials(applicantName)}
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 truncate">
                                {applicantName}
                              </p>
                              {request.company ? (
                                <p className="text-xs text-slate-500 font-medium truncate flex items-center gap-1 mt-0.5">
                                  <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                                  <span className="truncate">{request.company}</span>
                                </p>
                              ) : (
                                <p className="text-xs text-slate-400 italic mt-0.5">
                                  Individual Seller
                                </p>
                              )}
                              {request.gstDetails && (
                                <p className="text-[11px] font-mono text-slate-500 font-medium truncate flex items-center gap-1 mt-0.5">
                                  <span className="text-slate-400">GST:</span>
                                  <span>{request.gstDetails}</span>
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Category Focus Column */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-50 text-[#F6550C] text-xs font-semibold border border-orange-200/60">
                            <Store className="w-3 h-3 shrink-0" />
                            <span>{request.productType || "Industrial Products"}</span>
                          </span>
                        </td>

                        {/* Contact Column */}
                        <td className="px-6 py-4">
                          <div className="space-y-1.5 text-xs">
                            <div className="flex items-center gap-2">
                              {request.phone ? (
                                <>
                                  <a
                                    href={`tel:${cleanPhone}`}
                                    className="text-slate-800 font-mono hover:text-[#F6550C] transition"
                                  >
                                    {request.phone}
                                  </a>
                                  <a
                                    href={`https://wa.me/${cleanPhone.replace("+", "")}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-0.5 text-[11px] text-emerald-600 hover:text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-medium transition"
                                    title="WhatsApp Chat"
                                  >
                                    <MessageCircle className="w-3 h-3" />
                                    <span>WA</span>
                                  </a>
                                </>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 text-slate-500">
                              <span className="truncate max-w-[180px]" title={applicantEmail}>
                                {applicantEmail}
                              </span>
                              {applicantEmail !== "-" && (
                                <button
                                  onClick={() => copyToClipboard(applicantEmail, request._id)}
                                  className="text-slate-400 hover:text-slate-700 p-0.5 rounded transition"
                                  title="Copy Email"
                                >
                                  {copiedEmailId === request._id ? (
                                    <Check className="w-3 h-3 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Proposal / Notes Column */}
                        <td className="px-6 py-4 max-w-xs">
                          {request.additionalInfo ? (
                            <button
                              type="button"
                              onClick={() => setDetailModalRequest(request)}
                              className="text-left group/note block w-full"
                              title="Click to view full proposal"
                            >
                              <p className="text-xs text-slate-600 line-clamp-2 italic group-hover/note:text-slate-900 group-hover/note:underline transition">
                                &ldquo;{request.additionalInfo}&rdquo;
                              </p>
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400 italic">
                              No notes provided
                            </span>
                          )}
                        </td>

                        {/* Submission Date Column */}
                        <td className="px-6 py-4 text-xs text-slate-600 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>
                              {request.createdAt
                                ? formatDateShortMonth(request.createdAt)
                                : "Recently"}
                            </span>
                          </div>
                        </td>

                        {/* Decision Status Column */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(request.status)}
                        </td>

                        {/* Actions Column */}
                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            {request.status === "pending" && (
                              <>
                                <button
                                  onClick={() =>
                                    setConfirmModal({
                                      action: "reject",
                                      request,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-xl border border-rose-200 text-rose-600 bg-white hover:bg-rose-50 transition shadow-2xs"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  <span>Reject</span>
                                </button>
                                <button
                                  onClick={() =>
                                    setConfirmModal({
                                      action: "approve",
                                      request,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-xl bg-[#F6550C] hover:bg-[#E04900] text-white transition shadow-xs hover:shadow"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Approve</span>
                                </button>
                              </>
                            )}

                            <button
                              onClick={() => setDetailModalRequest(request)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition border border-slate-200/80"
                              title="View Application Details"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span className="hidden xl:inline">Details</span>
                            </button>

                            <button
                              onClick={() =>
                                setConfirmModal({
                                  action: "delete",
                                  request,
                                })
                              }
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 transition border border-transparent hover:border-rose-200"
                              title="Delete Request"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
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
      </div>

      {/* ========================================================================= */}
      {/* VENDOR APPLICATION DOSSIER MODAL                                          */}
      {/* ========================================================================= */}
      {detailModalRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 flex items-start justify-between gap-4 sticky top-0 bg-white/95 backdrop-blur-md z-10">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 text-white font-bold flex items-center justify-center text-sm shadow-xs shrink-0">
                  {getApplicantInitials(detailModalRequest.user?.name)}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {detailModalRequest.user?.name || "Seller Applicant"}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Application ID: <span className="font-mono">{detailModalRequest._id}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div>{getStatusBadge(detailModalRequest.status)}</div>
                <button
                  onClick={() => setDetailModalRequest(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-6">
              {/* Credentials Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    Product Focus
                  </span>
                  <p className="text-sm font-bold text-slate-900">
                    {detailModalRequest.productType}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    Company / Trade Name
                  </span>
                  <p className="text-sm font-bold text-slate-900">
                    {detailModalRequest.company || "Individual Vendor"}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    Contact Phone Number
                  </span>
                  <p className="text-sm font-semibold font-mono text-slate-900">
                    {detailModalRequest.phone || "Not provided"}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    Contact Email Address
                  </span>
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {detailModalRequest.user?.email || detailModalRequest.email || "Not provided"}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1 sm:col-span-2">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    GST Details / GSTIN
                  </span>
                  <p className="text-sm font-semibold font-mono text-slate-900">
                    {detailModalRequest.gstDetails || "Not provided / Unregistered"}
                  </p>
                </div>
              </div>

              {/* Full Proposal / Additional Info */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Vendor Background & Manufacturing Capabilities
                </span>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                  {detailModalRequest.additionalInfo || (
                    <span className="italic text-slate-400">
                      No additional vendor notes submitted.
                    </span>
                  )}
                </div>
              </div>

              {/* Timeline Metadata */}
              <div className="grid grid-cols-2 gap-4 text-xs text-slate-500 pt-2 border-t border-slate-100">
                <div>
                  <span className="font-semibold text-slate-700">Submitted:</span>{" "}
                  {detailModalRequest.createdAt
                    ? formatDateTime(detailModalRequest.createdAt)
                    : "N/A"}
                </div>
                <div>
                  <span className="font-semibold text-slate-700">Last Updated:</span>{" "}
                  {detailModalRequest.updatedAt
                    ? formatDateTime(detailModalRequest.updatedAt)
                    : "N/A"}
                </div>
              </div>
            </div>

            {/* Modal Action Bar */}
            <div className="p-6 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setDetailModalRequest(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-sm font-medium hover:bg-white transition"
                >
                  Close Dossier
                </button>
                <button
                  onClick={() => {
                    setConfirmModal({
                      action: "delete",
                      request: detailModalRequest,
                    });
                  }}
                  className="px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 text-sm font-medium hover:bg-rose-50 transition inline-flex items-center gap-1.5"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Request</span>
                </button>
              </div>

              {detailModalRequest.status === "pending" && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setConfirmModal({
                        action: "reject",
                        request: detailModalRequest,
                      });
                    }}
                    className="px-4 py-2 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 text-sm font-semibold transition"
                  >
                    Reject Application
                  </button>
                  <button
                    onClick={() => {
                      setConfirmModal({
                        action: "approve",
                        request: detailModalRequest,
                      });
                    }}
                    className="px-5 py-2 rounded-xl bg-[#F6550C] hover:bg-[#E04900] text-white text-sm font-semibold transition shadow-xs"
                  >
                    Approve Seller
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ACTION CONFIRMATION MODAL                                                 */}
      {/* ========================================================================= */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3.5">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                  confirmModal.action === "approve"
                    ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                    : confirmModal.action === "delete"
                    ? "bg-rose-100 text-rose-700 border border-rose-300"
                    : "bg-rose-50 text-rose-600 border border-rose-200"
                }`}
              >
                {confirmModal.action === "approve" ? (
                  <CheckCircle2 className="w-6 h-6" />
                ) : confirmModal.action === "delete" ? (
                  <Trash2 className="w-6 h-6" />
                ) : (
                  <AlertCircle className="w-6 h-6" />
                )}
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {confirmModal.action === "approve"
                    ? "Approve Vendor Onboarding?"
                    : confirmModal.action === "delete"
                    ? "Delete Seller Request?"
                    : "Decline Seller Application?"}
                </h3>
                <p className="text-xs text-slate-500">
                  Applicant:{" "}
                  <span className="font-semibold text-slate-800">
                    {confirmModal.request.user?.name || "Applicant"}
                  </span>
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              {confirmModal.action === "approve"
                ? `This will grant full vendor listing privileges on IndustryGuru to ${
                    confirmModal.request.user?.name || "this applicant"
                  }. An automated transactional onboarding email and WhatsApp notification will be sent immediately.`
                : confirmModal.action === "delete"
                ? `Are you sure you want to permanently delete this application for ${
                    confirmModal.request.user?.name || "this applicant"
                  } (${
                    confirmModal.request.user?.email || confirmModal.request.email || "vendor"
                  })? This action cannot be undone.`
                : `Are you sure you want to decline this application? An automated notification email and WhatsApp message with support details will be dispatched.`}
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={processingId !== null}
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={processingId !== null}
                onClick={
                  confirmModal.action === "approve"
                    ? handleApproveConfirm
                    : confirmModal.action === "delete"
                    ? handleDeleteConfirm
                    : handleRejectConfirm
                }
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-semibold transition shadow-xs disabled:opacity-60 ${
                  confirmModal.action === "approve"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-rose-600 hover:bg-rose-700"
                }`}
              >
                {processingId === confirmModal.request._id ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : confirmModal.action === "approve" ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Yes, Approve Seller</span>
                  </>
                ) : confirmModal.action === "delete" ? (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Yes, Delete Request</span>
                  </>
                ) : (
                  <>
                    <X className="w-4 h-4" />
                    <span>Yes, Reject Application</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function ProtectedSellerRequestsPage() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <AdminSellerRequests />
    </WithAuth>
  );
}
