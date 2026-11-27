"use client";

import { useEffect, useMemo, useState } from "react";
import { getUrlParam, updateUrlParams } from "@/lib/utils/urlParams";
import { toast } from "react-hot-toast";
import { Activity, RotateCcw, Trash2 } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import { MarketingActivityLogEntry, MarketingTrashRecord } from "@/app/types/marketing.types";
import { formatDateTime } from "@/lib/utils/date";

type TTab = "activity" | "trash";

const MODULE_LABELS: Record<string, string> = {
  "seo-tasks": "SEO Tasks",
  keywords: "Keywords",
  traffic: "Traffic",
  backlinks: "Backlinks",
  reports: "Reports",
};

const daysUntil = (dateStr: string) => {
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
};

const ActivityPage = () => {
  const [tab, setTab] = useState<TTab>(() => {
    const val = getUrlParam("tab", "activity");
    return val === "trash" ? "trash" : "activity";
  });
  const [activity, setActivity] = useState<MarketingActivityLogEntry[]>([]);
  const [trash, setTrash] = useState<MarketingTrashRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [moduleFilter, setModuleFilter] = useState(() => getUrlParam("module", ""));

  // Sync state changes with URL query parameters so refresh keeps all filters
  useEffect(() => {
    updateUrlParams(
      {
        tab,
        module: moduleFilter,
      },
      {
        tab: "activity",
        module: "",
      }
    );
  }, [tab, moduleFilter]);

  const fetchAll = async () => {
    try {
      const [activityRes, trashRes] = await Promise.all([
        marketingApi.get("/activity"),
        marketingApi.get("/activity/trash"),
      ]);
      setActivity(activityRes.data.data);
      setTrash(trashRes.data.data);
    } catch {
      toast.error("Failed to load activity log");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const filteredActivity = useMemo(() => {
    return moduleFilter ? activity.filter((a) => a.module === moduleFilter) : activity;
  }, [activity, moduleFilter]);

  const restore = async (id: string) => {
    try {
      await marketingApi.post(`/activity/trash/${id}/restore`);
      toast.success("Restored");
      fetchAll();
    } catch {
      toast.error("Failed to restore — the retention window may have expired");
    }
  };

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-800">Activity Log & Trash</h1>
        <p className="text-sm text-gray-500">
          Dashboard-wide change history and recoverable deletes (30-day retention).
        </p>
      </div>

      <div className="flex gap-1 border-b border-gray-200">
        {(["activity", "trash"] as TTab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${
              tab === t ? "border-[#F6550C] text-[#F6550C]" : "border-transparent text-gray-500"
            }`}
          >
            {t === "activity" ? `Activity (${activity.length})` : `Trash (${trash.length})`}
          </button>
        ))}
      </div>

      {tab === "activity" && (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 space-y-4">
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700"
          >
            <option value="">All Modules</option>
            {Object.entries(MODULE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>

          {loading ? (
            <p className="text-sm text-gray-400">Loading...</p>
          ) : filteredActivity.length === 0 ? (
            <p className="text-sm text-gray-400">No activity logged yet.</p>
          ) : (
            <div className="space-y-2 max-h-[600px] overflow-y-auto">
              {filteredActivity.map((entry) => (
                <div key={entry._id} className="flex items-start gap-3 border-b border-gray-50 pb-2">
                  <Activity size={15} className="text-gray-300 mt-1 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-700">
                      <span className="font-medium">{entry.actorName || "Marketing"}</span>{" "}
                      <span className="text-gray-500">
                        [{MODULE_LABELS[entry.module] ?? entry.module}]
                      </span>{" "}
                      {entry.summary}
                    </p>
                    <p className="text-xs text-gray-400">{formatDateTime(entry.createdAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "trash" && (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
          {loading ? (
            <p className="text-sm text-gray-400">Loading...</p>
          ) : trash.length === 0 ? (
            <p className="text-sm text-gray-400">Trash is empty.</p>
          ) : (
            <div className="space-y-2">
              {trash.map((t) => (
                <div
                  key={t._id}
                  className="flex flex-wrap items-center justify-between gap-2 border border-gray-100 rounded-lg px-3 py-2"
                >
                  <div className="flex items-center gap-3">
                    <Trash2 size={15} className="text-gray-300" />
                    <div>
                      <p className="text-sm font-medium text-gray-800">
                        {t.entityLabel} <span className="text-xs text-gray-400 font-normal capitalize">({t.entityType})</span>
                      </p>
                      <p className="text-xs text-gray-400">
                        Deleted {formatDateTime(t.deletedAt)} by {t.deletedByName || "Marketing"} · purges in{" "}
                        {daysUntil(t.purgeAt)}d
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => restore(t._id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50"
                  >
                    <RotateCcw size={13} />
                    Restore
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["marketing"]}>
      <ActivityPage />
    </WithAuth>
  );
}
