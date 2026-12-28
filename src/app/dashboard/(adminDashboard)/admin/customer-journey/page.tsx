"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef, Suspense } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import { useSearchParams } from "next/navigation";
import {
  Users,
  RefreshCw,
  Calendar,
  AlertTriangle,
  AlertCircle,
} from "lucide-react";
import {
  SessionItem,
  TimelineResponse,
  PaginationMeta,
  StatusFilterType,
  TrafficChannelType,
  DailySummaryItem,
  JourneyOverallStats,
} from "./types/customerJourney.types";
import { exportJourneysToCSV, formatToDDMMYYYY } from "./utils/customerJourneyUtils";
import { CustomerJourneyStats } from "./components/CustomerJourneyStats";
import { CustomerJourneyTrafficSources } from "./components/CustomerJourneyTrafficSources";
import { CustomerJourneyFilters } from "./components/CustomerJourneyFilters";
import { CustomerJourneyTable } from "./components/CustomerJourneyTable";
import { CustomerJourneyGrid } from "./components/CustomerJourneyGrid";
import { CustomerJourneyPagination } from "./components/CustomerJourneyPagination";
import { CustomerJourneyTimelineDrawer } from "./components/CustomerJourneyTimelineDrawer";
import { CustomerJourneyDailyBreakdown } from "./components/CustomerJourneyDailyBreakdown";
import { CustomerJourneyCalendarModal } from "./components/CustomerJourneyCalendarModal";

const apiBase = process.env.NEXT_PUBLIC_API_URL || "https://api.optimaconnect.in/api";

