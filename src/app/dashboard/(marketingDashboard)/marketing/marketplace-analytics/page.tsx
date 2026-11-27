"use client";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { CheckCircle2, Clock, Info, Star, Store, XCircle } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import {
  MarketplaceAnalyticsSummary,
  VendorActivity,
  VendorLeadCount,
  VendorLifecycle,
  VendorMetric,
  VendorRating,
} from "@/app/types/marketing.types";
import StatCard from "../components/StatCard";

const MarketplaceAnalyticsPage = () => {
  const [summary, setSummary] = useState<MarketplaceAnalyticsSummary | null>(null);
  const [lifecycle, setLifecycle] = useState<VendorLifecycle | null>(null);
  const [activity, setActivity] = useState<VendorActivity | null>(null);
  const [ratings, setRatings] = useState<VendorRating[]>([]);
  const [leads, setLeads] = useState<VendorLeadCount[]>([]);
  const [topVendors, setTopVendors] = useState<VendorMetric[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      marketingApi.get("/marketplace-analytics/summary"),
      marketingApi.get("/marketplace-analytics/vendor-lifecycle"),
      marketingApi.get("/marketplace-analytics/vendor-activity"),
      marketingApi.get("/marketplace-analytics/vendor-ratings"),
      marketingApi.get("/marketplace-analytics/vendor-leads"),
      marketingApi.get("/marketplace-analytics/top-vendors"),
    ])
      .then(([summaryRes, lifecycleRes, activityRes, ratingsRes, leadsRes, topRes]) => {
        setSummary(summaryRes.data.data);
        setLifecycle(lifecycleRes.data.data);
        setActivity(activityRes.data.data);
        setRatings(ratingsRes.data.data);
        setLeads(leadsRes.data.data);
        setTopVendors(topRes.data.data);
      })
      .catch(() => toast.error("Failed to load marketplace analytics"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-800">Marketplace Analytics</h1>
        <p className="text-sm text-gray-500">Vendor lifecycle, activity, ratings, and leads — real data.</p>
      </div>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard icon={<Clock />} title="Pending Approvals" value={summary.pendingApprovals} color="text-amber-600" />
          <StatCard icon={<Store />} title="Total Vendors" value={summary.totalVendors} />
          <StatCard icon={<CheckCircle2 />} title="Active Vendors" value={summary.activeVendors} color="text-green-600" />
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-400">Loading...</p>
      ) : (
        <>
          {lifecycle && (
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
              <h2 className="font-semibold text-gray-800 mb-3">Vendor Registration & Approval Funnel</h2>
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="text-center border border-gray-100 rounded-lg p-3">
                  <Clock size={18} className="mx-auto text-amber-500 mb-1" />
                  <p className="text-lg font-bold text-gray-800">{lifecycle.pending}</p>
                  <p className="text-xs text-gray-500">Pending</p>
                </div>
                <div className="text-center border border-gray-100 rounded-lg p-3">
                  <CheckCircle2 size={18} className="mx-auto text-green-500 mb-1" />
                  <p className="text-lg font-bold text-gray-800">{lifecycle.approved}</p>
                  <p className="text-xs text-gray-500">Approved</p>
                </div>
                <div className="text-center border border-gray-100 rounded-lg p-3">
                  <XCircle size={18} className="mx-auto text-red-500 mb-1" />
                  <p className="text-lg font-bold text-gray-800">{lifecycle.rejected}</p>
                  <p className="text-xs text-gray-500">Rejected</p>
                </div>
              </div>
            </div>
          )}

          {activity && (
            <div className="flex items-start gap-2 text-sm text-gray-500 bg-gray-50 border border-gray-200 rounded-lg p-4">
              <Info size={14} className="shrink-0 mt-0.5 text-gray-400" />
              {activity.note}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
              <h2 className="font-semibold text-gray-800 mb-3">Top Vendors by Revenue</h2>
              {topVendors.length === 0 ? (
                <p className="text-sm text-gray-400">No vendor revenue yet.</p>
              ) : (
                <div className="space-y-2">
                  {topVendors.slice(0, 8).map((v) => (
                    <div key={v.sellerEmail} className="flex items-center justify-between text-sm border-b border-gray-50 pb-2">
                      <span className="text-gray-700">{v.sellerName}</span>
                      <span className="font-medium text-gray-800">₹{v.revenue.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
              <h2 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <Star size={15} className="text-amber-500" />
                Vendor Ratings
              </h2>
              {ratings.length === 0 ? (
                <p className="text-sm text-gray-400">No ratings yet.</p>
              ) : (
                <div className="space-y-2">
                  {ratings.slice(0, 8).map((r) => (
                    <div key={r.sellerEmail} className="flex items-center justify-between text-sm border-b border-gray-50 pb-2">
                      <span className="text-gray-700">{r.name ?? r.sellerEmail}</span>
                      <span className="text-gray-600">
                        {r.rating !== null ? `★ ${r.rating.toFixed(1)}` : "—"} ({r.totalReviews})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
            <h2 className="font-semibold text-gray-800 mb-3">Vendor Leads (from Inquiry-sourced CRM leads)</h2>
            {leads.length === 0 ? (
              <p className="text-sm text-gray-400">No inquiry-sourced leads mapped to a vendor yet.</p>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {leads.map((l) => (
                  <div key={l.sellerEmail} className="border border-gray-100 rounded-lg p-3 text-center">
                    <p className="text-sm font-medium text-gray-800 truncate">{l.sellerName ?? l.sellerEmail}</p>
                    <p className="text-lg font-bold text-[#F6550C]">{l.leadCount}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["marketing"]}>
      <MarketplaceAnalyticsPage />
    </WithAuth>
  );
}
