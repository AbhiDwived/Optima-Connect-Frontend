"use client";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { CheckCircle2, RefreshCw, Sparkles } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import { AiAssistantSummary, AiRecommendation } from "@/app/types/marketing.types";
import StatCard from "../components/StatCard";
import { formatDateTime } from "@/lib/utils/date";

const AiAssistantPage = () => {
  const [recommendations, setRecommendations] = useState<AiRecommendation[]>([]);
  const [summary, setSummary] = useState<AiAssistantSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [filter, setFilter] = useState<"open" | "actioned" | "">("open");

  const fetchAll = async () => {
    try {
      const [recRes, summaryRes] = await Promise.all([
        marketingApi.get("/ai-assistant", filter ? { params: { status: filter } } : {}),
        marketingApi.get("/ai-assistant/summary"),
      ]);
      setRecommendations(recRes.data.data);
      setSummary(summaryRes.data.data);
    } catch {
      toast.error("Failed to load AI recommendations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const runScan = async () => {
    setScanning(true);
    try {
      await marketingApi.post("/ai-assistant/scan");
      toast.success("Scan complete");
      fetchAll();
    } catch {
      toast.error("Scan failed");
    } finally {
      setScanning(false);
    }
  };

  const markActioned = async (id: string) => {
    try {
      await marketingApi.patch(`/ai-assistant/${id}/status`, { status: "actioned" });
      fetchAll();
    } catch {
      toast.error("Failed to update");
    }
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-800">AI Marketing Assistant</h1>
          <p className="text-sm text-gray-500">
            Rule-based suggestions from real traffic/rank/product/content data — not a generative AI call.
          </p>
        </div>
        <button
          onClick={runScan}
          disabled={scanning}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600 disabled:opacity-50"
        >
          <RefreshCw size={15} className={scanning ? "animate-spin" : ""} />
          {scanning ? "Scanning..." : "Scan for Suggestions"}
        </button>
      </div>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <StatCard icon={<Sparkles />} title="Open Suggestions" value={summary.open} color="text-amber-600" />
          <StatCard icon={<CheckCircle2 />} title="Actioned" value={summary.actioned} color="text-green-600" />
        </div>
      )}

      <div className="flex gap-1">
        {(["open", "actioned", ""] as const).map((f) => (
          <button
            key={f || "all"}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize ${
              filter === f ? "bg-[#F6550C] text-white" : "bg-gray-100 text-gray-600"
            }`}
          >
            {f || "all"}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {loading ? (
          <p className="text-sm text-gray-400">Loading...</p>
        ) : recommendations.length === 0 ? (
          <p className="text-sm text-gray-400">
            No suggestions yet — click &quot;Scan for Suggestions&quot; to check current data.
          </p>
        ) : (
          recommendations.map((r) => (
            <div key={r._id} className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-gray-800">{r.title}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Triggered by <span className="font-medium">{r.triggerMetric}</span>: {r.triggerValue}
                  </p>
                </div>
                {r.status === "open" ? (
                  <button
                    onClick={() => markActioned(r._id)}
                    className="text-xs font-medium text-[#F6550C] hover:underline shrink-0"
                  >
                    Mark Actioned
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-green-700 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full shrink-0">
                    Actioned
                  </span>
                )}
              </div>
              <ul className="mt-2 space-y-1">
                {r.suggestedActions.map((action, i) => (
                  <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                    <span className="text-[#F6550C] mt-1">•</span>
                    {action}
                  </li>
                ))}
              </ul>
              <p className="text-xs text-gray-400 mt-2">{formatDateTime(r.createdAt)}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["marketing"]}>
      <AiAssistantPage />
    </WithAuth>
  );
}
