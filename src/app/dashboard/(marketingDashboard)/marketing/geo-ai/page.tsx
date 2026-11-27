"use client";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Bot, CheckCircle2, Image as ImageIcon, Plus, Sparkles, Trash2, X, XCircle } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import { AiVisibilityCheck, GeoAiSummary, TAiEngine } from "@/app/types/marketing.types";
import StatCard from "../components/StatCard";
import { formatDate } from "@/lib/utils/date";

const ENGINES: TAiEngine[] = ["chatgpt", "gemini", "perplexity", "aiOverview"];
const ENGINE_LABELS: Record<TAiEngine, string> = {
  chatgpt: "ChatGPT",
  gemini: "Gemini",
  perplexity: "Perplexity",
  aiOverview: "Google AI Overview",
};

const emptyForm = {
  queryText: "",
  engine: "chatgpt" as TAiEngine,
  brandMentioned: false,
  citedUrl: "",
  verificationNotes: "",
  screenshotUrl: "",
};

const GeoAiPage = () => {
  const [checks, setChecks] = useState<AiVisibilityCheck[]>([]);
  const [summary, setSummary] = useState<GeoAiSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [uploading, setUploading] = useState(false);

  const fetchAll = async () => {
    try {
      const [checksRes, summaryRes] = await Promise.all([
        marketingApi.get("/geo-ai/checks"),
        marketingApi.get("/geo-ai/summary"),
      ]);
      setChecks(checksRes.data.data);
      setSummary(summaryRes.data.data);
    } catch {
      toast.error("Failed to load GEO/AI data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const uploadScreenshot = async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await marketingApi.post("/geo-ai/upload-screenshot", formData);
      setForm((f) => ({ ...f, screenshotUrl: res.data.data.url }));
      toast.success("Screenshot uploaded");
    } catch {
      toast.error("Failed to upload screenshot");
    } finally {
      setUploading(false);
    }
  };

  const submitForm = async () => {
    if (!form.queryText) {
      toast.error("Query text is required");
      return;
    }
    try {
      await marketingApi.post("/geo-ai/checks", form);
      toast.success("Check logged");
      setShowForm(false);
      setForm(emptyForm);
      fetchAll();
    } catch {
      toast.error("Failed to log check");
    }
  };

  const remove = async (id: string) => {
    try {
      await marketingApi.delete(`/geo-ai/checks/${id}`);
      fetchAll();
    } catch {
      toast.error("Failed to delete");
    }
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-800">GEO / AI Visibility Tracking</h1>
          <p className="text-sm text-gray-500">Brand visibility across ChatGPT, Gemini, Perplexity, and AI Overviews.</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600"
        >
          <Plus size={15} />
          Log Check
        </button>
      </div>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard icon={<Bot />} title="AI Visibility Score" value={`${summary.visibilityScore}%`} color="text-purple-600" />
          <StatCard icon={<Sparkles />} title="Citations (30d)" value={summary.citationCount} />
          <StatCard icon={<Bot />} title="Checks (30d)" value={summary.checksLast30d} />
          <StatCard icon={<Bot />} title="AI Referral Sessions" value={summary.aiReferralSessions30d} color="text-blue-600" />
        </div>
      )}

      {summary && Object.keys(summary.byEngine).length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
          <h2 className="font-semibold text-gray-800 mb-3">By Engine (30d)</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {ENGINES.map((engine) => {
              const stats = summary.byEngine[engine];
              return (
                <div key={engine} className="border border-gray-100 rounded-lg p-3">
                  <p className="text-xs text-gray-400">{ENGINE_LABELS[engine]}</p>
                  <p className="text-sm font-semibold text-gray-800">
                    {stats ? `${stats.mentioned}/${stats.total} mentioned` : "No checks yet"}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
        <h2 className="font-semibold text-gray-800 mb-3">Query × Engine Matrix</h2>
        {loading ? (
          <p className="text-sm text-gray-400">Loading...</p>
        ) : checks.length === 0 ? (
          <p className="text-sm text-gray-400">No AI visibility checks logged yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  {["Engine", "Query", "Mentioned", "Cited URL", "Checked", "By", ""].map((h) => (
                    <th key={h} className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {checks.map((c) => (
                  <tr key={c._id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-3 py-3">{ENGINE_LABELS[c.engine]}</td>
                    <td className="px-3 py-3 max-w-[220px] truncate">{c.queryText}</td>
                    <td className="px-3 py-3">
                      {c.brandMentioned ? (
                        <CheckCircle2 size={16} className="text-green-600" />
                      ) : (
                        <XCircle size={16} className="text-gray-300" />
                      )}
                    </td>
                    <td className="px-3 py-3 max-w-[160px] truncate text-gray-600">{c.citedUrl ?? "—"}</td>
                    <td className="px-3 py-3 text-gray-600">{formatDate(c.checkedAt)}</td>
                    <td className="px-3 py-3 text-gray-600">{c.checkedByName}</td>
                    <td className="px-3 py-3">
                      <button onClick={() => remove(c._id)} className="text-gray-400 hover:text-red-600">
                        <Trash2 size={15} />
                      </button>
                    </td>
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
              <h2 className="font-semibold text-gray-800">Log AI Visibility Check</h2>
              <button onClick={() => setShowForm(false)}>
                <X size={18} className="text-gray-400" />
              </button>
            </div>
            <select
              value={form.engine}
              onChange={(e) => setForm({ ...form, engine: e.target.value as TAiEngine })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            >
              {ENGINES.map((e) => (
                <option key={e} value={e}>
                  {ENGINE_LABELS[e]}
                </option>
              ))}
            </select>
            <input
              placeholder="Query text *"
              value={form.queryText}
              onChange={(e) => setForm({ ...form, queryText: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={form.brandMentioned}
                onChange={(e) => setForm({ ...form, brandMentioned: e.target.checked })}
                className="accent-[#F6550C]"
              />
              Brand mentioned
            </label>
            <input
              placeholder="Cited URL (if any)"
              value={form.citedUrl}
              onChange={(e) => setForm({ ...form, citedUrl: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer w-full justify-center">
              <ImageIcon size={15} />
              {uploading ? "Uploading..." : form.screenshotUrl ? "Screenshot attached" : "Attach Screenshot"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && uploadScreenshot(e.target.files[0])}
              />
            </label>
            <textarea
              placeholder="Verification notes"
              value={form.verificationNotes}
              onChange={(e) => setForm({ ...form, verificationNotes: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              rows={2}
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600">
                Cancel
              </button>
              <button onClick={submitForm} className="px-4 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600">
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
      <GeoAiPage />
    </WithAuth>
  );
}
