"use client";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { DollarSign, Info, RefreshCw, ShoppingBag, TrendingUp, Users } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import { RevenueMetrics } from "@/app/types/marketing.types";
import StatCard from "../components/StatCard";

const firstOfMonth = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);
};
const today = () => new Date().toISOString().slice(0, 10);

const RevenuePage = () => {
  const [metrics, setMetrics] = useState<RevenueMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState(firstOfMonth());
  const [to, setTo] = useState(today());

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const res = await marketingApi.get("/revenue/metrics", { params: { from, to } });
      setMetrics(res.data.data);
    } catch {
      toast.error("Failed to load revenue metrics");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Revenue Analytics</h1>
          <p className="text-sm text-gray-500">Computed from real orders and Campaign Manager spend.</p>
        </div>
        <div className="flex items-center gap-2">
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm" />
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm" />
          <button
            onClick={fetchMetrics}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600"
          >
            <RefreshCw size={14} />
            Apply
          </button>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-gray-400">Loading...</p>
      ) : metrics ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard icon={<DollarSign />} title="Revenue" value={`₹${metrics.revenue.toLocaleString()}`} />
            <StatCard icon={<ShoppingBag />} title="Orders" value={metrics.orderCount} color="text-blue-600" />
            <StatCard icon={<TrendingUp />} title="Avg. Order Value" value={`₹${metrics.avgOrderValue.toLocaleString()}`} color="text-green-600" />
            <StatCard icon={<Users />} title="Repeat Purchase Rate" value={`${metrics.repeatPurchaseRate}%`} color="text-purple-600" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard icon={<Users />} title="Customer LTV" value={`₹${metrics.clv.toLocaleString()}`} />
            <StatCard icon={<DollarSign />} title="CAC" value={metrics.cac !== null ? `₹${metrics.cac.toLocaleString()}` : "—"} color="text-amber-600" />
            <StatCard icon={<TrendingUp />} title="LTV : CAC" value={metrics.ltvToCacRatio !== null ? `${metrics.ltvToCacRatio}x` : "—"} />
            <StatCard
              icon={<TrendingUp />}
              title="Marketing ROI"
              value={metrics.marketingRoi !== null ? `${metrics.marketingRoi}x` : "—"}
              color={metrics.marketingRoi !== null && metrics.marketingRoi >= 0 ? "text-green-600" : "text-red-600"}
            />
          </div>

          <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 text-sm text-gray-600 space-y-1">
            <p>
              Campaign spend in period: <span className="font-medium text-gray-800">₹{metrics.campaignSpend.toLocaleString()}</span>
            </p>
            <p>
              New customers in period: <span className="font-medium text-gray-800">{metrics.newCustomerCount}</span>
            </p>
          </div>

          <div className="flex items-start gap-2 text-sm text-gray-500 bg-gray-50 border border-gray-200 rounded-lg p-4">
            <Info size={14} className="shrink-0 mt-0.5 text-gray-400" />
            {metrics.profitNote}
          </div>
        </>
      ) : (
        <p className="text-sm text-gray-400">Could not load revenue metrics.</p>
      )}
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["marketing"]}>
      <RevenuePage />
    </WithAuth>
  );
}
