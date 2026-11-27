import React from "react";
import {
  CalendarDays,
  Users,
  Phone,
  ShoppingCart,
  AlertTriangle,
  ChevronRight,
  Filter,
  CheckCircle2,
  X,
} from "lucide-react";
import { DailySummaryItem } from "../types/customerJourney.types";
import { formatDayHeader } from "../utils/customerJourneyUtils";

interface CustomerJourneyDailyBreakdownProps {
  dailySummary: DailySummaryItem[];
  selectedDate?: string; // YYYY-MM-DD if a single day filter is active
  onSelectDate: (date: string) => void;
  onClearDateFilter: () => void;
}

export const CustomerJourneyDailyBreakdown: React.FC<CustomerJourneyDailyBreakdownProps> = ({
  dailySummary,
  selectedDate,
  onSelectDate,
  onClearDateFilter,
}) => {
  if (!dailySummary || dailySummary.length === 0) {
    return null;
  }

  // Calculate totals across daily summary
  const totalDays = dailySummary.length;
  const totalTrackedSessions = dailySummary.reduce((acc, d) => acc + d.totalSessions, 0);
  const totalLeads = dailySummary.reduce((acc, d) => acc + d.leadsCount, 0);
  const totalCarts = dailySummary.reduce((acc, d) => acc + d.cartCount, 0);

  return (
    <div className="bg-white rounded-2xl border border-gray-200/90 p-4 shadow-2xs space-y-3">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-2 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-orange-50 text-[#F6550C] border border-orange-100">
            <CalendarDays className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                Daily Activity Breakdown ({totalDays} Days)
              </h3>
              {selectedDate && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-orange-100 text-[#F6550C] border border-orange-200">
                  <Filter className="w-3 h-3" />
                  Filtered: {formatDayHeader(selectedDate).label}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onClearDateFilter();
                    }}
                    className="hover:text-red-600 transition ml-0.5 cursor-pointer"
                    title="Remove single day filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
            </div>
            <p className="text-[11px] text-gray-500">
              Click any day pill below to filter journeys for that date specifically
            </p>
          </div>
        </div>

        {/* Aggregate mini pills */}
        <div className="flex items-center gap-2 flex-wrap text-[11px] text-gray-600">
          <span className="px-2 py-1 rounded-lg bg-gray-50 border border-gray-200 font-medium">
            <strong className="text-gray-900">{totalTrackedSessions}</strong> Total Sessions
          </span>
          <span className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
            <strong className="text-emerald-950">{totalLeads}</strong> Leads
          </span>
          <span className="px-2 py-1 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 font-medium">
            <strong className="text-blue-950">{totalCarts}</strong> In Cart
          </span>
        </div>
      </div>

      {/* Horizontal Day Cards Carousel / Strip */}
      <div className="overflow-x-auto pb-1.5 pt-0.5 scrollbar-thin">
        <div className="flex items-stretch gap-2.5 min-w-max">
          {dailySummary.map((item) => {
            const header = formatDayHeader(item.date);
            const isSelected = selectedDate === item.date;

            return (
              <button
                key={item.date}
                type="button"
                onClick={() => {
                  if (isSelected) {
                    onClearDateFilter();
                  } else {
                    onSelectDate(item.date);
                  }
                }}
                className={`text-left p-3 rounded-xl border transition-all cursor-pointer flex flex-col justify-between min-w-[170px] max-w-[200px] group ${
                  isSelected
                    ? "bg-orange-50/90 border-[#F6550C] ring-2 ring-[#F6550C]/20 shadow-xs"
                    : "bg-white hover:bg-gray-50/80 border-gray-200 hover:border-gray-300"
                }`}
                title={`Click to filter solely to ${header.label}`}
              >
                <div>
                  {/* Day Label & Badge */}
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <span
                      className={`text-xs font-bold truncate ${
                        isSelected
                          ? "text-[#F6550C]"
                          : header.isToday
                          ? "text-emerald-700"
                          : "text-gray-900"
                      }`}
                    >
                      {header.isToday ? "Today" : header.isYesterday ? "Yesterday" : header.dayName}
                    </span>
                    <span className="text-[10px] text-gray-400 font-medium whitespace-nowrap">
                      {header.formattedDate.replace(/, \d{4}/, "")}
                    </span>
                  </div>

                  {/* Sessions Count */}
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-lg font-extrabold text-gray-900 leading-none">
                      {item.totalSessions}
                    </span>
                    <span className="text-[11px] text-gray-500 font-medium">sessions</span>
                  </div>
                </div>

                {/* Sub metrics: Leads & Cart */}
                <div className="mt-2.5 pt-2 border-t border-gray-100 flex items-center justify-between gap-1 text-[11px]">
                  <div className="flex items-center gap-1.5">
                    {item.leadsCount > 0 ? (
                      <span
                        className="inline-flex items-center gap-0.5 text-emerald-700 font-semibold"
                        title={`${item.leadsCount} verified buyer phone leads`}
                      >
                        <Phone className="w-3 h-3 text-emerald-600" />
                        <span>{item.leadsCount}</span>
                      </span>
                    ) : (
                      <span className="text-gray-300 text-[10px]">0 leads</span>
                    )}

                    {item.cartCount > 0 && (
                      <span
                        className="inline-flex items-center gap-0.5 text-blue-700 font-medium ml-1"
                        title={`${item.cartCount} sessions with items in cart`}
                      >
                        <ShoppingCart className="w-3 h-3 text-blue-600" />
                        <span>{item.cartCount}</span>
                      </span>
                    )}

                    {item.abandonedCount > 0 && (
                      <span
                        className="inline-flex items-center gap-0.5 text-amber-700 font-medium"
                        title={`${item.abandonedCount} abandoned carts`}
                      >
                        <AlertTriangle className="w-3 h-3 text-amber-600" />
                        <span>{item.abandonedCount}</span>
                      </span>
                    )}
                  </div>

                  {isSelected ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#F6550C] flex-shrink-0" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-gray-500 transition-colors flex-shrink-0" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
