import React from "react";
import { Tag, CheckCircle2, Clock, TrendingUp } from "lucide-react";

interface StatsData {
  total: number;
  globalCount: number;
  productCount: number;
  active: number;
  expired: number;
  inactive: number;
  totalUsage: number;
}

interface CouponStatsCardsProps {
  stats: StatsData;
}

export default function CouponStatsCards({ stats }: CouponStatsCardsProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Total Coupons</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-bold text-gray-900">{stats.total}</span>
            <span className="text-[11px] text-gray-500">
              ({stats.globalCount} global, {stats.productCount} product)
            </span>
          </div>
        </div>
        <div className="w-12 h-12 rounded-xl bg-orange-50 text-[#F6550C] flex items-center justify-center">
          <Tag size={22} />
        </div>
      </div>

      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Active Coupons</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-bold text-emerald-600">{stats.active}</span>
            <span className="text-[11px] text-emerald-600 font-medium">Ready to use</span>
          </div>
        </div>
        <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
          <CheckCircle2 size={22} />
        </div>
      </div>

      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Expired / Inactive</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-bold text-amber-600">{stats.expired + stats.inactive}</span>
            <span className="text-[11px] text-gray-500">
              ({stats.expired} expired, {stats.inactive} paused)
            </span>
          </div>
        </div>
        <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
          <Clock size={22} />
        </div>
      </div>

      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Total Redemptions</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-bold text-blue-600">{stats.totalUsage}</span>
            <span className="text-[11px] text-blue-600 font-medium">Times applied</span>
          </div>
        </div>
        <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
          <TrendingUp size={22} />
        </div>
      </div>
    </div>
  );
}
