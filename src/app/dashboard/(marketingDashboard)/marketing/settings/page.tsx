"use client";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { AlertCircle, Database, Download, ExternalLink, PlugZap, Wrench } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import { BackupRecord, FreeToolReference, IntegrationConnection } from "@/app/types/marketing.types";
import { formatDateTime } from "@/lib/utils/date";

type TTab = "connections" | "freeTools" | "manualData" | "backup";

const formatBytes = (bytes?: number) => {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const SettingsPage = () => {
  const [tab, setTab] = useState<TTab>("connections");
  const [connections, setConnections] = useState<IntegrationConnection[]>([]);
  const [freeTools, setFreeTools] = useState<FreeToolReference[]>([]);
  const [backups, setBackups] = useState<BackupRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [backingUp, setBackingUp] = useState(false);

  const fetchBackups = async () => {
    try {
      const res = await marketingApi.get("/backup/history");
      setBackups(res.data.data);
    } catch {
      toast.error("Failed to load backup history");
    }
  };

  useEffect(() => {
    Promise.all([marketingApi.get("/settings/connections"), marketingApi.get("/settings/free-tools")])
      .then(([connRes, toolsRes]) => {
        setConnections(connRes.data.data);
        setFreeTools(toolsRes.data.data);
      })
      .catch(() => toast.error("Failed to load settings"))
      .finally(() => setLoading(false));
    fetchBackups();
  }, []);

  const runBackup = async () => {
    setBackingUp(true);
    try {
      const res = await marketingApi.post("/backup");
      if (res.data.data.status === "completed") {
        toast.success("Backup created successfully");
      } else {
        toast.error(res.data.data.errorMessage || "Backup failed");
      }
      fetchBackups();
    } catch {
      toast.error("Failed to create backup");
    } finally {
      setBackingUp(false);
    }
  };

  const groupedTools = freeTools.reduce<Record<string, FreeToolReference[]>>((acc, tool) => {
    acc[tool.category] = acc[tool.category] || [];
    acc[tool.category].push(tool);
    return acc;
  }, {});

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-800">Integrations & Settings</h1>
        <p className="text-sm text-gray-500">
          Free-API connection status and the free web tools used for manual data entry.
        </p>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
        <AlertCircle className="text-blue-500 shrink-0 mt-0.5" size={18} />
        <p className="text-sm text-blue-700">
          No OAuth app credentials are configured yet, so every provider below shows &quot;Not Connected&quot; —
          that&apos;s accurate, not a bug. All manual-entry modules (Keywords, Traffic, Backlinks, etc.) work fully
          without any of these being connected.
        </p>
      </div>

      <div className="flex gap-1 border-b border-gray-200">
        {(["connections", "freeTools", "manualData", "backup"] as TTab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${
              tab === t ? "border-[#F6550C] text-[#F6550C]" : "border-transparent text-gray-500"
            }`}
          >
            {t === "connections"
              ? "Connections"
              : t === "freeTools"
              ? "Free Tools Reference"
              : t === "manualData"
              ? "Manual Data Mode"
              : "Backup & Recovery"}
          </button>
        ))}
      </div>

      {tab === "connections" && (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
          {loading ? (
            <p className="text-sm text-gray-400">Loading...</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {connections.map((c) => (
                <div key={c._id} className="border border-gray-100 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <PlugZap size={16} className="text-gray-400" />
                      <p className="text-sm font-semibold text-gray-800">{c.label}</p>
                    </div>
                    <span className="text-xs font-semibold px-2 py-1 rounded-full bg-gray-100 text-gray-600 border border-gray-200">
                      Not Connected
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    {c.authType} · {c.cadence} sync
                  </p>
                  {c.notes && <p className="text-xs text-gray-400 mt-1">{c.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "freeTools" && (
        <div className="space-y-4">
          {Object.entries(groupedTools).map(([category, tools]) => (
            <div key={category} className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
              <h2 className="font-semibold text-gray-800 mb-3">{category}</h2>
              <div className="space-y-2">
                {tools.map((tool) => (
                  <a
                    key={tool.name}
                    href={tool.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between border border-gray-100 rounded-lg px-3 py-2 hover:bg-gray-50"
                  >
                    <div>
                      <p className="text-sm font-medium text-gray-800">{tool.name}</p>
                      <p className="text-xs text-gray-500">{tool.note}</p>
                    </div>
                    <ExternalLink size={14} className="text-gray-400 shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "manualData" && (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Wrench size={16} className="text-gray-400" />
            <h2 className="font-semibold text-gray-800">Manual Mode: On</h2>
          </div>
          <p className="text-sm text-gray-600">
            Every KPI/keyword/backlink/campaign record carries a <code className="bg-gray-100 px-1 rounded">source</code>{" "}
            field (<code className="bg-gray-100 px-1 rounded">manual</code> or a specific API). Right now every source is
            manual since no live integration is connected. Switching a metric to API-sourced later only requires
            connecting the provider above — it does not require a schema or workflow change.
          </p>
          <p className="text-sm text-gray-600">
            Backlink DR/DA (M6), competitor analysis (M10), and not-yet-ranking keyword data (M3) stay permanently
            manual regardless of what gets connected — no free unlimited API covers them.
          </p>
        </div>
      )}

      {tab === "backup" && (
        <div className="space-y-4">
          <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database size={16} className="text-gray-400" />
                <h2 className="font-semibold text-gray-800">Manual Backup</h2>
              </div>
              <button
                onClick={runBackup}
                disabled={backingUp}
                className="px-4 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600 disabled:opacity-50"
              >
                {backingUp ? "Backing up..." : "Create Backup Now"}
              </button>
            </div>
            <p className="text-sm text-gray-500">
              Bundles every marketing collection (keywords, tasks, backlinks, campaigns, leads, content, etc.) into a
              single JSON snapshot stored in S3. High-write-volume Event Tracking logs are capped to the most recent
              5,000 records per backup rather than dumped in full.
            </p>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
            <h2 className="font-semibold text-gray-800 mb-3">Backup History</h2>
            {backups.length === 0 ? (
              <p className="text-sm text-gray-400">No backups created yet.</p>
            ) : (
              <div className="space-y-2">
                {backups.map((b) => (
                  <div
                    key={b._id}
                    className="flex flex-wrap items-center justify-between gap-2 border border-gray-100 rounded-lg px-3 py-2"
                  >
                    <div>
                      <p className="text-sm font-medium text-gray-800">
                        {formatDateTime(b.createdAt)}{" "}
                        <span
                          className={`ml-2 text-xs font-semibold px-2 py-0.5 rounded-full border ${
                            b.status === "completed"
                              ? "bg-green-50 text-green-700 border-green-200"
                              : "bg-red-50 text-red-700 border-red-200"
                          }`}
                        >
                          {b.status}
                        </span>
                      </p>
                      <p className="text-xs text-gray-400">
                        {b.status === "completed"
                          ? `${formatBytes(b.sizeBytes)} · ${
                              b.collectionCounts ? Object.keys(b.collectionCounts).length : 0
                            } collections · by ${b.createdByName ?? "Marketing"}`
                          : b.errorMessage}
                      </p>
                    </div>
                    {b.fileUrl && (
                      <a
                        href={b.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-gray-200 text-xs font-medium text-gray-600 hover:bg-gray-50"
                      >
                        <Download size={12} />
                        Download
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["marketing"]}>
      <SettingsPage />
    </WithAuth>
  );
}
