import React from "react";
import { Users, Eye, ShoppingCart, AlertTriangle, TrendingDown } from "lucide-react";

interface CustomerJourneyStatsProps {
  stats: {
    totalSessions: number;
    activeCarts: number;
    abandonedCarts: number;
    totalProductViews: number;
  };
  timeRange: number;
  dateLabel?: string;
}

export const CustomerJourneyStats: React.FC<CustomerJourneyStatsProps> = ({
  stats,
  timeRange,
  dateLabel,
}) => {
  const abandonmentRate =
    stats.activeCarts > 0
      ? Math.round((stats.abandonedCarts / stats.activeCarts) * 100)
      : 0;

  const timeLabel =
    dateLabel ||
    (timeRange === 0 ? "All Time" : timeRange === 1 ? "Last 24h" : `Last ${timeRange} Days`);

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Total Sessions */}
      <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-xs hover:border-gray-300 transition">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium text-gray-500">Tracked Visitors ({timeLabel})</p>
          <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
            <Users className="w-4 h-4" />
          </div>
        </div>
        <p className="text-2xl font-bold text-gray-900 mt-2">{stats.totalSessions}</p>
        <p className="text-[11px] text-gray-400 mt-0.5">Active visitor telemetry streams</p>
      </div>

      {/* Product Detail Views */}
      <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-xs hover:border-gray-300 transition">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium text-gray-500">Product Detail Views</p>
          <div className="p-2 rounded-lg bg-purple-50 text-purple-600">
            <Eye className="w-4 h-4" />
          </div>
        </div>
        <p className="text-2xl font-bold text-gray-900 mt-2">{stats.totalProductViews}</p>
        <p className="text-[11px] text-gray-400 mt-0.5">Catalog products inspected</p>
      </div>

      {/* Active Carts */}
      <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-xs hover:border-gray-300 transition">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium text-gray-500">Active Carts</p>
          <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
            <ShoppingCart className="w-4 h-4" />
          </div>
        </div>
        <p className="text-2xl font-bold text-gray-900 mt-2">{stats.activeCarts}</p>
        <p className="text-[11px] text-gray-400 mt-0.5">Sessions with item additions</p>
      </div>

      {/* Cart Abandonments */}
      <div className="bg-white rounded-xl p-4 border border-amber-200 bg-amber-50/30 shadow-xs hover:border-amber-300 transition">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <p className="text-xs font-medium text-amber-900">Cart Abandonments</p>
            {abandonmentRate > 0 && (
              <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded">
                {abandonmentRate}% rate
              </span>
            )}
          </div>
          <div className="p-2 rounded-lg bg-amber-100 text-amber-700">
            <AlertTriangle className="w-4 h-4" />
          </div>
        </div>
        <p className="text-2xl font-bold text-amber-950 mt-2">{stats.abandonedCarts}</p>
        <p className="text-[11px] text-amber-700 mt-0.5">Added to cart without completing checkout</p>
      </div>
    </div>
  );
};
