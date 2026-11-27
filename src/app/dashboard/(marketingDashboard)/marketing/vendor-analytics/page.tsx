"use client";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Settings, TrendingUp, Users, X } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import { VendorAnalyticsSummary, VendorMetric, VendorScoreWeights } from "@/app/types/marketing.types";
import StatCard from "../components/StatCard";

const VendorAnalyticsPage = () => {
  const [metrics, setMetrics] = useState<VendorMetric[]>([]);
  const [summary, setSummary] = useState<VendorAnalyticsSummary | null>(null);
  const [weights, setWeights] = useState<VendorScoreWeights | null>(null);
  const [loading, setLoading] = useState(true);
  const [showWeights, setShowWeights] = useState(false);
  const [weightsForm, setWeightsForm] = useState({ sales: 0.4, productViews: 0.2, inquiries: 0.2, conversionRate: 0.2 });

  const fetchAll = async () => {
    try {
      const [metricsRes, summaryRes, weightsRes] = await Promise.all([
        marketingApi.get("/vendor-analytics"),
        marketingApi.get("/vendor-analytics/summary"),
        marketingApi.get("/vendor-analytics/weights"),
      ]);
      setMetrics(metricsRes.data.data);
      setSummary(summaryRes.data.data);
      setWeights(weightsRes.data.data);
      setWeightsForm({
        sales: weightsRes.data.data.sales,
        productViews: weightsRes.data.data.productViews,
        inquiries: weightsRes.data.data.inquiries,
        conversionRate: weightsRes.data.data.conversionRate,
      });
    } catch {
      toast.error("Failed to load vendor analytics");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const saveWeights = async () => {
    try {
      await marketingApi.put("/vendor-analytics/weights", weightsForm);
      toast.success("Weights updated");
      setShowWeights(false);
      fetchAll();
    } catch {
      toast.error("Failed to update weights");
    }
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Vendor Marketing Analytics</h1>
          <p className="text-sm text-gray-500">
            Computed from real Product/Order/Inquiry data, grouped by seller — not a duplicate vendor system.
          </p>
        </div>
        <button
          onClick={() => setShowWeights(true)}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <Settings size={15} />
          Growth Score Weights
        </button>
      </div>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard icon={<Users />} title="Tracked Vendors" value={summary.totalVendors} />
          <StatCard icon={<TrendingUp />} title="Avg. Growth Score" value={summary.avgScore} color="text-blue-600" />
          <StatCard icon={<TrendingUp />} title="Top Vendor" value={summary.topVendor?.sellerName ?? "—"} color="text-green-600" />
        </div>
      )}

      {weights && (
        <p className="text-xs text-gray-400">
          Current weighting: Sales {Math.round(weights.sales * 100)}% · Views {Math.round(weights.productViews * 100)}% ·
          Inquiries {Math.round(weights.inquiries * 100)}% · Conversion {Math.round(weights.conversionRate * 100)}%
        </p>
      )}

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                {["Vendor", "Products", "Views", "Inquiries", "Revenue", "Orders", "Conv. Rate", "Growth Score"].map((h) => (
                  <th key={h} className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-3 py-6 text-center text-gray-400">
                    Loading...
                  </td>
                </tr>
              ) : metrics.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-6 text-center text-gray-400">
                    No vendors with live products yet.
                  </td>
                </tr>
              ) : (
                metrics.map((m) => (
                  <tr key={m.sellerEmail} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-3 py-3 font-medium text-gray-800">{m.sellerName}</td>
                    <td className="px-3 py-3 text-gray-600">{m.productCount}</td>
                    <td className="px-3 py-3 text-gray-600">{m.productsViewed}</td>
                    <td className="px-3 py-3 text-gray-600">{m.inquiries}</td>
                    <td className="px-3 py-3 text-gray-600">₹{m.revenue.toLocaleString()}</td>
                    <td className="px-3 py-3 text-gray-600">{m.orderCount}</td>
                    <td className="px-3 py-3 text-gray-600">{(m.conversionRate * 100).toFixed(2)}%</td>
                    <td className="px-3 py-3">
                      <span className="text-sm font-semibold text-[#F6550C]">{m.vendorGrowthScore}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showWeights && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-800">Growth Score Weights</h2>
              <button onClick={() => setShowWeights(false)}>
                <X size={18} className="text-gray-400" />
              </button>
            </div>
            <p className="text-xs text-gray-500">Each weight is a fraction (e.g. 0.4 = 40%). They don't need to sum to 1.</p>
            {(["sales", "productViews", "inquiries", "conversionRate"] as const).map((key) => (
              <div key={key}>
                <label className="text-xs font-medium text-gray-500 capitalize">{key}</label>
                <input
                  type="number"
                  step="0.05"
                  value={weightsForm[key]}
                  onChange={(e) => setWeightsForm({ ...weightsForm, [key]: Number(e.target.value) })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm mt-1"
                />
              </div>
            ))}
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowWeights(false)} className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600">
                Cancel
              </button>
              <button onClick={saveWeights} className="px-4 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600">
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["marketing"]}>
      <VendorAnalyticsPage />
    </WithAuth>
  );
}
