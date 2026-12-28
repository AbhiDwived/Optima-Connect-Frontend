"use client";

import React, { useEffect, useMemo, useState, useRef } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getUrlParam, getUrlNumberParam, updateUrlParams } from "@/lib/utils/urlParams";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import WithAuth from "@/lib/utils/withAuth";
import toast from "@/app/lib/toast";
import UserTableSkeleton from "../components/skeleton/UserTableSkeleton";
import { formatDateShortMonth, formatDateTime } from "@/lib/utils/date";
import {
  Users,
  Search,
  RefreshCw,
  Store,
  Shield,
  Footprints,
  User as UserIcon,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Eye,
  Trash2,
  Copy,
  Check,
  X,
  ArrowUpDown,
  Building2,
  MessageCircle,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Activity,
  Radio,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Download,
} from "lucide-react";

export interface UserType {
  _id: string;
  name: string;
  email: string;
  role: "user" | "admin" | "seller" | "marketing";
  phone?: string;
  address?: string;
  gender?: "male" | "female";
  isEmailVerified?: boolean;
  isPhoneVerified?: boolean;
  companyName?: string;
  legalName?: string;
  gstin?: string;
  pan?: string;
  cin?: string;
  billingAddress?: {
    name?: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    phone?: string;
  };
  createdAt?: string;
  updatedAt?: string;
  lastActiveAt?: string;
  lastActiveDevice?: string;
}

type RoleFilter = "all" | "active" | "user" | "seller" | "admin";
type SortOption = "recently-active" | "newest" | "oldest" | "name-asc" | "role";

