"use client";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Info, PieChart, TrendingUp } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import { AttributionRevenue } from "@/app/types/marketing.types";
import StatCard from "../components/StatCard";

const AttributionPage = () => {
  const [data, setData] = useState<AttributionRevenue | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    marketingApi
      .get("/attribution/revenue-by-channel")
      .then((res) => setData(res.data.data))
      .catch(() => toast.error("Failed to load attribution data"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-800">Sales Attribution Dashboard</h1>
        <p className="text-sm text-gray-500">Which lead source produced a real, completed order.</p>
      </div>

      {loading ? (
        <p className="text-sm text-gray-400">Loading...</p>
      ) : data ? (
        <>
          <div className="flex items-start gap-2 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-4">
            <Info size={16} className="shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Attribution model: {data.model}</p>
              <p className="text-xs mt-1">{data.modelNote}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard icon={<PieChart />} title="Total Revenue" value={`₹${data.totalRevenue.toLocaleString()}`} />
            <StatCard icon={<PieChart />} title="Total Orders" value={data.totalOrders} color="text-blue-600" />
            <StatCard
              icon={<TrendingUp />}
              title="UTM Coverage"
              value={`${data.dataQuality.utmCoveragePercent}%`}
              color="text-amber-600"
            />
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-700">
            {data.dataQuality.utmMatchedOrders} of {data.dataQuality.leadMatchedOrders} lead-matched orders had real
            UTM data — those show a genuine marketing channel (SEO/Google Ads/Facebook/etc.). The rest show
            &quot;Unattributed — &lt;form&gt;&quot; since no campaign-source data was captured for that lead.
          </div>

          <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
            <h2 className="font-semibold text-gray-800 mb-3">Revenue by Channel</h2>
            {data.totalOrders === 0 ? (
              <p className="text-sm text-gray-400">No orders in this period yet.</p>
            ) : (
              <div className="space-y-3">
                {Object.entries(data.bySource).map(([source, stats]) => {
                  const pct = data.totalRevenue > 0 ? Math.round((stats.revenue / data.totalRevenue) * 100) : 0;
                  return (
                    <div key={source}>
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span className="text-gray-700">{source}</span>
                        <span className="font-medium text-gray-800">
                          ₹{stats.revenue.toLocaleString()} ({stats.orders} orders)
                        </span>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#F6550C]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      ) : (
        <p className="text-sm text-gray-400">Could not load attribution data.</p>
      )}
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["marketing"]}>
      <AttributionPage />
    </WithAuth>
  );
}