function CustomerJourneyContent() {
  const searchParams = useSearchParams();
  const reduxToken = useSelector((state: RootState) => state.auth?.token);

  // Sessions and pagination state
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [dailySummary, setDailySummary] = useState<DailySummaryItem[]>([]);
  const [serverStats, setServerStats] = useState<JourneyOverallStats | null>(null);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 50,
    total: 0,
    totalPage: 1,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Filters & controls
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilterType>("all");
  const [channelFilter, setChannelFilter] = useState<TrafficChannelType>("all");
  const [timeRange, setTimeRange] = useState<number>(7); // 1 = 24h, 7 = 7d, 30 = 30d, 0 = all time
  const [startDate, setStartDate] = useState<string>(""); // YYYY-MM-DD
  const [endDate, setEndDate] = useState<string>(""); // YYYY-MM-DD
  const [dateLabel, setDateLabel] = useState<string>("Last 7 Days");
  const [isCalendarModalOpen, setIsCalendarModalOpen] = useState(false);
  const [groupByDay, setGroupByDay] = useState(true);
  const [minSteps, setMinSteps] = useState<number>(1);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [isUnmasked, setIsUnmasked] = useState(false);

  // Selected session for timeline drawer
  const [selectedSession, setSelectedSession] = useState<SessionItem | null>(null);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [timelineData, setTimelineData] = useState<TimelineResponse | null>(null);

  // Construct secure auth headers consistent with all admin pages
  const getAuthHeaders = useCallback((): Record<string, string> => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    const effectiveToken =
      reduxToken && reduxToken !== "cookie-session"
        ? reduxToken
        : typeof window !== "undefined"
        ? localStorage.getItem("accessToken") || localStorage.getItem("token")
        : null;
    if (effectiveToken && effectiveToken !== "cookie-session") {
      headers["Authorization"] = `Bearer ${effectiveToken}`;
    }
    if (typeof document !== "undefined") {
      const csrf = document.cookie
        .split("; ")
        .find((part) => part.startsWith("ig_csrf=") || part.startsWith("csrf_token="))
        ?.split("=")[1];
      if (csrf) {
        headers["X-CSRF-Token"] = decodeURIComponent(csrf);
      }
    }
    return headers;
  }, [reduxToken]);

  // Load saved preferences from localStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedMode = localStorage.getItem("customer_journey_view_mode");
      if (savedMode === "table" || savedMode === "grid") {
        setViewMode(savedMode);
      }
      const savedGrouping = localStorage.getItem("customer_journey_group_by_day");
      if (savedGrouping !== null) {
        setGroupByDay(savedGrouping === "true");
      }
    }
  }, []);

  const handleViewModeChange = (mode: "table" | "grid") => {
    setViewMode(mode);
    if (typeof window !== "undefined") {
      localStorage.setItem("customer_journey_view_mode", mode);
    }
  };

  const handleGroupByDayChange = (val: boolean) => {
    setGroupByDay(val);
    if (typeof window !== "undefined") {
      localStorage.setItem("customer_journey_group_by_day", String(val));
    }
  };

  // Debounce search query input (350ms) to prevent race conditions & double-fetching
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setPagination((prev) => ({ ...prev, page: 1 }));
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const abortControllerRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef<boolean>(false);

  // Fetch live sessions from backend with pagination & filters
  const fetchLiveSessions = useCallback(
    async (isSilent = false) => {
      // Prevent auto-refresh polling from piling up while a request is already in-flight
      if (isSilent && inFlightRef.current) {
        return;
      }

      // Abort any previous in-flight request so stale responses never overwrite newer filters
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;
      inFlightRef.current = true;

      if (!isSilent) setLoading(true);
      else setRefreshing(true);

      const hasCustomDate = Boolean(startDate || endDate);

      try {
        setFetchError(null);
        const res = await axios.get<{
          success: boolean;
          meta?: PaginationMeta;
          data: SessionItem[];
        }>(`${apiBase}/marketing/events/live-sessions`, {
          params: {
            page: pagination.page,
            limit: pagination.limit,
            minSteps,
            days: hasCustomDate || debouncedSearch ? 0 : timeRange,
            startDate: startDate || undefined,
            endDate: endDate || undefined,
            search: debouncedSearch || undefined,
            statusFilter: statusFilter !== "all" ? statusFilter : undefined,
            channel: channelFilter !== "all" ? channelFilter : undefined,
          },
          headers: getAuthHeaders(),
          withCredentials: true,
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (res.data?.success && Array.isArray(res.data.data)) {
          const customerOnly = res.data.data.filter(
            (s) =>
              s.userRole !== "admin" &&
              s.userRole !== "seller" &&
              s.userRole !== "superadmin"
          );
          setSessions(customerOnly);

          if (res.data.meta?.dailySummary) {
            setDailySummary(res.data.meta.dailySummary);
          }

          if (res.data.meta?.stats) {
            setServerStats(res.data.meta.stats);
          }

          if (res.data.meta) {
            setPagination((prev) => ({
              ...prev,
              page: res.data.meta!.page || prev.page,
              limit: res.data.meta!.limit || prev.limit,
              total: res.data.meta!.total || customerOnly.length,
              totalPage: res.data.meta!.totalPage || 1,
            }));
          } else {
            setPagination((prev) => ({
              ...prev,
              total: customerOnly.length,
              totalPage: Math.ceil(customerOnly.length / prev.limit) || 1,
            }));
          }
        } else {
          setSessions([]);
        }
      } catch (err: any) {
        if (axios.isCancel(err) || err?.code === "ERR_CANCELED" || err?.name === "CanceledError") {
          return;
        }
        console.error("Failed to fetch live sessions:", err);
        const errMsg =
          err?.response?.data?.message ||
          err?.message ||
          "Could not connect to live customer telemetry stream.";
        setFetchError(errMsg);
      } finally {
        if (abortControllerRef.current === controller) {
          inFlightRef.current = false;
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [pagination.page, pagination.limit, minSteps, debouncedSearch, timeRange, startDate, endDate, statusFilter, channelFilter, getAuthHeaders]
  );

  // Fetch live sessions on filter or pagination change, aborting on unmount/re-run
  useEffect(() => {
    fetchLiveSessions();
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchLiveSessions]);

  // Custom date handlers
  const handleApplyCustomDateRange = (start?: string, end?: string, label?: string) => {
    setStartDate(start || "");
    setEndDate(end || "");
    setDateLabel(
      label ||
        (start && end
          ? `${formatToDDMMYYYY(start)} – ${formatToDDMMYYYY(end)}`
          : "Custom Date Range")
    );
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const handleApplyPreset = (days: number, label: string) => {
    setTimeRange(days);
    setStartDate("");
    setEndDate("");
    setDateLabel(label);
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const handleSelectDateFromDailySummary = (date: string) => {
    setStartDate(date);
    setEndDate(date);
    setDateLabel(formatToDDMMYYYY(date));
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const handleClearCustomDates = () => {
    setStartDate("");
    setEndDate("");
    setTimeRange(7);
    setDateLabel("Last 7 Days");
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  // Open timeline drawer for selected session
  const openTimeline = useCallback(async (session: SessionItem) => {
    setSelectedSession(session);
    setTimelineLoading(true);
    setTimelineData(null);

    try {
      const res = await axios.get<{
        success: boolean;
        data: TimelineResponse;
      }>(`${apiBase}/marketing/events/timeline`, {
        params: {
          sessionId: session.sessionId || undefined,
          userId: session.userId || undefined,
        },
        headers: getAuthHeaders(),
        withCredentials: true,
      });

      if (res.data?.success) {
        setTimelineData(res.data.data);
        if (res.data.data?.userProfile) {
          const prof = res.data.data.userProfile;
          setSelectedSession((prev) =>
            prev
              ? {
                  ...prev,
                  userName: prof.name || prev.userName,
                  userEmail: prof.email || prev.userEmail,
                  userPhone: prof.phone || prev.userPhone,
                  userRole: prof.role || prev.userRole,
                }
              : prev
          );
        }
      }
    } catch (err) {
      console.error("Failed to fetch timeline:", err);
    } finally {
      setTimelineLoading(false);
    }
  }, [getAuthHeaders]);

  // Deep-link direct inspect via URL parameters: ?userId=... or ?sessionId=...
  const paramUserId = searchParams.get("userId");
  const paramSessionId = searchParams.get("sessionId");
  useEffect(() => {
    if (paramUserId || paramSessionId) {
      openTimeline({
        sessionId: paramSessionId || "",
        userId: paramUserId || null,
        userName: "Loading User Journey...",
        userEmail: null,
        userPhone: null,
        userRole: paramUserId ? "user" : "guest",
        lastActiveAt: new Date().toISOString(),
        firstSeenAt: new Date().toISOString(),
        lastEventType: "pageView",
        lastPageUrl: "/",
        totalEvents: 3,
        productsViewed: [],
        cartEventsCount: 0,
        hasCart: false,
        hasCheckout: false,
        isAbandoned: false,
      });
    }
  }, [paramUserId, paramSessionId, openTimeline]);

  // Tab-visibility aware auto-refresh interval (12s)
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      if (selectedSession !== null) return;

      fetchLiveSessions(true);
    }, 12000);

    return () => clearInterval(interval);
  }, [autoRefresh, selectedSession, fetchLiveSessions]);

  // Overall KPI statistics (uses server-aggregated totals across all matching sessions)
  const stats = useMemo(() => {
    if (serverStats) {
      return serverStats;
    }
    if (!Array.isArray(sessions)) {
      return { totalSessions: 0, activeCarts: 0, abandonedCarts: 0, totalProductViews: 0 };
    }
    const totalSessions = pagination.total || sessions.length;
    const activeCarts = sessions.filter((s) => s.hasCart).length;
    const abandonedCarts = sessions.filter((s) => s.isAbandoned).length;
    const totalProductViews = sessions.reduce(
      (acc, s) => acc + (s?.productsViewed?.length || 0),
      0
    );

    return { totalSessions, activeCarts, abandonedCarts, totalProductViews };
  }, [serverStats, sessions, pagination.total]);

  // CSV Export handler
  const handleExportCSV = useCallback(() => {
    exportJourneysToCSV(sessions);
  }, [sessions]);

  const hasCustomDate = Boolean(startDate || endDate);

  return (
    <div className="w-full min-h-screen p-4 sm:p-6 lg:p-8 space-y-5 bg-gray-50/50">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-gray-200">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
              Customer Journey & Live Telemetry
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Live Telemetry
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
              Min. {minSteps} Steps
            </span>
            {hasCustomDate && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-100 text-[#F6550C] border border-orange-200">
                <Calendar className="w-3.5 h-3.5" />
                {dateLabel}
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Complete track of active buyer journeys: catalog inspection, cart interactions, checkout flow, and sales lead recovery.
          </p>
        </div>
      </div>

      {/* KPI Stat Cards */}
      <CustomerJourneyStats
        stats={stats}
        timeRange={timeRange}
        dateLabel={hasCustomDate ? dateLabel : undefined}
      />

      {/* Traffic Acquisition Channels & Origin (Google Search, Direct/WhatsApp, AI) */}
      <CustomerJourneyTrafficSources
        stats={serverStats || stats}
        selectedChannel={channelFilter}
        onSelectChannel={(ch) => {
          setChannelFilter(ch);
          setPagination((prev) => ({ ...prev, page: 1 }));
        }}
        dateLabel={hasCustomDate ? dateLabel : timeRange === 1 ? "Today" : timeRange === 0 ? "All Time" : `Last ${timeRange} Days`}
      />

      {/* Daily Activity Breakdown Carousel / Strip */}
      <CustomerJourneyDailyBreakdown
        dailySummary={dailySummary}
        selectedDate={startDate === endDate && startDate ? startDate : undefined}
        onSelectDate={handleSelectDateFromDailySummary}
        onClearDateFilter={handleClearCustomDates}
      />

      {/* Filters & Mode Switcher */}
      <CustomerJourneyFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        statusFilter={statusFilter}
        onStatusFilterChange={(f) => {
          setStatusFilter(f);
          setPagination((prev) => ({ ...prev, page: 1 }));
        }}
        timeRange={timeRange}
        onTimeRangeChange={(r) => {
          handleApplyPreset(
            r,
            r === 1 ? "Today" : r === 0 ? "All Time" : `Last ${r} Days`
          );
        }}
        startDate={startDate}
        endDate={endDate}
        dateLabel={dateLabel}
        onOpenCalendar={() => setIsCalendarModalOpen(true)}
        onClearCustomDates={handleClearCustomDates}
        minSteps={minSteps}
        onMinStepsChange={(s) => {
          setMinSteps(s);
          setPagination((prev) => ({ ...prev, page: 1 }));
        }}
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
        groupByDay={groupByDay}
        onGroupByDayChange={handleGroupByDayChange}
        autoRefresh={autoRefresh}
        onAutoRefreshChange={setAutoRefresh}
        onRefresh={() => fetchLiveSessions(false)}
        loading={loading}
        refreshing={refreshing}
        onExportCSV={handleExportCSV}
        totalFiltered={pagination.total || sessions.length}
        isUnmasked={isUnmasked}
        onToggleUnmask={() => setIsUnmasked(!isUnmasked)}
      />

      {/* Sessions Display: Table or Grid */}
      {loading ? (
        <div className="bg-white rounded-xl border border-gray-200 p-14 text-center text-gray-400">
          <RefreshCw className="w-7 h-7 animate-spin mx-auto text-[#F6550C] mb-3" />
          <p className="text-sm font-semibold text-gray-700">Loading live user journeys...</p>
          <p className="text-xs text-gray-400 mt-1">Aggregating telemetry streams from MongoDB</p>
        </div>
      ) : fetchError && sessions.length === 0 ? (
        <div className="bg-white rounded-xl border border-rose-200 p-10 text-center text-gray-700 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 mx-auto flex items-center justify-center mb-3">
            <AlertCircle className="w-6 h-6" />
          </div>
          <p className="text-base font-bold text-gray-900">Failed to Load Customer Journeys</p>
          <p className="text-xs text-rose-600 mt-1 max-w-md mx-auto">{fetchError}</p>
          <p className="text-xs text-gray-400 mt-1">Please verify your admin session or check connection to the API server.</p>
          <div className="mt-4">
            <button
              onClick={() => fetchLiveSessions(false)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#F6550C] hover:bg-[#e04a08] text-white text-xs font-semibold rounded-lg transition shadow-2xs cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Telemetry Connection</span>
            </button>
          </div>
        </div>
      ) : sessions.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-14 text-center text-gray-400">
          <Users className="w-10 h-10 mx-auto text-gray-300 mb-3" />
          <p className="text-sm font-bold text-gray-700">No journeys matching current criteria found.</p>
          <p className="text-xs text-gray-400 mt-1 max-w-md mx-auto">
            {searchQuery
              ? `No visitor or customer matched "${searchQuery}" with minimum ${minSteps} steps.`
              : hasCustomDate
              ? `No activity recorded for date period "${dateLabel}". Try selecting another date.`
              : `No activity recorded matching this filter in the selected period.`}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
            {minSteps > 1 && (
              <button
                onClick={() => {
                  setMinSteps(1);
                  setPagination((prev) => ({ ...prev, page: 1 }));
                }}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#F6550C] hover:bg-[#e04a08] rounded-lg transition shadow-2xs cursor-pointer"
              >
                Show All Visitors (Min 1 Step)
              </button>
            )}
            {hasCustomDate ? (
              <button
                onClick={handleClearCustomDates}
                className="px-3.5 py-1.5 text-xs font-semibold text-[#F6550C] bg-orange-50 hover:bg-orange-100 rounded-lg transition cursor-pointer"
              >
                Reset to Last 7 Days
              </button>
            ) : (
              timeRange !== 0 && (
                <button
                  onClick={() => {
                    handleApplyPreset(0, "All Time");
                  }}
                  className="px-3.5 py-1.5 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition cursor-pointer"
                >
                  View All Time Journeys
                </button>
              )
            )}
            {statusFilter !== "all" && (
              <button
                onClick={() => {
                  setStatusFilter("all");
                  setPagination((prev) => ({ ...prev, page: 1 }));
                }}
                className="px-3.5 py-1.5 text-xs font-semibold text-gray-600 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-lg transition cursor-pointer"
              >
                Reset Status Filter
              </button>
            )}
          </div>
        </div>
      ) : viewMode === "table" ? (
        <CustomerJourneyTable
          sessions={sessions}
          onSelectSession={openTimeline}
          isUnmasked={isUnmasked}
          groupByDay={groupByDay}
        />
      ) : (
        <CustomerJourneyGrid
          sessions={sessions}
          onSelectSession={openTimeline}
          isUnmasked={isUnmasked}
          groupByDay={groupByDay}
        />
      )}

      {/* Pagination Controls */}
      {!loading && sessions.length > 0 && (
        <CustomerJourneyPagination
          meta={pagination}
          onPageChange={(p) => setPagination((prev) => ({ ...prev, page: p }))}
          onLimitChange={(l) => setPagination((prev) => ({ ...prev, limit: l, page: 1 }))}
        />
      )}

      {/* Detailed Slide-Over Timeline Drawer */}
      {selectedSession && (
        <CustomerJourneyTimelineDrawer
          selectedSession={selectedSession}
          timelineLoading={timelineLoading}
          timelineData={timelineData}
          onClose={() => setSelectedSession(null)}
          isUnmasked={isUnmasked}
          onToggleUnmask={() => setIsUnmasked(!isUnmasked)}
        />
      )}

      {/* Calendar & Custom Date Picker Modal */}
      <CustomerJourneyCalendarModal
        isOpen={isCalendarModalOpen}
        onClose={() => setIsCalendarModalOpen(false)}
        startDate={startDate}
        endDate={endDate}
        timeRange={timeRange}
        onApplyRange={handleApplyCustomDateRange}
        onApplyPreset={handleApplyPreset}
      />
    </div>
  );
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class CustomerJourneyErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("Customer Journey Boundary Error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full min-h-[400px] flex items-center justify-center p-8 bg-gray-50/50">
          <div className="bg-white border border-rose-200 rounded-2xl p-6 max-w-lg shadow-sm text-center">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 mx-auto flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-base font-bold text-gray-900 mb-2">Customer Journey Display Issue</h2>
            <p className="text-xs text-gray-600 mb-4">
              {this.state.error?.message || "An unexpected error occurred while rendering customer journeys."}
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              className="px-4 py-2 bg-[#F6550C] text-white text-xs font-semibold rounded-lg hover:bg-[#e04a08] transition shadow-xs cursor-pointer"
            >
              Reload Customer Journey
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function CustomerJourneyPage() {
  return (
    <CustomerJourneyErrorBoundary>
      <Suspense
        fallback={
          <div className="p-8 text-center text-gray-400">
            Loading Customer Journeys...
          </div>
        }
      >
        <CustomerJourneyContent />
      </Suspense>
    </CustomerJourneyErrorBoundary>
  );
}
