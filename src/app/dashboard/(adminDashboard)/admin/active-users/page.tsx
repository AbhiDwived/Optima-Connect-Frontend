"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import WithAuth from "@/lib/utils/withAuth";
import {
  Users,
  Store,
  ShieldCheck,
  Activity,
  Footprints,
  Search,
  RefreshCw,
  Clock,
  Smartphone,
  CheckCircle2,
  Mail,
  Phone,
  Radio,
  Filter,
  Eye,
  AlertCircle,
} from "lucide-react";

interface ActiveUser {
  _id: string;
  name: string;
  email: string;
  role: "user" | "seller" | "admin";
  phone?: string;
  address?: string;
  lastActiveAt?: string;
  lastActiveDevice?: string;
  isEmailVerified?: boolean;
  isPhoneVerified?: boolean;
}

interface StatsData {
  totalActive: number;
  activeUsers: number;
  activeSellers: number;
  activeAdmins: number;
  windowMinutes: number;
}

const apiBase = process.env.NEXT_PUBLIC_API_URL || "";

const getDeviceName = (ua?: string) => {
  if (!ua) return "Web Browser";
  if (/mobile/i.test(ua)) return "Mobile Device";
  if (/chrome/i.test(ua)) return "Chrome Desktop";
  if (/safari/i.test(ua) && !/chrome/i.test(ua)) return "Safari Desktop";
  if (/firefox/i.test(ua)) return "Firefox Desktop";
  if (/edg/i.test(ua)) return "Edge Browser";
  return "Desktop Browser";
};

const formatTimeAgo = (dateString?: string) => {
  if (!dateString) return "Offline";
  const diffMs = Date.now() - new Date(dateString).getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);

  if (diffSec < 45) return "Active just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  return "Active recently";
};

