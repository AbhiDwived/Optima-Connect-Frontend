import React, { useState, useEffect } from "react";
import {
  CalendarDays,
  Calendar,
  X,
  ChevronLeft,
  ChevronRight,
  Check,
  RotateCcw,
} from "lucide-react";
import { formatToDDMMYYYY } from "../utils/customerJourneyUtils";

export type PresetKey =
  | "today"
  | "yesterday"
  | "last7days"
  | "last30days"
  | "thisMonth"
  | "lastMonth"
  | "all";

interface CustomerJourneyCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  timeRange: number; // 1, 7, 30, 90, 0
  onApplyRange: (start?: string, end?: string, label?: string) => void;
  onApplyPreset: (days: number, label: string) => void;
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const CustomerJourneyCalendarModal: React.FC<CustomerJourneyCalendarModalProps> = ({
  isOpen,
  onClose,
  startDate,
  endDate,
  timeRange,
  onApplyRange,
  onApplyPreset,
}) => {
  const [tab, setTab] = useState<"range" | "single" | "month">("range");
  const [tempStart, setTempStart] = useState<string>(startDate || "");
  const [tempEnd, setTempEnd] = useState<string>(endDate || "");
  const [tempSingle, setTempSingle] = useState<string>(startDate || "");
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());

  // Synchronize internal state whenever modal opens or props change
  useEffect(() => {
    if (isOpen) {
      setTempStart(startDate || "");
      setTempEnd(endDate || "");
      setTempSingle(startDate || "");
    }
  }, [isOpen, startDate, endDate]);

  if (!isOpen) return null;

  // Handle Preset Click
  const handlePresetSelect = (key: PresetKey) => {
    const today = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const fmt = (d: Date) =>
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    if (key === "today") {
      const todayStr = fmt(today);
      onApplyRange(todayStr, todayStr, "Today");
      onClose();
    } else if (key === "yesterday") {
      const y = new Date(today);
      y.setDate(y.getDate() - 1);
      const yStr = fmt(y);
      onApplyRange(yStr, yStr, "Yesterday");
      onClose();
    } else if (key === "last7days") {
      onApplyPreset(7, "Last 7 Days");
      onClose();
    } else if (key === "last30days") {
      onApplyPreset(30, "Last 30 Days");
      onClose();
    } else if (key === "thisMonth") {
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      onApplyRange(fmt(startOfMonth), fmt(today), `${MONTH_NAMES[today.getMonth()]} ${today.getFullYear()}`);
      onClose();
    } else if (key === "lastMonth") {
      const startOfLast = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const endOfLast = new Date(today.getFullYear(), today.getMonth(), 0);
      onApplyRange(
        fmt(startOfLast),
        fmt(endOfLast),
        `${MONTH_NAMES[startOfLast.getMonth()]} ${startOfLast.getFullYear()}`
      );
      onClose();
    } else if (key === "all") {
      onApplyPreset(0, "All Time");
      onClose();
    }
  };

  // Handle Month Select
  const handleSelectMonth = (year: number, monthIndex: number) => {
    const pad = (n: number) => String(n).padStart(2, "0");
    const start = `${year}-${pad(monthIndex + 1)}-01`;
    const lastDay = new Date(year, monthIndex + 1, 0).getDate();
    const end = `${year}-${pad(monthIndex + 1)}-${pad(lastDay)}`;
    const label = `${MONTH_NAMES[monthIndex]} ${year}`;
    onApplyRange(start, end, label);
    onClose();
  };

  // Handle Custom Range Submit
  const handleApplyCustomRange = () => {
    if (!tempStart && !tempEnd) {
      onApplyPreset(7, "Last 7 Days");
      onClose();
      return;
    }

    let finalStart = tempStart;
    let finalEnd = tempEnd;

    // If only one was chosen, mirror or bound
    if (finalStart && !finalEnd) {
      finalEnd = finalStart;
    } else if (!finalStart && finalEnd) {
      finalStart = finalEnd;
    }

    // Ensure start <= end
    if (finalStart > finalEnd) {
      const swap = finalStart;
      finalStart = finalEnd;
      finalEnd = swap;
    }

    const label =
      finalStart === finalEnd
        ? formatToDDMMYYYY(finalStart)
        : `${formatToDDMMYYYY(finalStart)} – ${formatToDDMMYYYY(finalEnd)}`;

    onApplyRange(finalStart, finalEnd, label);
    onClose();
  };

  // Handle Single Date Submit
  const handleApplySingleDate = () => {
    if (!tempSingle) return;
    const label = formatToDDMMYYYY(tempSingle);
    onApplyRange(tempSingle, tempSingle, label);
    onClose();
  };

  const isCustomActive = Boolean(startDate || endDate);

  return (
    <div
      className="fixed inset-0 bg-black/40 backdrop-blur-2xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-orange-100/80 text-[#F6550C] rounded-xl shadow-2xs">
              <CalendarDays className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900">
                Filter Customer Journeys by Date
              </h3>
              <p className="text-xs text-gray-500">
                Pick a calendar date range or single day to inspect visitor activity
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-200/50 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {/* Quick Presets */}
          <div>
            <span className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">
              Quick Presets
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: "today" as PresetKey, label: "Today" },
                { key: "yesterday" as PresetKey, label: "Yesterday" },
                { key: "last7days" as PresetKey, label: "Last 7 Days (Default)" },
                { key: "last30days" as PresetKey, label: "Last 30 Days" },
                { key: "thisMonth" as PresetKey, label: "This Month" },
                { key: "lastMonth" as PresetKey, label: "Last Month" },
                { key: "all" as PresetKey, label: "All Time" },
              ].map((preset) => {
                const isActive =
                  !isCustomActive &&
                  ((preset.key === "last7days" && timeRange === 7) ||
                    (preset.key === "last30days" && timeRange === 30) ||
                    (preset.key === "today" && timeRange === 1) ||
                    (preset.key === "all" && timeRange === 0));

                return (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => handlePresetSelect(preset.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer border ${
                      isActive
                        ? "bg-[#F6550C] text-white border-[#F6550C] shadow-2xs"
                        : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100 hover:border-gray-300"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex border-b border-gray-200 pt-1">
            <button
              type="button"
              onClick={() => setTab("range")}
              className={`pb-2 px-3 text-xs font-semibold transition border-b-2 flex items-center gap-1.5 cursor-pointer ${
                tab === "range"
                  ? "border-[#F6550C] text-[#F6550C]"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Custom Date Range</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("single")}
              className={`pb-2 px-3 text-xs font-semibold transition border-b-2 flex items-center gap-1.5 cursor-pointer ${
                tab === "single"
                  ? "border-[#F6550C] text-[#F6550C]"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Single Specific Day</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("month")}
              className={`pb-2 px-3 text-xs font-semibold transition border-b-2 flex items-center gap-1.5 cursor-pointer ${
                tab === "month"
                  ? "border-[#F6550C] text-[#F6550C]"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              <span>By Month</span>
            </button>
          </div>

          {/* Tab 1: Custom Date Range */}
          {tab === "range" && (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-gray-700">
                    From Date (Start):
                  </label>
                  <input
                    type="date"
                    value={tempStart}
                    onChange={(e) => setTempStart(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#F6550C] focus:border-transparent shadow-2xs"
                  />
                  {tempStart && (
                    <p className="text-[11px] text-gray-500">
                      Formatted: <span className="font-semibold text-gray-800">{formatToDDMMYYYY(tempStart)}</span>
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-gray-700">
                    To Date (End):
                  </label>
                  <input
                    type="date"
                    value={tempEnd}
                    onChange={(e) => setTempEnd(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#F6550C] focus:border-transparent shadow-2xs"
                  />
                  {tempEnd && (
                    <p className="text-[11px] text-gray-500">
                      Formatted: <span className="font-semibold text-gray-800">{formatToDDMMYYYY(tempEnd)}</span>
                    </p>
                  )}
                </div>
              </div>

              {(tempStart || tempEnd) && (
                <div className="p-2.5 bg-orange-50/60 border border-orange-200 rounded-xl flex items-center justify-between text-xs text-orange-900">
                  <span className="font-medium">
                    Selected: <strong>{tempStart ? formatToDDMMYYYY(tempStart) : "Start"}</strong> to{" "}
                    <strong>{tempEnd ? formatToDDMMYYYY(tempEnd) : "Today"}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setTempStart("");
                      setTempEnd("");
                    }}
                    className="text-xs text-orange-700 hover:text-orange-950 font-semibold underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Single Day Selection */}
          {tab === "single" && (
            <div className="space-y-3 pt-1">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-gray-700">
                  Choose a Specific Day:
                </label>
                <input
                  type="date"
                  value={tempSingle}
                  onChange={(e) => setTempSingle(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#F6550C] focus:border-transparent shadow-2xs"
                />
              </div>
              {tempSingle && (
                <div className="p-2.5 bg-orange-50/60 border border-orange-200 rounded-xl text-xs text-orange-900 font-medium">
                  Showing sessions recorded solely on{" "}
                  <strong>{formatToDDMMYYYY(tempSingle)}</strong> (00:00 to 23:59 IST)
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Monthly Grid Selector */}
          {tab === "month" && (
            <div className="space-y-3 pt-1">
              {/* Year Navigation */}
              <div className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-xl border border-gray-200">
                <button
                  type="button"
                  onClick={() => setSelectedYear((prev) => prev - 1)}
                  className="p-1 text-gray-600 hover:bg-white rounded transition cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-bold text-gray-800">Year {selectedYear}</span>
                <button
                  type="button"
                  onClick={() => setSelectedYear((prev) => prev + 1)}
                  className="p-1 text-gray-600 hover:bg-white rounded transition cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Months Grid */}
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {MONTH_NAMES.map((name, idx) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => handleSelectMonth(selectedYear, idx)}
                    className="py-2 px-2 rounded-lg text-center transition border text-xs font-semibold bg-white hover:bg-orange-50 hover:border-orange-200 text-gray-700 hover:text-[#F6550C] cursor-pointer"
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-gray-100 bg-gray-50/60 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onApplyPreset(7, "Last 7 Days");
              onClose();
            }}
            className="inline-flex items-center gap-1 text-xs text-gray-600 hover:text-gray-900 font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset (Last 7 Days)</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-200/60 rounded-lg transition cursor-pointer"
            >
              Cancel
            </button>

            {tab === "range" && (
              <button
                type="button"
                onClick={handleApplyCustomRange}
                disabled={!tempStart && !tempEnd}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-[#F6550C] hover:bg-[#d44304] rounded-lg transition shadow-xs disabled:opacity-50 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Apply Date Range</span>
              </button>
            )}

            {tab === "single" && (
              <button
                type="button"
                onClick={handleApplySingleDate}
                disabled={!tempSingle}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-[#F6550C] hover:bg-[#d44304] rounded-lg transition shadow-xs disabled:opacity-50 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Apply Day</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
