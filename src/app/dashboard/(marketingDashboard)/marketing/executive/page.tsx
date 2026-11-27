"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "react-hot-toast";
import { Bot, IndianRupee, ListChecks, TrendingUp, Users } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import { ExecutiveSummary } from "@/app/types/marketing.types";
import StatCard from "../components/StatCard";

const ExecutivePage = () => {
  const [data, setData] = useState<ExecutiveSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    marketingApi
      .get("/executive/summary")
      .then((res) => setData(res.data.data))
      .catch(() => toast.error("Failed to load executive summary"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-6 text-sm text-gray-400">Loading...</div>;
  }
  if (!data) {
    return <div className="p-6 text-sm text-gray-400">Could not load the executive summary.</div>;
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-800">Executive Dashboard</h1>
        <p className="text-sm text-gray-500">Top-level rollup — every tile links into its source module.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Link href="/dashboard/marketing/revenue">
          <StatCard icon={<IndianRupee />} title="Revenue (30d)" value={data.revenue.revenue} color="text-green-600" />
        </Link>
        <Link href="/dashboard/marketing/traffic">
          <StatCard icon={<TrendingUp />} title="Organic Sessions (30d)" value={data.traffic.organicSessions30d} color="text-blue-600" />
        </Link>
        <Link href="/dashboard/marketing/leads">
          <StatCard icon={<Users />} title="Leads" value={data.leads.total} color="text-purple-600" />
        </Link>
        <Link href="/dashboard/marketing/seo-tasks">
          <StatCard icon={<ListChecks />} title="SEO Tasks Completed" value={`${data.seoTasksCompletedPercent}%`} />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Link href="/dashboard/marketing/revenue">
          <StatCard icon={<IndianRupee />} title="Marketing ROI" value={data.revenue.marketingRoi !== null ? `${data.revenue.marketingRoi}x` : "—"} />
        </Link>
        <Link href="/dashboard/marketing/vendor-analytics">
          <StatCard icon={<Users />} title="Avg. Vendor Growth Score" value={data.vendors.avgScore} color="text-amber-600" />
        </Link>
        <Link href="/dashboard/marketing/geo-ai">
          <StatCard icon={<Bot />} title="AI Visibility Score" value={`${data.aiVisibility.visibilityScore}%`} color="text-indigo-600" />
        </Link>
        <Link href="/dashboard/marketing/leads">
          <StatCard icon={<Users />} title="New Leads This Week" value={data.leads.newThisWeek} />
        </Link>
      </div>

      <div className="bg-white rounded-xl shadow-md border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-semibold text-gray-800">Revenue Forecast</h2>
          <span className="text-xs text-gray-400">{data.forecast.method}</span>
        </div>
        {data.forecast.projectedNext30d !== null ? (
          <p className="text-2xl font-bold text-gray-800">
            ₹{data.forecast.projectedNext30d.toLocaleString()}{" "}
            <span className={`text-sm font-medium ${data.forecast.growthRate! >= 0 ? "text-green-600" : "text-red-600"}`}>
              ({data.forecast.growthRate! >= 0 ? "+" : ""}
              {data.forecast.growthRate}%)
            </span>
          </p>
        ) : (
          <p className="text-sm text-gray-400">Not enough order history yet.</p>
        )}
        <p className="text-xs text-gray-400 mt-1">{data.forecast.note}</p>
      </div>

      <div className="bg-white rounded-xl shadow-md border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-800 mb-3">Revenue Detail</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          <div>
            <p className="text-xs text-gray-400">Orders (30d)</p>
            <p className="font-semibold">{data.revenue.orderCount}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Avg Order Value</p>
            <p className="font-semibold">₹{data.revenue.avgOrderValue}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Repeat Purchase Rate</p>
            <p className="font-semibold">{data.revenue.repeatPurchaseRate}%</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">CAC</p>
            <p className="font-semibold">{data.revenue.cac !== null ? `₹${data.revenue.cac}` : "—"}</p>
          </div>
        </div>
        {data.revenue.profit === null && (
          <p className="text-xs text-gray-400 mt-3">{data.revenue.profitNote}</p>
        )}
      </div>
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["marketing"]}>
      <ExecutivePage />
    </WithAuth>
  );
}
