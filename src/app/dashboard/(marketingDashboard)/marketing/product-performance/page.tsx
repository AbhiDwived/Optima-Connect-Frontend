"use client";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { AlertTriangle, Eye, Info, Package, TrendingUp } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import { ProductPerformanceSummary, ProductRankItem, ProductRankings } from "@/app/types/marketing.types";
import StatCard from "../components/StatCard";

type TTab = "mostViewed" | "mostWishlisted" | "highestRevenue" | "lowPerforming";

const TAB_LABELS: Record<TTab, string> = {
  mostViewed: "Most Viewed",
  mostWishlisted: "Most Wishlisted",
  highestRevenue: "Highest Revenue",
  lowPerforming: "Low Performing",
};

const RankTable = ({ items }: { items: ProductRankItem[] }) => (
  <div className="overflow-x-auto">
    <table className="min-w-full text-sm">
      <thead>
        <tr className="text-left text-xs font-semibold uppercase text-gray-500 border-b border-gray-200">
          <th className="py-2 pr-2">Product</th>
          <th className="py-2 pr-2">Views</th>
          <th className="py-2 pr-2">Wishlisted</th>
          <th className="py-2 pr-2">Revenue</th>
          <th className="py-2 pr-2">Stock</th>
          <th className="py-2">SEO Score</th>
        </tr>
      </thead>
      <tbody>
        {items.length === 0 ? (
          <tr>
            <td colSpan={6} className="py-6 text-center text-gray-400">
              No data yet.
            </td>
          </tr>
        ) : (
          items.map((p) => (
            <tr key={p._id} className="border-b border-gray-50">
              <td className="py-2 pr-2 font-medium text-gray-800">{p.name}</td>
              <td className="py-2 pr-2 text-gray-600">{p.viewCount}</td>
              <td className="py-2 pr-2 text-gray-600">{p.wishlistCount}</td>
              <td className="py-2 pr-2 text-gray-600">₹{p.revenue.toLocaleString()}</td>
              <td className="py-2 pr-2 text-gray-600">{p.stockQuantity}</td>
              <td className="py-2">
                <span
                  className={`text-xs font-semibold px-2 py-1 rounded-full ${
                    p.seoScore >= 66
                      ? "bg-green-50 text-green-700"
                      : p.seoScore >= 33
                      ? "bg-amber-50 text-amber-700"
                      : "bg-red-50 text-red-700"
                  }`}
                >
                  {p.seoScore}%
                </span>
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  </div>
);

const ProductPerformancePage = () => {
  const [rankings, setRankings] = useState<ProductRankings | null>(null);
  const [summary, setSummary] = useState<ProductPerformanceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TTab>("mostViewed");

  useEffect(() => {
    Promise.all([marketingApi.get("/product-performance/rankings"), marketingApi.get("/product-performance/summary")])
      .then(([rankingsRes, summaryRes]) => {
        setRankings(rankingsRes.data.data);
        setSummary(summaryRes.data.data);
      })
      .catch(() => toast.error("Failed to load product performance data"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-800">Product Performance Dashboard</h1>
        <p className="text-sm text-gray-500">Real rankings computed from the live product catalog and order history.</p>
      </div>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard icon={<Package />} title="Total Products" value={summary.totalProducts} />
          <StatCard icon={<TrendingUp />} title="Total Revenue" value={`₹${summary.totalRevenue.toLocaleString()}`} color="text-green-600" />
          <StatCard icon={<AlertTriangle />} title="Low Stock" value={summary.lowStockCount} color="text-amber-600" />
          <StatCard icon={<Eye />} title="Total Views" value={summary.totalViews} />
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-400">Loading...</p>
      ) : rankings ? (
        <>
          <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
            <div className="flex gap-1 border-b border-gray-200 mb-3">
              {(Object.keys(TAB_LABELS) as TTab[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${
                    tab === t ? "border-[#F6550C] text-[#F6550C]" : "border-transparent text-gray-500"
                  }`}
                >
                  {TAB_LABELS[t]}
                </button>
              ))}
            </div>
            <RankTable items={rankings[tab]} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
              <h2 className="font-semibold text-gray-800 mb-3">Low Stock Risk</h2>
              <RankTable items={rankings.inventoryRisk.lowStock} />
            </div>
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
              <h2 className="font-semibold text-gray-800 mb-3">Dead Stock (no views, in stock)</h2>
              <RankTable items={rankings.inventoryRisk.deadStock} />
            </div>
          </div>

          <div className="flex items-start gap-2 text-sm text-gray-500 bg-gray-50 border border-gray-200 rounded-lg p-4">
            <Info size={14} className="shrink-0 mt-0.5 text-gray-400" />
            {rankings.untrackedMetrics.note}
          </div>
        </>
      ) : (
        <p className="text-sm text-gray-400">Could not load rankings.</p>
      )}
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["marketing"]}>
      <ProductPerformancePage />
    </WithAuth>
  );
}
