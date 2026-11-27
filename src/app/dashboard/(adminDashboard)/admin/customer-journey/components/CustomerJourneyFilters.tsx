import React from "react";
import {
  Search,
  LayoutList,
  LayoutGrid,
  Download,
  Clock,
  RefreshCw,
  SlidersHorizontal,
  X,
  Eye,
  EyeOff,
  CalendarDays,
  Calendar,
} from "lucide-react";
import { StatusFilterType } from "../types/customerJourney.types";

interface CustomerJourneyFiltersProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  statusFilter: StatusFilterType;
  onStatusFilterChange: (filter: StatusFilterType) => void;
  timeRange: number;
  onTimeRangeChange: (days: number) => void;
  startDate?: string;
  endDate?: string;
  dateLabel?: string;
  onOpenCalendar: () => void;
  onClearCustomDates: () => void;
  minSteps: number;
  onMinStepsChange: (steps: number) => void;
  viewMode: "table" | "grid";
  onViewModeChange: (mode: "table" | "grid") => void;
  groupByDay: boolean;
  onGroupByDayChange: (val: boolean) => void;
  autoRefresh: boolean;
  onAutoRefreshChange: (val: boolean) => void;
  onRefresh: () => void;
  loading: boolean;
  refreshing: boolean;
  onExportCSV: () => void;
  totalFiltered: number;
  isUnmasked: boolean;
  onToggleUnmask: () => void;
}

const TABS: { id: StatusFilterType; label: string }[] = [
  { id: "all", label: "All Visitors" },
  { id: "leads", label: "📞 Verified Leads" },
  { id: "cart", label: "🛒 With Cart" },
  { id: "abandoned", label: "⚠️ Abandoned Carts" },
  { id: "users", label: "👤 Registered Users" },
  { id: "guests", label: "🌐 Guests" },
];

