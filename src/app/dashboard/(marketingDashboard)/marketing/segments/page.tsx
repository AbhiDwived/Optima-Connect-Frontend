"use client";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Plus, RefreshCw, Users, X } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import { CustomerSegmentTag, SegmentationSummary, TBusinessTypeSegment } from "@/app/types/marketing.types";
import StatCard from "../components/StatCard";
import { formatDate } from "@/lib/utils/date";

const BUSINESS_TYPES: TBusinessTypeSegment[] = [
  "retail",
  "dealer",
  "distributor",
  "wholesaler",
  "manufacturer",
  "exporter",
  "governmentBuyer",
];

const SEGMENT_LABELS: Record<string, string> = {
  retail: "Retail",
  dealer: "Dealer",
  distributor: "Distributor",
  wholesaler: "Wholesaler",
  manufacturer: "Manufacturer",
  exporter: "Exporter",
  governmentBuyer: "Government Buyer",
  repeatCustomer: "Repeat Customer",
  inactiveCustomer: "Inactive Customer",
  vipCustomer: "VIP Customer",
};

const SegmentsPage = () => {
  const [tags, setTags] = useState<CustomerSegmentTag[]>([]);
  const [summary, setSummary] = useState<SegmentationSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [recomputing, setRecomputing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [userId, setUserId] = useState("");
  const [segment, setSegment] = useState<TBusinessTypeSegment>("retail");

  const fetchAll = async () => {
    try {
      const [tagsRes, summaryRes] = await Promise.all([
        marketingApi.get("/segments/tags"),
        marketingApi.get("/segments/summary"),
      ]);
      setTags(tagsRes.data.data);
      setSummary(summaryRes.data.data);
    } catch {
      toast.error("Failed to load segments");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const recompute = async () => {
    setRecomputing(true);
    try {
      const res = await marketingApi.post("/segments/recompute");
      const { repeat, inactive, vip } = res.data.data;
      toast.success(`Recomputed: ${repeat} repeat, ${inactive} inactive, ${vip} VIP`);
      fetchAll();
    } catch {
      toast.error("Failed to recompute");
    } finally {
      setRecomputing(false);
    }
  };

  const submitTag = async () => {
    if (!userId) {
      toast.error("User ID is required");
      return;
    }
    try {
      await marketingApi.post("/segments/tags", { userId, segment });
      toast.success("Segment tag set");
      setShowForm(false);
      setUserId("");
      fetchAll();
    } catch {
      toast.error("Failed to set segment tag");
    }
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Customer Segmentation</h1>
          <p className="text-sm text-gray-500">
            Business-type tags (manual) plus computed behavioral segments (repeat/inactive/VIP) from real order data.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={recompute}
            disabled={recomputing}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={15} className={recomputing ? "animate-spin" : ""} />
            {recomputing ? "Recomputing..." : "Recompute Behavioral"}
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600"
          >
            <Plus size={15} />
            Tag Customer
          </button>
        </div>
      </div>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <StatCard icon={<Users />} title="Customers Tagged" value={summary.totalTagged} />
          <StatCard icon={<Users />} title="Segment Types Used" value={Object.keys(summary.bySegment).length} />
        </div>
      )}

      {summary && Object.keys(summary.bySegment).length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
          <h2 className="font-semibold text-gray-800 mb-3">By Segment</h2>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {Object.entries(summary.bySegment).map(([seg, count]) => (
              <div key={seg} className="border border-gray-100 rounded-lg p-3">
                <p className="text-xs text-gray-400">{SEGMENT_LABELS[seg] ?? seg}</p>
                <p className="text-lg font-semibold text-gray-800">{count}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
        <h2 className="font-semibold text-gray-800 mb-3">Tagged Customers</h2>
        {loading ? (
          <p className="text-sm text-gray-400">Loading...</p>
        ) : tags.length === 0 ? (
          <p className="text-sm text-gray-400">No customers tagged yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold uppercase text-gray-500 border-b border-gray-200">
                  <th className="py-2 pr-2">Customer</th>
                  <th className="py-2 pr-2">Segment</th>
                  <th className="py-2 pr-2">Source</th>
                  <th className="py-2 pr-2">Since</th>
                </tr>
              </thead>
              <tbody>
                {tags.slice(0, 50).map((t) => (
                  <tr key={t._id} className="border-b border-gray-50">
                    <td className="py-2 pr-2">
                      {typeof t.userId === "object" ? t.userId.email ?? t.userId.name ?? t.userId._id : t.userId}
                    </td>
                    <td className="py-2 pr-2">{SEGMENT_LABELS[t.segment] ?? t.segment}</td>
                    <td className="py-2 pr-2 text-gray-500">{t.isComputed ? "Computed" : "Manual"}</td>
                    <td className="py-2 pr-2 text-gray-500">{formatDate(t.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-800">Tag Customer (Business Type)</h2>
              <button onClick={() => setShowForm(false)}>
                <X size={18} className="text-gray-400" />
              </button>
            </div>
            <input
              placeholder="User ID (from Users list)"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <select
              value={segment}
              onChange={(e) => setSegment(e.target.value as TBusinessTypeSegment)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            >
              {BUSINESS_TYPES.map((t) => (
                <option key={t} value={t}>
                  {SEGMENT_LABELS[t]}
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600">
                Cancel
              </button>
              <button onClick={submitTag} className="px-4 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600">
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
      <SegmentsPage />
    </WithAuth>
  );
}
