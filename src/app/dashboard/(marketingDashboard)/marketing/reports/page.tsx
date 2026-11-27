"use client";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Download, FileText, Link2, Plus, Sparkles, Trash2, X } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import {
  MarketingReportSnapshot,
  MarketingReportTemplate,
  TReportModule,
} from "@/app/types/marketing.types";
import { formatDate } from "@/lib/utils/date";

const MODULES: TReportModule[] = ["tasks", "keywords", "traffic", "backlinks"];
const MODULE_LABELS: Record<TReportModule, string> = {
  tasks: "SEO Task Progress",
  keywords: "Keyword Rankings",
  traffic: "Traffic & Conversions",
  backlinks: "Backlinks",
};

const firstOfMonth = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);
};
const today = () => new Date().toISOString().slice(0, 10);

const ReportsPage = () => {
  const [templates, setTemplates] = useState<MarketingReportTemplate[]>([]);
  const [snapshots, setSnapshots] = useState<MarketingReportSnapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [periodStart, setPeriodStart] = useState(firstOfMonth());
  const [periodEnd, setPeriodEnd] = useState(today());
  const [selectedModules, setSelectedModules] = useState<TReportModule[]>(MODULES);
  const [showTemplateForm, setShowTemplateForm] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [templateModules, setTemplateModules] = useState<TReportModule[]>(MODULES);

  const fetchAll = async () => {
    try {
      const [templatesRes, snapshotsRes] = await Promise.all([
        marketingApi.get("/reports/templates"),
        marketingApi.get("/reports/snapshots"),
      ]);
      setTemplates(templatesRes.data.data);
      setSnapshots(snapshotsRes.data.data);
    } catch {
      toast.error("Failed to load reports");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const toggleModule = (m: TReportModule) => {
    setSelectedModules((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]));
  };

  const generate = async () => {
    if (!selectedModules.length) {
      toast.error("Select at least one module to include");
      return;
    }
    setGenerating(true);
    try {
      await marketingApi.post("/reports/generate", {
        periodStart,
        periodEnd,
        moduleSelection: selectedModules,
      });
      toast.success("Report generated");
      fetchAll();
    } catch {
      toast.error("Failed to generate report");
    } finally {
      setGenerating(false);
    }
  };

  const saveTemplate = async () => {
    if (!templateName || !templateModules.length) {
      toast.error("Name and at least one module are required");
      return;
    }
    try {
      await marketingApi.post("/reports/templates", { name: templateName, moduleSelection: templateModules });
      toast.success("Template saved");
      setShowTemplateForm(false);
      setTemplateName("");
      fetchAll();
    } catch {
      toast.error("Failed to save template");
    }
  };

  const deleteTemplate = async (id: string) => {
    try {
      await marketingApi.delete(`/reports/templates/${id}`);
      fetchAll();
    } catch {
      toast.error("Failed to delete template");
    }
  };

  const deleteSnapshot = async (id: string) => {
    if (!window.confirm("Delete this report from history?")) return;
    try {
      await marketingApi.delete(`/reports/snapshots/${id}`);
      fetchAll();
    } catch {
      toast.error("Failed to delete report");
    }
  };

  const exportSnapshot = async (id: string, format: "csv" | "json" | "pdf" | "html" | "xlsx" | "pptx") => {
    try {
      const res = await marketingApi.get(`/reports/snapshots/${id}/export`, {
        params: { format },
        responseType: "blob",
      });
      const url = URL.createObjectURL(res.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `report.${format}`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Export failed");
    }
  };

  const toggleShareLink = async (s: MarketingReportSnapshot) => {
    try {
      if (s.shareToken) {
        await marketingApi.delete(`/reports/snapshots/${s._id}/share`);
        toast.success("Share link revoked");
      } else {
        const res = await marketingApi.post(`/reports/snapshots/${s._id}/share`);
        const token = res.data.data.shareToken;
        const url = `${window.location.origin}/shared-reports/${token}`;
        await navigator.clipboard.writeText(url).catch(() => undefined);
        toast.success("Share link created and copied to clipboard");
      }
      fetchAll();
    } catch {
      toast.error("Failed to update share link");
    }
  };

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-800">Reporting & Export</h1>
        <p className="text-sm text-gray-500">
          Build a report from real task, keyword, traffic, and backlink data — no manual compilation.
        </p>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 space-y-4">
        <h2 className="font-semibold text-gray-800 flex items-center gap-2">
          <Sparkles size={16} className="text-[#F6550C]" />
          Generate Report
        </h2>
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="text-xs font-medium text-gray-500">Period start</label>
            <input
              type="date"
              value={periodStart}
              onChange={(e) => setPeriodStart(e.target.value)}
              className="block border border-gray-200 rounded-lg px-3 py-2 text-sm mt-1"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500">Period end</label>
            <input
              type="date"
              value={periodEnd}
              onChange={(e) => setPeriodEnd(e.target.value)}
              className="block border border-gray-200 rounded-lg px-3 py-2 text-sm mt-1"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {MODULES.map((m) => (
              <button
                key={m}
                onClick={() => toggleModule(m)}
                className={`px-3 py-2 rounded-lg text-xs font-medium border ${
                  selectedModules.includes(m)
                    ? "bg-[#F6550C]/10 border-[#F6550C] text-[#F6550C]"
                    : "border-gray-200 text-gray-500"
                }`}
              >
                {MODULE_LABELS[m]}
              </button>
            ))}
          </div>
          <button
            onClick={generate}
            disabled={generating}
            className="px-4 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600 disabled:opacity-50"
          >
            {generating ? "Generating..." : "Generate Report"}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-gray-800">Report Templates</h2>
          <button
            onClick={() => setShowTemplateForm(true)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            <Plus size={13} />
            New Template
          </button>
        </div>
        {templates.length === 0 ? (
          <p className="text-sm text-gray-400">No templates saved yet.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {templates.map((t) => (
              <div
                key={t._id}
                className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-1.5 text-sm"
              >
                <span className="font-medium text-gray-700">{t.name}</span>
                <span className="text-xs text-gray-400">({t.moduleSelection.length} modules)</span>
                <button onClick={() => deleteTemplate(t._id)} className="text-gray-400 hover:text-red-600">
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
        <h2 className="font-semibold text-gray-800 mb-3">Report History</h2>
        {loading ? (
          <p className="text-sm text-gray-400">Loading...</p>
        ) : snapshots.length === 0 ? (
          <p className="text-sm text-gray-400">No reports generated yet.</p>
        ) : (
          <div className="space-y-2">
            {snapshots.map((s) => (
              <div
                key={s._id}
                className="flex flex-wrap items-center justify-between gap-2 border border-gray-100 rounded-lg px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  <FileText size={16} className="text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-800">{s.name}</p>
                    <p className="text-xs text-gray-400">
                      {formatDate(s.periodStart)} – {formatDate(s.periodEnd)} ·{" "}
                      {s.moduleSelection.join(", ")}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {(["csv", "json", "pdf", "html", "xlsx", "pptx"] as const).map((format) => (
                    <button
                      key={format}
                      onClick={() => exportSnapshot(s._id, format)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-gray-200 text-xs font-medium text-gray-600 hover:bg-gray-50"
                    >
                      <Download size={12} />
                      {format.toUpperCase()}
                    </button>
                  ))}
                  <button
                    onClick={() => toggleShareLink(s)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-xs font-medium ${
                      s.shareToken
                        ? "border-[#F6550C] text-[#F6550C] bg-[#F6550C]/5"
                        : "border-gray-200 text-gray-600 hover:bg-gray-50"
                    }`}
                    title={s.shareToken ? "Revoke public share link" : "Create public share link"}
                  >
                    <Link2 size={12} />
                    {s.shareToken ? "Shared" : "Share"}
                  </button>
                  <button onClick={() => deleteSnapshot(s._id)} className="text-gray-400 hover:text-red-600">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showTemplateForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-800">New Report Template</h2>
              <button onClick={() => setShowTemplateForm(false)}>
                <X size={18} className="text-gray-400" />
              </button>
            </div>
            <input
              placeholder="Template name (e.g. Internal Deep-Dive)"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <div className="flex flex-wrap gap-2">
              {MODULES.map((m) => (
                <button
                  key={m}
                  onClick={() =>
                    setTemplateModules((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]))
                  }
                  className={`px-3 py-2 rounded-lg text-xs font-medium border ${
                    templateModules.includes(m)
                      ? "bg-[#F6550C]/10 border-[#F6550C] text-[#F6550C]"
                      : "border-gray-200 text-gray-500"
                  }`}
                >
                  {MODULE_LABELS[m]}
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowTemplateForm(false)}
                className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600"
              >
                Cancel
              </button>
              <button
                onClick={saveTemplate}
                className="px-4 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600"
              >
                Save Template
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
      <ReportsPage />
    </WithAuth>
  );
}