export const CustomerJourneyFilters: React.FC<CustomerJourneyFiltersProps> = ({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  timeRange,
  onTimeRangeChange,
  startDate,
  endDate,
  dateLabel,
  onOpenCalendar,
  onClearCustomDates,
  minSteps,
  onMinStepsChange,
  viewMode,
  onViewModeChange,
  groupByDay,
  onGroupByDayChange,
  autoRefresh,
  onAutoRefreshChange,
  onRefresh,
  loading,
  refreshing,
  onExportCSV,
  totalFiltered,
  isUnmasked,
  onToggleUnmask,
}) => {
  const hasCustomDate = Boolean(startDate || endDate);

  return (
    <div className="space-y-3">
      {/* Top Action Control Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        {/* Search Bar */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, email, phone, session, or product..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-9 pr-8 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#F6550C] focus:border-transparent bg-white shadow-2xs"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5 rounded cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Global Toolbar Buttons */}
        <div className="flex items-center gap-2 flex-wrap text-xs">
          {/* Calendar / Custom Date Picker Button */}
          <button
            onClick={onOpenCalendar}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition cursor-pointer ${
              hasCustomDate
                ? "bg-orange-50 text-[#F6550C] border-orange-300 font-semibold shadow-2xs"
                : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
            }`}
            title="Open Calendar to choose custom date or date range"
          >
            <CalendarDays className={`w-3.5 h-3.5 ${hasCustomDate ? "text-[#F6550C]" : "text-gray-500"}`} />
            <span>{hasCustomDate && dateLabel ? dateLabel : "Calendar & Date"}</span>
          </button>

          {/* Clear Custom Date if active */}
          {hasCustomDate && (
            <button
              onClick={onClearCustomDates}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 text-xs transition cursor-pointer"
              title="Reset to default date range (Last 7 Days)"
            >
              <X className="w-3 h-3 text-gray-500" />
              <span>Clear Date</span>
            </button>
          )}

          {/* Privacy Mask Toggle */}
          <button
            onClick={onToggleUnmask}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition cursor-pointer ${
              isUnmasked
                ? "bg-amber-50 text-amber-800 border-amber-300"
                : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
            }`}
            title={isUnmasked ? "Mask contact numbers for privacy" : "Unmask full buyer phone numbers"}
          >
            {isUnmasked ? <EyeOff className="w-3.5 h-3.5 text-amber-600" /> : <Eye className="w-3.5 h-3.5 text-gray-500" />}
            <span>{isUnmasked ? "Mask Contact" : "Reveal Contact"}</span>
          </button>

          {/* Export CSV */}
          <button
            onClick={onExportCSV}
            disabled={totalFiltered === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-100 rounded-lg transition disabled:opacity-50 shadow-2xs cursor-pointer"
            title="Download filtered customer journeys to CSV"
          >
            <Download className="w-3.5 h-3.5 text-gray-500" />
            <span>Export CSV ({totalFiltered})</span>
          </button>

          {/* Time Range Selector */}
          <div className="flex items-center gap-1.5 bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-lg">
            <Clock className="w-3.5 h-3.5 text-gray-500" />
            <select
              value={hasCustomDate ? -1 : timeRange}
              onChange={(e) => {
                const val = Number(e.target.value);
                if (val === -1) {
                  onOpenCalendar();
                } else {
                  onTimeRangeChange(val);
                }
              }}
              className="bg-transparent text-gray-800 font-semibold text-xs focus:outline-none cursor-pointer"
            >
              {hasCustomDate && <option value={-1}>Custom Date Range</option>}
              <option value={1}>Today (24 Hours)</option>
              <option value={7}>Last 7 Days (Default)</option>
              <option value={30}>Last 30 Days</option>
              <option value={90}>Last 90 Days</option>
              <option value={0}>All Time</option>
              {!hasCustomDate && <option value={-1}>Custom Range...</option>}
            </select>
          </div>

          {/* Min Steps Selector */}
          <div className="flex items-center gap-1.5 bg-gray-50 border border-gray-200 px-2.5 py-1.5 rounded-lg" title="Filter low-intent bounce bots">
            <SlidersHorizontal className="w-3.5 h-3.5 text-gray-500" />
            <select
              value={minSteps}
              onChange={(e) => onMinStepsChange(Number(e.target.value))}
              className="bg-transparent text-gray-800 font-semibold text-xs focus:outline-none cursor-pointer"
            >
              <option value={1}>Min. 1 Step (All Visitors - Default)</option>
              <option value={2}>Min. 2 Steps</option>
              <option value={3}>Min. 3 Steps (Engaged)</option>
              <option value={5}>Min. 5 Steps (High Intent)</option>
            </select>
          </div>

          {/* Auto Refresh */}
          <label className="flex items-center gap-1.5 font-medium text-gray-600 bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-lg cursor-pointer hover:bg-gray-100">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => onAutoRefreshChange(e.target.checked)}
              className="rounded text-[#F6550C] focus:ring-[#F6550C]"
            />
            <span>Auto (12s)</span>
          </label>

          {/* Manual Refresh Button */}
          <button
            onClick={onRefresh}
            disabled={loading || refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-white bg-[#F6550C] hover:bg-[#e04a08] rounded-lg transition disabled:opacity-50 shadow-xs cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing || loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Tabs, Grouping, and View Mode Switcher */}
      <div className="bg-white rounded-xl border border-gray-200 p-2.5 shadow-2xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onStatusFilterChange(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition cursor-pointer ${
                statusFilter === tab.id
                  ? "bg-[#F6550C] text-white shadow-xs font-semibold"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Group by Day + Table/Grid Switcher */}
        <div className="flex items-center gap-2 self-end md:self-auto flex-shrink-0">
          {/* Group by Day Toggle */}
          <button
            type="button"
            onClick={() => onGroupByDayChange(!groupByDay)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition cursor-pointer ${
              groupByDay
                ? "bg-orange-50 text-[#F6550C] border-orange-200 shadow-2xs"
                : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100 hover:text-gray-900"
            }`}
            title="Group visitor sessions by day with daily metric headers"
          >
            <Calendar className={`w-3.5 h-3.5 ${groupByDay ? "text-[#F6550C]" : "text-gray-500"}`} />
            <span>Per-Day Grouping</span>
          </button>

          {/* Table / Grid Toggle */}
          <div className="flex items-center bg-gray-100 rounded-lg p-0.5 border border-gray-200">
            <button
              onClick={() => onViewModeChange("table")}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition cursor-pointer ${
                viewMode === "table"
                  ? "bg-white text-gray-900 shadow-2xs font-semibold"
                  : "text-gray-600 hover:text-gray-900"
              }`}
              title="Table View"
            >
              <LayoutList className="w-3.5 h-3.5 text-[#F6550C]" />
              <span>Table</span>
            </button>
            <button
              onClick={() => onViewModeChange("grid")}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition cursor-pointer ${
                viewMode === "grid"
                  ? "bg-white text-gray-900 shadow-2xs font-semibold"
                  : "text-gray-600 hover:text-gray-900"
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-gray-600" />
              <span>Grid</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