const ActiveUsersPage = () => {
  const router = useRouter();
  const currentUser = useSelector((state: RootState) => state.auth.user);
  const isInitialized = useSelector((state: RootState) => state.auth.isInitialized);

  const [users, setUsers] = useState<ActiveUser[]>([]);
  const [stats, setStats] = useState<StatsData>({
    totalActive: 0,
    activeUsers: 0,
    activeSellers: 0,
    activeAdmins: 0,
    windowMinutes: 3,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedRole, setSelectedRole] = useState<string>("all");
  const [timeWindow, setTimeWindow] = useState<number>(3);
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true);
  const [selectedUserDetails, setSelectedUserDetails] = useState<ActiveUser | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef<boolean>(false);

  const fetchActiveUsers = useCallback(async (isSilent = false) => {
    if (!apiBase) return;
    if (isSilent && inFlightRef.current) return;

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;
    inFlightRef.current = true;

    if (!isSilent) setLoading(true);
    else setRefreshing(true);

    try {
      const params: Record<string, any> = {
        minutes: timeWindow,
      };
      if (selectedRole !== "all") {
        params.role = selectedRole;
      }
      if (timeWindow === 0) {
        params.all = true;
      }

      const res = await axios.get<{
        success: boolean;
        data: { users: ActiveUser[]; stats: StatsData };
      }>(`${apiBase}/users/active-users`, {
        params,
        withCredentials: true,
        signal: controller.signal,
      });

      if (controller.signal.aborted) return;

      if (res.data?.success && res.data?.data) {
        setUsers(res.data.data.users || []);
        if (res.data.data.stats) {
          setStats(res.data.data.stats);
        }
      }
    } catch (err: any) {
      if (axios.isCancel(err) || err?.code === "ERR_CANCELED" || err?.name === "CanceledError") {
        return;
      }
      console.error("Failed to fetch active users:", err);
    } finally {
      if (abortControllerRef.current === controller) {
        inFlightRef.current = false;
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [selectedRole, timeWindow]);

  useEffect(() => {
    if (!isInitialized) return;
    if (!currentUser || currentUser.role !== "admin") {
      router.push("/login");
      return;
    }
    fetchActiveUsers();
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchActiveUsers, currentUser, isInitialized, router]);

  // Auto refresh interval
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      fetchActiveUsers(true);
    }, 15000); // 15s auto refresh for live status

    return () => clearInterval(interval);
  }, [autoRefresh, fetchActiveUsers]);

  // Client-side search & offline filtering
  const filteredUsers = useMemo(() => {
    const now = Date.now();
    return users.filter((u) => {
      // Exclude anyone without a valid recent active timestamp
      if (!u.lastActiveAt) return false;
      if (timeWindow > 0) {
        const diffMs = now - new Date(u.lastActiveAt).getTime();
        if (diffMs > timeWindow * 60 * 1000) return false;
      }

      if (!searchQuery.trim()) return true;
      const query = searchQuery.toLowerCase().trim();
      return (
        u.name?.toLowerCase().includes(query) ||
        u.email?.toLowerCase().includes(query) ||
        u.phone?.includes(query)
      );
    });
  }, [users, searchQuery, timeWindow]);

  return (
    <div className="w-full min-h-screen p-4 sm:p-6 lg:p-8 bg-gray-50/50 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
              Active IDs & Live Sessions
            </h1>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Real-time tracking of active Customers, Sellers, and Admins currently browsing Optima Connect.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-medium text-gray-600 bg-gray-100 px-3 py-2 rounded-lg cursor-pointer hover:bg-gray-200 transition">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="accent-[#F6550C] rounded"
            />
            <Radio size={14} className={autoRefresh ? "text-emerald-500 animate-pulse" : "text-gray-400"} />
            Auto-refresh (20s)
          </label>

          <button
            onClick={() => fetchActiveUsers(false)}
            disabled={loading || refreshing}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#F6550C] text-white text-sm font-semibold rounded-lg hover:bg-[#e04c09] transition shadow-sm disabled:opacity-50"
          >
            <RefreshCw size={15} className={refreshing || loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Active */}
        <div
          onClick={() => setSelectedRole("all")}
          className={`cursor-pointer bg-white p-5 rounded-xl border transition-all duration-200 ${
            selectedRole === "all"
              ? "border-[#F6550C] ring-2 ring-[#F6550C]/20 shadow-md"
              : "border-gray-200 hover:border-gray-300 shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Total Active Now
            </span>
            <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600">
              <Activity size={20} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-gray-900">
              {stats.totalActive}
            </span>
            <span className="text-xs text-emerald-600 font-medium">● Online</span>
          </div>
          <p className="text-xs text-gray-400 mt-1">Across all account roles</p>
        </div>

        {/* Active Customers */}
        <div
          onClick={() => setSelectedRole("user")}
          className={`cursor-pointer bg-white p-5 rounded-xl border transition-all duration-200 ${
            selectedRole === "user"
              ? "border-blue-500 ring-2 ring-blue-500/20 shadow-md"
              : "border-gray-200 hover:border-gray-300 shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Active Users
            </span>
            <div className="p-2.5 rounded-lg bg-blue-50 text-blue-600">
              <Users size={20} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-gray-900">
              {stats.activeUsers}
            </span>
            <span className="text-xs text-blue-600 font-medium">Customers</span>
          </div>
          <p className="text-xs text-gray-400 mt-1">Buyers browsing catalog</p>
        </div>

        {/* Active Sellers */}
        <div
          onClick={() => setSelectedRole("seller")}
          className={`cursor-pointer bg-white p-5 rounded-xl border transition-all duration-200 ${
            selectedRole === "seller"
              ? "border-amber-500 ring-2 ring-amber-500/20 shadow-md"
              : "border-gray-200 hover:border-gray-300 shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Active Sellers
            </span>
            <div className="p-2.5 rounded-lg bg-amber-50 text-amber-600">
              <Store size={20} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-gray-900">
              {stats.activeSellers}
            </span>
            <span className="text-xs text-amber-600 font-medium">Merchants</span>
          </div>
          <p className="text-xs text-gray-400 mt-1">Vendors managing stores</p>
        </div>

        {/* Active Admins */}
        <div
          onClick={() => setSelectedRole("admin")}
          className={`cursor-pointer bg-white p-5 rounded-xl border transition-all duration-200 ${
            selectedRole === "admin"
              ? "border-purple-500 ring-2 ring-purple-500/20 shadow-md"
              : "border-gray-200 hover:border-gray-300 shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Active Admins
            </span>
            <div className="p-2.5 rounded-lg bg-purple-50 text-purple-600">
              <ShieldCheck size={20} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-gray-900">
              {stats.activeAdmins}
            </span>
            <span className="text-xs text-purple-600 font-medium">Staff</span>
          </div>
          <p className="text-xs text-gray-400 mt-1">Platform management</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Role Navigation Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-gray-100 rounded-lg">
            {[
              { id: "all", label: "All Active", count: stats.totalActive },
              { id: "user", label: "Users", count: stats.activeUsers },
              { id: "seller", label: "Sellers", count: stats.activeSellers },
              { id: "admin", label: "Admins", count: stats.activeAdmins },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedRole(tab.id)}
                className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-md transition ${
                  selectedRole === tab.id
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-600 hover:text-gray-900 hover:bg-white/50"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                    selectedRole === tab.id
                      ? "bg-[#F6550C] text-white"
                      : "bg-gray-200 text-gray-700"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Timeframe Dropdown */}
            <div className="flex items-center gap-2">
              <Clock size={15} className="text-gray-500" />
              <select
                value={timeWindow}
                onChange={(e) => setTimeWindow(Number(e.target.value))}
                className="text-xs bg-gray-50 border border-gray-300 rounded-lg px-3 py-2 text-gray-700 focus:outline-none focus:ring-1 focus:ring-[#F6550C]"
              >
                <option value={3}>Live Now (Active in last 3 mins)</option>
                <option value={5}>Active in last 5 mins</option>
                <option value={15}>Active in last 15 mins</option>
                <option value={60}>Active in last 1 hour</option>
              </select>
            </div>

            {/* Search Input */}
            <div className="relative min-w-[240px]">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, email, phone..."
                className="w-full text-xs pl-9 pr-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#F6550C]"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center space-y-3">
            <RefreshCw className="animate-spin text-[#F6550C] mx-auto" size={32} />
            <p className="text-sm text-gray-500 font-medium">Fetching active IDs and sessions...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <AlertCircle className="text-gray-400 mx-auto" size={36} />
            <h3 className="text-base font-semibold text-gray-800">No active IDs found</h3>
            <p className="text-xs text-gray-500 max-w-md mx-auto">
              {searchQuery
                ? `No results matching "${searchQuery}". Try a different keyword.`
                : `No ${selectedRole === "all" ? "users" : selectedRole + "s"} have been active in the selected timeframe.`}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/80 border-b border-gray-200 text-[11px] uppercase font-semibold text-gray-500 tracking-wider">
                  <th className="py-3.5 px-4">User Details</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Contact Info</th>
                  <th className="py-3.5 px-4">Device / Client</th>
                  <th className="py-3.5 px-4">Last Activity</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filteredUsers.map((user) => {
                  const isRecent =
                    user.lastActiveAt &&
                    Date.now() - new Date(user.lastActiveAt).getTime() < 15 * 60 * 1000;

                  return (
                    <tr
                      key={user._id}
                      className="hover:bg-gray-50/80 transition duration-150"
                    >
                      {/* User Info */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs uppercase shadow-sm ${
                              user.role === "admin"
                                ? "bg-purple-100 text-purple-700"
                                : user.role === "seller"
                                ? "bg-amber-100 text-amber-700"
                                : "bg-blue-100 text-blue-700"
                            }`}
                          >
                            {user.name ? user.name.charAt(0) : "U"}
                          </div>
                          <div>
                            <div className="font-semibold text-gray-900 flex items-center gap-1.5">
                              <span>{user.name || "Unnamed Account"}</span>
                              {user.isEmailVerified && (
                                <CheckCircle2 size={13} className="text-emerald-500" />
                              )}
                            </div>
                            <div className="text-xs text-gray-500 flex items-center gap-1">
                              <Mail size={11} className="text-gray-400" />
                              <span>{user.email}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Role Badge */}
                      <td className="py-3.5 px-4">
                        {user.role === "admin" && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200">
                            <ShieldCheck size={12} />
                            Admin
                          </span>
                        )}
                        {user.role === "seller" && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                            <Store size={12} />
                            Seller
                          </span>
                        )}
                        {user.role === "user" && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
                            <Users size={12} />
                            Customer
                          </span>
                        )}
                      </td>

                      {/* Contact Info */}
                      <td className="py-3.5 px-4 text-xs text-gray-600">
                        {user.phone ? (
                          <div className="flex items-center gap-1 font-medium text-gray-800">
                            <Phone size={12} className="text-gray-400" />
                            <span>{user.phone}</span>
                          </div>
                        ) : (
                          <span className="text-gray-400 italic">No phone</span>
                        )}
                      </td>

                      {/* Device */}
                      <td className="py-3.5 px-4 text-xs text-gray-600">
                        <div className="flex items-center gap-1.5">
                          <Smartphone size={13} className="text-gray-400" />
                          <span>{getDeviceName(user.lastActiveDevice)}</span>
                        </div>
                      </td>

                      {/* Last Activity */}
                      <td className="py-3.5 px-4 text-xs">
                        <div className="font-medium text-gray-800">
                          {formatTimeAgo(user.lastActiveAt)}
                        </div>
                        {user.lastActiveAt && (
                          <div className="text-[11px] text-gray-400">
                            {new Date(user.lastActiveAt).toLocaleTimeString("en-IN", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                          Live Online
                        </span>
                      </td>

                      {/* Action */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/dashboard/admin/customer-journey?userId=${user._id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#F6550C] hover:bg-[#d44304] rounded-md transition shadow-xs"
                            title="View complete browsing journey and cart"
                          >
                            <Footprints size={13} />
                            Journey
                          </Link>
                          <button
                            onClick={() => setSelectedUserDetails(user)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition"
                          >
                            <Eye size={13} />
                            Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* User Details Modal */}
      {selectedUserDetails && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
          onClick={() => setSelectedUserDetails(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-bold text-gray-900">User Session Details</h3>
              <button
                onClick={() => setSelectedUserDetails(null)}
                className="text-gray-400 hover:text-gray-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-1 border-b border-gray-100">
                <span className="text-gray-500">Name:</span>
                <span className="font-semibold text-gray-900">{selectedUserDetails.name || "N/A"}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-gray-100">
                <span className="text-gray-500">Email:</span>
                <span className="font-medium text-gray-800">{selectedUserDetails.email}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-gray-100">
                <span className="text-gray-500">Phone:</span>
                <span className="font-medium text-gray-800">{selectedUserDetails.phone || "N/A"}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-gray-100">
                <span className="text-gray-500">Role:</span>
                <span className="uppercase font-bold text-xs tracking-wider text-[#F6550C]">
                  {selectedUserDetails.role}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-gray-100">
                <span className="text-gray-500">Address:</span>
                <span className="font-medium text-gray-800 text-right max-w-[200px] truncate">
                  {selectedUserDetails.address || "N/A"}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-gray-100">
                <span className="text-gray-500">Last Active Time:</span>
                <span className="font-medium text-gray-800">
                  {selectedUserDetails.lastActiveAt
                    ? new Date(selectedUserDetails.lastActiveAt).toLocaleString("en-IN")
                    : "No record"}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-gray-500">User Agent / Client:</span>
                <span className="text-xs text-gray-700 text-right max-w-[220px] truncate font-mono">
                  {selectedUserDetails.lastActiveDevice || "Standard Web Client"}
                </span>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setSelectedUserDetails(null)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 text-sm font-semibold rounded-lg transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function ProtectedActiveUsersPage() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <ActiveUsersPage />
    </WithAuth>
  );
}