const UserViewPage = () => {
  const [users, setUsers] = useState<UserType[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>(() => getUrlParam("search", ""));
  const [roleFilter, setRoleFilter] = useState<RoleFilter>(() => {
    const val = getUrlParam("role", "all");
    return ["all", "active", "user", "seller", "admin"].includes(val) ? (val as RoleFilter) : "all";
  });
  const [sortBy, setSortBy] = useState<SortOption>(() => {
    const val = getUrlParam("sortBy", "recently-active");
    return ["recently-active", "newest", "oldest", "name-asc", "role"].includes(val) ? (val as SortOption) : "recently-active";
  });

  // Pagination & Server Stats State (Persisted across refresh)
  const [currentPage, setCurrentPage] = useState<number>(() => getUrlNumberParam("page", 1));
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalUsers, setTotalUsers] = useState<number>(0);
  const [serverStats, setServerStats] = useState<{
    total: number;
    online: number;
    customers: number;
    sellers: number;
    admins: number;
  } | null>(null);

  // Interactive Modal States
  const [detailModalUser, setDetailModalUser] = useState<UserType | null>(null);
  const [deleteModalUser, setDeleteModalUser] = useState<UserType | null>(null);
  const [makeSellerModalUser, setMakeSellerModalUser] = useState<UserType | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [copiedEmailId, setCopiedEmailId] = useState<string | null>(null);

  const router = useRouter();
  const token = useSelector((state: RootState) => state.auth.token);
  const currentUser = useSelector((state: RootState) => state.auth.user);
  const isInitialized = useSelector((state: RootState) => state.auth.isInitialized);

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

  const abortControllerRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef<boolean>(false);

  const fetchUsers = async (
    isManualRefresh = false,
    pageToFetch = currentPage,
    currentSearch = searchQuery,
    currentRole = roleFilter,
    currentSort = sortBy
  ) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;
    inFlightRef.current = true;

    if (isManualRefresh) {
      setRefreshing(true);
    } else if (users.length === 0) {
      setLoading(true);
    }

    try {
      const params = new URLSearchParams();
      params.append("page", String(pageToFetch));
      params.append("limit", "36");
      if (currentSearch.trim()) params.append("searchTerm", currentSearch.trim());
      if (currentRole && currentRole !== "all") params.append("role", currentRole);
      if (currentSort) params.append("sortBy", currentSort);

      const response = await axios.get<{
        data: UserType[];
        meta?: {
          page: number;
          limit: number;
          total: number;
          totalPage: number;
          stats?: {
            total: number;
            online: number;
            customers: number;
            sellers: number;
            admins: number;
          };
        };
      }>(
        `${process.env.NEXT_PUBLIC_API_URL}/users?${params.toString()}`,
        {
          headers: getAuthHeaders(),
          withCredentials: true,
          signal: controller.signal,
        }
      );
      if (controller.signal.aborted) return;
      const data = response.data?.data || [];
      setUsers(data);
      if (response.data?.meta) {
        setCurrentPage(response.data.meta.page);
        setTotalPages(response.data.meta.totalPage || 1);
        setTotalUsers(response.data.meta.total || 0);
        if (response.data.meta.stats) {
          setServerStats(response.data.meta.stats);
        }
      }
      if (isManualRefresh) {
        toast.success("Users refreshed successfully");
      }
    } catch (error: unknown) {
      const err = error as { code?: string; name?: string; response?: { data?: { message?: string } } };
      if (axios.isCancel(error) || err?.code === "ERR_CANCELED" || err?.name === "CanceledError") {
        return;
      }
      toast.error(err.response?.data?.message || "Failed to load users");
    } finally {
      if (abortControllerRef.current === controller) {
        inFlightRef.current = false;
        setLoading(false);
        setRefreshing(false);
      }
    }
  };

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages || newPage === currentPage) return;
    setCurrentPage(newPage);
    fetchUsers(false, newPage, searchQuery, roleFilter, sortBy);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    if (!isInitialized) return;
    if (!currentUser || currentUser.role !== "admin") {
      router.push("/login");
      return;
    }
    fetchUsers(false, 1, searchQuery, roleFilter, sortBy);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router, currentUser, isInitialized, token]);

  const isInitialMount = useRef(true);

  // Sync state changes with URL query parameters so refresh keeps all filters
  useEffect(() => {
    updateUrlParams(
      {
        search: searchQuery,
        role: roleFilter,
        sortBy,
        page: currentPage,
      },
      {
        search: "",
        role: "all",
        sortBy: "recently-active",
        page: 1,
      }
    );
  }, [searchQuery, roleFilter, sortBy, currentPage]);

  // Debounced search and filter triggers (resets to page 1, except on initial mount)
  useEffect(() => {
    if (!isInitialized || !currentUser || currentUser.role !== "admin") return;
    if (isInitialMount.current) {
      isInitialMount.current = false;
      fetchUsers(false, currentPage, searchQuery, roleFilter, sortBy);
      return;
    }
    const timer = setTimeout(() => {
      setCurrentPage(1);
      fetchUsers(false, 1, searchQuery, roleFilter, sortBy);
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, roleFilter, sortBy]);

  // Periodic background refresh for continuous activity monitoring (every 30 seconds)
  useEffect(() => {
    if (!isInitialized || !currentUser || currentUser.role !== "admin") return;
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible" && !inFlightRef.current) {
        fetchUsers(false, currentPage, searchQuery, roleFilter, sortBy);
      }
    }, 30000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInitialized, currentUser, currentPage, searchQuery, roleFilter, sortBy]);

  // Helper to reliably get the registered Date for any user (from createdAt or MongoDB ObjectId)
  const getUserRegisteredDate = (user: UserType): Date | null => {
    if (user.createdAt) {
      const d = new Date(user.createdAt);
      if (!isNaN(d.getTime())) return d;
    }
    // Extract exact registration timestamp from MongoDB ObjectId (first 8 hex characters)
    if (user._id && user._id.length >= 8) {
      const timestamp = parseInt(user._id.substring(0, 8), 16) * 1000;
      if (!isNaN(timestamp) && timestamp > 0) {
        const d = new Date(timestamp);
        if (!isNaN(d.getTime())) return d;
      }
    }
    return null;
  };

  const formatRegisteredDate = (user: UserType): string => {
    const d = getUserRegisteredDate(user);
    if (!d) return "N/A";
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatRegisteredTime = (user: UserType): string => {
    const d = getUserRegisteredDate(user);
    if (!d) return "";
    return d.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const formatRegisteredDateTime = (user: UserType): string => {
    const d = getUserRegisteredDate(user);
    if (!d) return "N/A";
    return `${formatRegisteredDate(user)}, ${formatRegisteredTime(user)}`;
  };

  // Activity & Live Presence Helpers
  const getUserLastActiveDate = (user: UserType): Date | null => {
    if (user.lastActiveAt) {
      const d = new Date(user.lastActiveAt);
      if (!isNaN(d.getTime())) return d;
    }
    return null;
  };

  const isUserOnline = (user: UserType, thresholdMinutes = 3): boolean => {
    const d = getUserLastActiveDate(user);
    if (!d) return false;
    const diffMs = Date.now() - d.getTime();
    return diffMs >= 0 && diffMs <= thresholdMinutes * 60 * 1000;
  };

  const formatActivityStatus = (user: UserType) => {
    const d = getUserLastActiveDate(user);
    if (!d) {
      return {
        isOnline: false,
        hasRecord: false,
        label: "Never Active",
        relative: "Never active",
        formattedTime: "No activity recorded",
        full: "No activity recorded yet",
      };
    }

    const now = Date.now();
    const diffMs = now - d.getTime();
    const isOnline = diffMs >= 0 && diffMs <= 3 * 60 * 1000;

    const diffMinutes = Math.floor(diffMs / (60 * 1000));
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    let relative = "";
    if (isOnline) {
      relative = "Active Now";
    } else if (diffMinutes < 1) {
      relative = "Just now";
    } else if (diffMinutes < 60) {
      relative = `${diffMinutes}m ago`;
    } else if (diffHours < 24) {
      relative = `${diffHours}h ago`;
    } else if (diffDays === 1) {
      relative = "Yesterday";
    } else if (diffDays < 7) {
      relative = `${diffDays}d ago`;
    } else {
      relative = d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      });
    }

    const formattedTime = d.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

    const fullDate = d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    return {
      isOnline,
      hasRecord: true,
      label: isOnline ? "Online" : "Offline",
      relative,
      formattedTime: diffDays === 0 ? `Today at ${formattedTime}` : `${fullDate}, ${formattedTime}`,
      full: `${fullDate} at ${formattedTime}`,
    };
  };

  const formatDeviceShort = (deviceInfo?: string): string => {
    if (!deviceInfo) return "";
    const lower = deviceInfo.toLowerCase();
    let os = "";
    if (lower.includes("mac")) os = "macOS";
    else if (lower.includes("win")) os = "Windows";
    else if (lower.includes("android")) os = "Android";
    else if (lower.includes("iphone") || lower.includes("ipad")) os = "iOS";
    else if (lower.includes("linux")) os = "Linux";

    let browser = "";
    if (lower.includes("chrome") && !lower.includes("edg")) browser = "Chrome";
    else if (lower.includes("firefox")) browser = "Firefox";
    else if (lower.includes("safari") && !lower.includes("chrome")) browser = "Safari";
    else if (lower.includes("edg")) browser = "Edge";

    if (browser && os) return `${browser} • ${os}`;
    if (browser) return browser;
    if (os) return os;
    return "Web Client";
  };

  // High-level statistics
  const stats = useMemo(() => {
    if (serverStats) return serverStats;
    const total = totalUsers || users.length;
    const online = users.filter((u) => isUserOnline(u)).length;
    const customers = users.filter((u) => u.role === "user").length;
    const sellers = users.filter((u) => u.role === "seller").length;
    const admins = users.filter((u) => u.role === "admin").length;
    return { total, online, customers, sellers, admins };
  }, [serverStats, totalUsers, users]);

  // Paginated user records received directly from backend
  const filteredAndSortedUsers = users;

  // Handle Make Seller role elevation
  const handleMakeSellerConfirm = async () => {
    if (!makeSellerModalUser) return;
    const userId = makeSellerModalUser._id;
    setProcessingId(userId);

    try {
      await axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/users/${userId}/role/seller`,
        {},
        {
          headers: getAuthHeaders(),
          withCredentials: true,
        }
      );

      setUsers((prev) =>
        prev.map((u) => (u._id === userId ? { ...u, role: "seller" } : u))
      );

      if (detailModalUser?._id === userId) {
        setDetailModalUser((prev) => (prev ? { ...prev, role: "seller" } : null));
      }

      toast.success(`${makeSellerModalUser.name} is now a registered Seller!`);
      setMakeSellerModalUser(null);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || "Failed to elevate user to seller");
    } finally {
      setProcessingId(null);
    }
  };

  // Handle User Deletion
  const handleDeleteUserConfirm = async () => {
    if (!deleteModalUser) return;
    const userId = deleteModalUser._id;

    if (deleteModalUser.role === "admin") {
      toast.error("Administrators cannot be deleted.");
      setDeleteModalUser(null);
      return;
    }

    setProcessingId(userId);

    try {
      await axios.delete(`${process.env.NEXT_PUBLIC_API_URL}/users/${userId}`, {
        headers: getAuthHeaders(),
        withCredentials: true,
      });

      setUsers((prev) => prev.filter((u) => u._id !== userId));

      if (detailModalUser?._id === userId) {
        setDetailModalUser(null);
      }

      toast.success(`User ${deleteModalUser.name} deleted successfully.`);
      setDeleteModalUser(null);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || "Failed to delete user");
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

  const getUserInitials = (name?: string, fallback = "US") => {
    if (!name) return fallback;
    const parts = name.trim().split(" ");
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const handleExportCSV = () => {
    if (!users || users.length === 0) {
      toast.error("No users to export");
      return;
    }
    const headers = [
      "User ID",
      "Name",
      "Email",
      "Phone",
      "Role",
      "Company",
      "Address",
      "Registered Date",
      "Activity Status",
    ];
    const rows = filteredAndSortedUsers.map((u) => [
      u._id,
      `"${(u.name || "").replace(/"/g, '""')}"`,
      `"${(u.email || "").replace(/"/g, '""')}"`,
      `"${(u.phone || "").replace(/"/g, '""')}"`,
      u.role || "user",
      `"${(u.companyName || u.legalName || "").replace(/"/g, '""')}"`,
      `"${(u.address || "").replace(/"/g, '""')}"`,
      `"${formatRegisteredDateTime(u)}"`,
      `"${formatActivityStatus(u).full}"`,
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `optima_users_page_${currentPage}_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Exported ${filteredAndSortedUsers.length} users to CSV`);
  };

  const getRoleBadge = (role: UserType["role"]) => {
    switch (role) {
      case "admin":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            <Shield className="w-3 h-3 text-purple-600" />
            Admin
          </span>
        );
      case "seller":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-orange-50 text-[#F6550C] border border-orange-200">
            <Store className="w-3 h-3 text-[#F6550C]" />
            Seller
          </span>
        );
      case "marketing":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            Marketing
          </span>
        );
      case "user":
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
            <UserIcon className="w-3 h-3 text-slate-500" />
            Customer
          </span>
        );
    }
  };

  if (loading) return <UserTableSkeleton />;

  return (
    <div className="w-full min-h-screen p-4 sm:p-6 lg:p-8 bg-slate-50/50 font-sans">
      <div className="w-full space-y-5">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200/80">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Users Directory
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                {totalUsers} accounts
              </span>
              {stats.online > 0 && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  {stats.online} online now
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Manage platform accounts, monitor real-time user presence, grant seller privileges, and audit contacts.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={handleExportCSV}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-medium transition shadow-2xs hover:border-slate-300"
              title="Export visible users to CSV file"
            >
              <Download className="w-4 h-4 text-slate-500" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={() => fetchUsers(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-medium transition shadow-2xs hover:border-slate-300 disabled:opacity-60"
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

        {/* Compact Modern KPI Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {/* Total Users */}
          <button
            type="button"
            onClick={() => setRoleFilter("all")}
            className={`p-4 rounded-xl border text-left transition-all ${
              roleFilter === "all"
                ? "bg-slate-900 text-white border-slate-900 shadow-md ring-2 ring-slate-900/20"
                : "bg-white text-slate-800 border-slate-200/80 hover:border-slate-300 shadow-2xs hover:shadow-xs"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-semibold uppercase tracking-wider ${roleFilter === "all" ? "text-slate-300" : "text-slate-500"}`}>
                Total Accounts
              </span>
              <Users className={`w-4 h-4 ${roleFilter === "all" ? "text-slate-300" : "text-slate-400"}`} />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold tracking-tight">{stats.total}</span>
              <span className={`text-[11px] ${roleFilter === "all" ? "text-slate-300" : "text-slate-400"}`}>All Users</span>
            </div>
          </button>

          {/* Active Now */}
          <button
            type="button"
            onClick={() => setRoleFilter("active")}
            className={`p-4 rounded-xl border text-left transition-all ${
              roleFilter === "active"
                ? "bg-emerald-600 text-white border-emerald-600 shadow-md ring-2 ring-emerald-500/20"
                : "bg-white text-slate-800 border-slate-200/80 hover:border-emerald-300 shadow-2xs hover:shadow-xs"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 ${roleFilter === "active" ? "text-emerald-100" : "text-emerald-700"}`}>
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                Active Now
              </span>
              <Radio className={`w-4 h-4 ${roleFilter === "active" ? "text-emerald-100" : "text-emerald-500"}`} />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className={`text-2xl font-bold tracking-tight ${roleFilter === "active" ? "text-white" : "text-emerald-600"}`}>
                {stats.online}
              </span>
              <span className={`text-[11px] ${roleFilter === "active" ? "text-emerald-100" : "text-emerald-600/70"}`}>Live Presence</span>
            </div>
          </button>

          {/* Customers */}
          <button
            type="button"
            onClick={() => setRoleFilter("user")}
            className={`p-4 rounded-xl border text-left transition-all ${
              roleFilter === "user"
                ? "bg-blue-600 text-white border-blue-600 shadow-md ring-2 ring-blue-500/20"
                : "bg-white text-slate-800 border-slate-200/80 hover:border-blue-200 shadow-2xs hover:shadow-xs"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-semibold uppercase tracking-wider ${roleFilter === "user" ? "text-blue-100" : "text-blue-700"}`}>
                Customers
              </span>
              <UserIcon className={`w-4 h-4 ${roleFilter === "user" ? "text-blue-100" : "text-blue-500"}`} />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className={`text-2xl font-bold tracking-tight ${roleFilter === "user" ? "text-white" : "text-blue-600"}`}>
                {stats.customers}
              </span>
              <span className={`text-[11px] ${roleFilter === "user" ? "text-blue-100" : "text-blue-600/70"}`}>Buyers</span>
            </div>
          </button>

          {/* Sellers */}
          <button
            type="button"
            onClick={() => setRoleFilter("seller")}
            className={`p-4 rounded-xl border text-left transition-all ${
              roleFilter === "seller"
                ? "bg-[#F6550C] text-white border-[#F6550C] shadow-md ring-2 ring-orange-500/20"
                : "bg-white text-slate-800 border-slate-200/80 hover:border-orange-200 shadow-2xs hover:shadow-xs"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-semibold uppercase tracking-wider ${roleFilter === "seller" ? "text-orange-100" : "text-[#F6550C]"}`}>
                Sellers
              </span>
              <Store className={`w-4 h-4 ${roleFilter === "seller" ? "text-orange-100" : "text-[#F6550C]"}`} />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className={`text-2xl font-bold tracking-tight ${roleFilter === "seller" ? "text-white" : "text-[#F6550C]"}`}>
                {stats.sellers}
              </span>
              <span className={`text-[11px] ${roleFilter === "seller" ? "text-orange-100" : "text-[#F6550C]/70"}`}>Merchants</span>
            </div>
          </button>

          {/* Staff / Admins */}
          <button
            type="button"
            onClick={() => setRoleFilter("admin")}
            className={`p-4 rounded-xl border text-left transition-all ${
              roleFilter === "admin"
                ? "bg-purple-700 text-white border-purple-700 shadow-md ring-2 ring-purple-500/20"
                : "bg-white text-slate-800 border-slate-200/80 hover:border-purple-200 shadow-2xs hover:shadow-xs"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-semibold uppercase tracking-wider ${roleFilter === "admin" ? "text-purple-100" : "text-purple-700"}`}>
                Staff / Admins
              </span>
              <Shield className={`w-4 h-4 ${roleFilter === "admin" ? "text-purple-100" : "text-purple-500"}`} />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className={`text-2xl font-bold tracking-tight ${roleFilter === "admin" ? "text-white" : "text-purple-600"}`}>
                {stats.admins}
              </span>
              <span className={`text-[11px] ${roleFilter === "admin" ? "text-purple-100" : "text-purple-600/70"}`}>Staff</span>
            </div>
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white p-3 sm:p-3.5 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by name, email, phone, company, address..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#F6550C]/20 focus:border-[#F6550C] transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-full"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            {/* Role Filter Select */}
            <div className="relative min-w-[150px] w-full sm:w-auto">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as RoleFilter)}
                className="w-full appearance-none pl-3 pr-8 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#F6550C]/20 focus:border-[#F6550C] transition cursor-pointer"
              >
                <option value="all">Role: All ({stats.total})</option>
                <option value="active">Active Now ({stats.online})</option>
                <option value="user">Customers ({stats.customers})</option>
                <option value="seller">Sellers ({stats.sellers})</option>
                <option value="admin">Staff / Admins ({stats.admins})</option>
              </select>
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* Sort Select */}
            <div className="relative min-w-[170px] w-full sm:w-auto">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="w-full appearance-none pl-3 pr-8 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#F6550C]/20 focus:border-[#F6550C] transition cursor-pointer"
              >
                <option value="recently-active">Sort: Recently Active</option>
                <option value="newest">Sort: Newest Accounts</option>
                <option value="oldest">Sort: Oldest Accounts</option>
                <option value="name-asc">Sort: Name (A-Z)</option>
                <option value="role">Sort: By Role</option>
              </select>
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {(searchQuery || roleFilter !== "all") && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setRoleFilter("all");
                }}
                className="px-3 py-2 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg border border-rose-200 transition shrink-0"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Content Section: Empty or Results */}
        {filteredAndSortedUsers.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200/80 p-12 text-center shadow-2xs">
            <div className="w-14 h-14 rounded-2xl bg-orange-50 text-[#F6550C] flex items-center justify-center mx-auto mb-3 border border-orange-100">
              <Users className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">
              No matching user accounts
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto mb-4">
              We couldn't find any registered accounts matching your search query or role filter. Try adjusting your query or reset filters.
            </p>
            {(searchQuery || roleFilter !== "all") && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setRoleFilter("all");
                }}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#F6550C] hover:bg-[#E04900] text-white text-xs font-semibold transition shadow-xs"
              >
                Clear all filters
              </button>
            )}
          </div>
        ) : (
          /* ========================================================================= */
          /* ADMINISTRATIVE FULL-WIDTH TABLE ROW VIEW                                  */
          /* ========================================================================= */
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden w-full">
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-slate-50/80 text-[11px] uppercase font-semibold text-slate-500 tracking-wider border-b border-slate-200/80">
                  <tr>
                    <th scope="col" className="px-5 py-3.5">
                      User & Enterprise
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Role
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Activity Status
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Contact Information
                    </th>
                    <th scope="col" className="px-4 py-3.5 min-w-[280px] lg:min-w-[340px]">
                      Address / Location
                    </th>
                    <th scope="col" className="px-4 py-3.5 whitespace-nowrap">
                      Registered Date
                    </th>
                    <th scope="col" className="px-5 py-3.5 text-right whitespace-nowrap">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAndSortedUsers.map((user) => {
                    const cleanPhone = (user.phone || "").replace(/[^0-9+]/g, "");
                    const activity = formatActivityStatus(user);

                    return (
                      <tr
                        key={user._id}
                        className="hover:bg-slate-50/70 transition-colors group"
                      >
                        {/* User & Enterprise Column */}
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="relative shrink-0">
                              <div
                                className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                                  user.role === "admin"
                                    ? "bg-purple-100 text-purple-700 border border-purple-200"
                                    : user.role === "seller"
                                    ? "bg-orange-100 text-[#F6550C] border border-orange-200"
                                    : "bg-slate-100 text-slate-700 border border-slate-200"
                                }`}
                              >
                                {getUserInitials(user.name)}
                              </div>
                              {activity.isOnline && (
                                <span
                                  className="absolute -bottom-0.5 -right-0.5 flex h-2.5 w-2.5"
                                  title="Active Now on Optima Connect"
                                >
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 ring-2 ring-white"></span>
                                </span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => setDetailModalUser(user)}
                                  className="font-semibold text-slate-900 text-sm hover:text-[#F6550C] transition truncate text-left"
                                >
                                  {user.name}
                                </button>
                                {user.isPhoneVerified && (
                                  <span
                                    className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1 py-0.5 rounded border border-emerald-200"
                                    title="Phone Verified"
                                  >
                                    <ShieldCheck className="w-3 h-3 text-emerald-600" />
                                    <span>Verified</span>
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-500 truncate" title={user.email}>
                                {user.email}
                              </div>
                              {user.companyName && (
                                <p className="text-[11px] text-slate-500 font-medium truncate flex items-center gap-1 mt-0.5">
                                  <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                                  <span className="truncate">{user.companyName}</span>
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Role Column */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {getRoleBadge(user.role)}
                        </td>

                        {/* Activity Status Column */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {activity.isOnline ? (
                            <div className="flex flex-col gap-0.5">
                              <span
                                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 w-fit"
                                title={user.lastActiveDevice ? `Client: ${user.lastActiveDevice}` : "Active Now"}
                              >
                                <span className="relative flex h-2 w-2">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                                </span>
                                <span>Active Now</span>
                              </span>
                              {user.lastActiveDevice && (
                                <span
                                  className="text-[11px] text-slate-400 truncate max-w-[140px] pl-1 font-mono"
                                  title={`Client: ${user.lastActiveDevice}`}
                                >
                                  {formatDeviceShort(user.lastActiveDevice)}
                                </span>
                              )}
                            </div>
                          ) : activity.hasRecord ? (
                            <div
                              className="flex flex-col gap-0.5"
                              title={`Last active: ${activity.full}${user.lastActiveDevice ? ` (${user.lastActiveDevice})` : ""}`}
                            >
                              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span>{activity.relative}</span>
                              </div>
                              <span className="text-[11px] text-slate-400 pl-5 truncate max-w-[150px]">
                                {activity.formattedTime}
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 text-xs text-slate-400 italic">
                              <Clock className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                              <span>Never active</span>
                            </div>
                          )}
                        </td>

                        {/* Contact Information Column */}
                        <td className="px-4 py-3.5">
                          <div className="space-y-1 text-xs">
                            {user.phone ? (
                              <div className="flex items-center gap-1.5">
                                <a
                                  href={`tel:${cleanPhone}`}
                                  className="text-slate-800 font-mono hover:text-[#F6550C] transition"
                                >
                                  {user.phone}
                                </a>
                                <a
                                  href={`https://wa.me/${cleanPhone.replace("+", "")}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-0.5 text-[11px] text-emerald-600 hover:text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-1.5 py-0.5 rounded font-medium transition"
                                  title="WhatsApp Chat"
                                >
                                  <MessageCircle className="w-3 h-3" />
                                  <span>WA</span>
                                </a>
                              </div>
                            ) : (
                              <span className="text-slate-400 italic">No phone</span>
                            )}

                            <div className="flex items-center gap-1.5 text-slate-500">
                              <span className="truncate max-w-[180px] font-mono text-[11px]" title={user.email}>
                                {user.email}
                              </span>
                              <button
                                onClick={() => copyToClipboard(user.email, user._id)}
                                className="text-slate-400 hover:text-slate-700 p-0.5 rounded transition"
                                title="Copy Email"
                              >
                                {copiedEmailId === user._id ? (
                                  <Check className="w-3 h-3 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          </div>
                        </td>

                        {/* Address / Location Column */}
                        <td className="px-4 py-3.5 min-w-[280px] max-w-lg lg:min-w-[340px] text-xs text-slate-600">
                          {user.address ? (
                            <div className="flex items-start gap-1.5 leading-relaxed text-slate-700">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                              <span className="line-clamp-2" title={user.address}>
                                {user.address}
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">No address recorded</span>
                          )}
                        </td>

                        {/* Registered Date Column */}
                        <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                          <div className="flex flex-col gap-0.5">
                            <div className="flex items-center gap-1.5 font-medium text-slate-800">
                              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>{formatRegisteredDate(user)}</span>
                            </div>
                            {formatRegisteredTime(user) && (
                              <span className="text-[11px] text-slate-400 pl-5">
                                {formatRegisteredTime(user)}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Actions Column */}
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {user.role !== "admin" && user.role !== "seller" && (
                              <button
                                onClick={() => setMakeSellerModalUser(user)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition shadow-2xs"
                                title="Promote user to Seller"
                              >
                                <Store className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Make Seller</span>
                              </button>
                            )}

                            <Link
                              href={`/dashboard/admin/customer-journey?userId=${user._id}`}
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-lg bg-orange-50 text-[#F6550C] border border-orange-200 hover:bg-orange-100 transition shadow-2xs"
                              title="View Customer Journey & Browsing Timeline"
                            >
                              <Footprints className="w-3.5 h-3.5" />
                              <span className="hidden xl:inline">Journey</span>
                            </Link>

                            <button
                              onClick={() => setDetailModalUser(user)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition border border-slate-200/80"
                              title="View Full Profile"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span className="hidden xl:inline">Details</span>
                            </button>

                            {user.role !== "admin" ? (
                              <button
                                onClick={() => setDeleteModalUser(user)}
                                className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition border border-transparent hover:border-rose-200"
                                title="Delete User Account"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <span
                                className="p-1 text-slate-300 cursor-not-allowed"
                                title="Protected Admin Account"
                              >
                                <Shield className="w-3.5 h-3.5" />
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

        {/* Pagination Bar */}
        {totalPages > 1 && (
          <div className="bg-white px-5 py-3.5 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs sm:text-sm text-slate-500">
              Showing{" "}
              <span className="font-semibold text-slate-900">
                {totalUsers === 0 ? 0 : (currentPage - 1) * 36 + 1}
              </span>{" "}
              to{" "}
              <span className="font-semibold text-slate-900">
                {Math.min(currentPage * 36, totalUsers)}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-slate-900">{totalUsers}</span>{" "}
              users
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* First Page */}
              <button
                onClick={() => handlePageChange(1)}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
                title="First Page"
              >
                <ChevronsLeft className="w-4 h-4" />
              </button>

              {/* Prev Page */}
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-xs sm:text-sm font-medium hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                <ChevronLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Prev</span>
              </button>

              {/* Page Numbers */}
              <div className="flex items-center gap-1">
                {(() => {
                  const pages: (number | string)[] = [];
                  const maxVisible = 5;
                  if (totalPages <= maxVisible) {
                    for (let i = 1; i <= totalPages; i++) pages.push(i);
                  } else {
                    pages.push(1);
                    if (currentPage > 3) pages.push("...");
                    const start = Math.max(2, currentPage - 1);
                    const end = Math.min(totalPages - 1, currentPage + 1);
                    for (let i = start; i <= end; i++) {
                      if (!pages.includes(i)) pages.push(i);
                    }
                    if (currentPage < totalPages - 2) pages.push("...");
                    if (!pages.includes(totalPages)) pages.push(totalPages);
                  }

                  return pages.map((p, idx) =>
                    typeof p === "number" ? (
                      <button
                        key={idx}
                        onClick={() => handlePageChange(p)}
                        className={`min-w-8 h-8 px-2 rounded-lg text-xs sm:text-sm font-semibold transition ${
                          currentPage === p
                            ? "bg-[#F6550C] text-white shadow-2xs"
                            : "border border-slate-200 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {p}
                      </button>
                    ) : (
                      <span key={idx} className="px-1 text-slate-400 text-xs">
                        ...
                      </span>
                    )
                  );
                })()}
              </div>

              {/* Next Page */}
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage >= totalPages}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-xs sm:text-sm font-medium hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>

              {/* Last Page */}
              <button
                onClick={() => handlePageChange(totalPages)}
                disabled={currentPage >= totalPages}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
                title="Last Page"
              >
                <ChevronsRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* USER PROFILE DOSSIER MODAL                                                */}
      {/* ========================================================================= */}
      {detailModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 flex items-start justify-between gap-4 sticky top-0 bg-white/95 backdrop-blur-md z-10">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 text-white font-bold flex items-center justify-center text-sm shadow-xs shrink-0">
                  {getUserInitials(detailModalUser.name)}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {detailModalUser.name}
                  </h2>
                  <p className="text-xs text-slate-500">
                    User ID: <span className="font-mono">{detailModalUser._id}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div>{getRoleBadge(detailModalUser.role)}</div>
                <button
                  onClick={() => setDetailModalUser(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-6">
              {/* Verification & Security Badges */}
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${
                    detailModalUser.isPhoneVerified
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {detailModalUser.isPhoneVerified ? "Phone Verified" : "Phone Unverified"}
                </span>

                <span
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${
                    detailModalUser.isEmailVerified
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" />
                  {detailModalUser.isEmailVerified ? "Email Verified" : "Email Unverified"}
                </span>

                {detailModalUser.gender && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 capitalize">
                    Gender: {detailModalUser.gender}
                  </span>
                )}
              </div>

              {/* Activity & Presence Status Box */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-50 to-slate-100/60 border border-slate-200/80 flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    formatActivityStatus(detailModalUser).isOnline
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-slate-200 text-slate-600"
                  }`}>
                    <Activity className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Live Presence
                      </span>
                      {formatActivityStatus(detailModalUser).isOnline ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500 text-white">
                          <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse"></span>
                          <span>ACTIVE NOW</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-200 text-slate-600">
                          OFFLINE
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-slate-900 mt-0.5">
                      {formatActivityStatus(detailModalUser).isOnline
                        ? "Currently active on Optima Connect"
                        : formatActivityStatus(detailModalUser).hasRecord
                        ? `Last active ${formatActivityStatus(detailModalUser).relative} (${formatActivityStatus(detailModalUser).formattedTime})`
                        : "No activity sessions recorded yet"}
                    </p>
                  </div>
                </div>

                {detailModalUser.lastActiveDevice && (
                  <div className="text-right">
                    <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider block">
                      Client Device
                    </span>
                    <span className="text-xs font-medium text-slate-700 font-mono">
                      {formatDeviceShort(detailModalUser.lastActiveDevice)}
                    </span>
                  </div>
                )}
              </div>

              {/* Account Credentials Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    Email Address
                  </span>
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {detailModalUser.email}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    Primary Phone Number
                  </span>
                  <p className="text-sm font-semibold font-mono text-slate-900">
                    {detailModalUser.phone || "Not provided"}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    Company / Trade Name
                  </span>
                  <p className="text-sm font-bold text-slate-900">
                    {detailModalUser.companyName || detailModalUser.legalName || "Individual Customer"}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    GSTIN / Tax ID
                  </span>
                  <p className="text-sm font-semibold font-mono text-slate-900">
                    {detailModalUser.gstin || "N/A"}
                  </p>
                </div>
              </div>

              {/* Address Details */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Registered Address
                </span>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-sm text-slate-700 leading-relaxed">
                  {detailModalUser.address ? (
                    detailModalUser.address
                  ) : (
                    <span className="text-slate-400 italic">No physical address on file.</span>
                  )}
                </div>
              </div>

              {/* Timeline Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-500 pt-2 border-t border-slate-100">
                <div>
                  <span className="font-semibold text-slate-700">Account Created:</span>{" "}
                  <span className="text-slate-900 font-medium">
                    {formatRegisteredDateTime(detailModalUser)}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-slate-700">Last Profile Update:</span>{" "}
                  <span className="text-slate-900 font-medium">
                    {detailModalUser.updatedAt
                      ? formatDateTime(detailModalUser.updatedAt)
                      : formatRegisteredDateTime(detailModalUser)}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-slate-700">Last Seen Active:</span>{" "}
                  <span className="text-slate-900 font-medium">
                    {formatActivityStatus(detailModalUser).full}
                  </span>
                </div>
              </div>
            </div>

            {/* Modal Action Bar */}
            <div className="p-6 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
              <button
                onClick={() => setDetailModalUser(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-sm font-medium hover:bg-white transition"
              >
                Close Profile
              </button>

              <div className="flex items-center gap-2">
                {detailModalUser.role !== "admin" && detailModalUser.role !== "seller" && (
                  <button
                    onClick={() => setMakeSellerModalUser(detailModalUser)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition shadow-xs"
                  >
                    <Store className="w-4 h-4" />
                    <span>Promote to Seller</span>
                  </button>
                )}

                {detailModalUser.role !== "admin" && (
                  <button
                    onClick={() => setDeleteModalUser(detailModalUser)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 text-sm font-semibold transition"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete User</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PROMOTE TO SELLER CONFIRMATION MODAL                                      */}
      {/* ========================================================================= */}
      {makeSellerModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center shrink-0">
                <Store className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Promote User to Seller?
                </h3>
                <p className="text-xs text-slate-500">
                  User:{" "}
                  <span className="font-semibold text-slate-800">
                    {makeSellerModalUser.name} ({makeSellerModalUser.email})
                  </span>
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              This will upgrade {makeSellerModalUser.name}&apos;s role to <strong>Seller</strong>, granting them access to the seller portal, product listing capabilities, and marketplace inventory tools.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={processingId !== null}
                onClick={() => setMakeSellerModalUser(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={processingId !== null}
                onClick={handleMakeSellerConfirm}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition shadow-xs disabled:opacity-60"
              >
                {processingId === makeSellerModalUser._id ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Updating...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Confirm & Promote</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DELETE USER CONFIRMATION MODAL                                            */}
      {/* ========================================================================= */}
      {deleteModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 border border-rose-300 flex items-center justify-center shrink-0">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Delete User Account?
                </h3>
                <p className="text-xs text-slate-500">
                  User:{" "}
                  <span className="font-semibold text-slate-800">
                    {deleteModalUser.name} ({deleteModalUser.email})
                  </span>
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              Are you sure you want to permanently delete this user account? All associated login sessions and account records will be permanently removed. This action cannot be reversed.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={processingId !== null}
                onClick={() => setDeleteModalUser(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={processingId !== null}
                onClick={handleDeleteUserConfirm}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold transition shadow-xs disabled:opacity-60"
              >
                {processingId === deleteModalUser._id ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Yes, Delete User</span>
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

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <UserViewPage />
    </WithAuth>
  );
}
