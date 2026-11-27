"use client";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Info, Workflow } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import { JourneyEntryOverview, JourneyFunnel } from "@/app/types/marketing.types";

const STAGE_LABELS: Record<string, string> = {
  categoryClick: "Category Click",
  productClick: "Product Page",
  addToCart: "Add to Cart",
  checkout: "Checkout",
  purchase: "Purchase",
};

const CustomerJourneyPage = () => {
  const [funnel, setFunnel] = useState<JourneyFunnel | null>(null);
  const [entryOverview, setEntryOverview] = useState<JourneyEntryOverview | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAll = async () => {
    try {
      const [funnelRes, entryRes] = await Promise.all([
        marketingApi.get("/customer-journey/funnel"),
        marketingApi.get("/customer-journey/entry-overview"),
      ]);
      setFunnel(funnelRes.data.data);
      setEntryOverview(entryRes.data.data);
    } catch {
      toast.error("Failed to load customer journey data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-800">Customer Journey Analytics</h1>
        <p className="text-sm text-gray-500">Built from the real Event Tracking log (M26), not manual entry.</p>
      </div>

      {loading ? (
        <p className="text-sm text-gray-400">Loading...</p>
      ) : (
        <>
          <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
            <h2 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
              <Workflow size={16} className="text-[#F6550C]" />
              Funnel (Category → Purchase)
            </h2>
            {!funnel?.hasData ? (
              <p className="text-sm text-gray-400 py-6 text-center">
                No funnel events logged yet — this fills in once the tracked event types below start recording real
                visits.
              </p>
            ) : (
              <div className="space-y-2">
                {funnel.steps.map((step) => (
                  <div key={step.stage} className="flex items-center justify-between border-b border-gray-100 pb-2">
                    <span className="text-sm text-gray-700">{STAGE_LABELS[step.stage] ?? step.stage}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-gray-800">{step.value}</span>
                      {step.dropOffPercent > 0 && (
                        <span className="text-xs font-medium text-red-600">-{step.dropOffPercent}%</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {funnel?.untrackedNote && (
              <div className="mt-3 flex items-start gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
                <Info size={14} className="shrink-0 mt-0.5" />
                {funnel.untrackedNote}
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
            <h2 className="font-semibold text-gray-800 mb-3">Entry Channel & Device Breakdown</h2>
            <div className="flex items-start gap-2 text-sm text-gray-500 bg-gray-50 border border-gray-200 rounded-lg p-4">
              <Info size={14} className="shrink-0 mt-0.5 text-gray-400" />
              {entryOverview?.note}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["marketing"]}>
      <CustomerJourneyPage />
    </WithAuth>
  );
}
