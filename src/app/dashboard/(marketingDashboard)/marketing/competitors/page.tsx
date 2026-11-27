"use client";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { AlertCircle, Globe2, Image as ImageIcon, Plus, TrendingUp, Trash2, X } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import { Competitor, CompetitorSummary, TPageSpotCheckType } from "@/app/types/marketing.types";
import StatCard from "../components/StatCard";
import { formatDate } from "@/lib/utils/date";

type TCompetitorForm = Partial<Competitor> & { categoriesText?: string; technologyStackText?: string };

const emptyForm: TCompetitorForm = { domain: "" };
const emptySpotCheck = { url: "", type: "new" as TPageSpotCheckType, note: "" };

const CompetitorsPage = () => {
  const [competitors, setCompetitors] = useState<Competitor[]>([]);
  const [summary, setSummary] = useState<CompetitorSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Competitor | null>(null);
  const [form, setForm] = useState<TCompetitorForm>(emptyForm);
  const [uploading, setUploading] = useState(false);
  const [spotCheckFor, setSpotCheckFor] = useState<Competitor | null>(null);
  const [spotCheckForm, setSpotCheckForm] = useState(emptySpotCheck);

  const fetchAll = async () => {
    try {
      const [listRes, summaryRes] = await Promise.all([
        marketingApi.get("/competitors"),
        marketingApi.get("/competitors/summary"),
      ]);
      setCompetitors(listRes.data.data);
      setSummary(summaryRes.data.data);
    } catch {
      toast.error("Failed to load competitors");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (c: Competitor) => {
    setEditing(c);
    setForm({ ...c, categoriesText: c.categories?.join(", "), technologyStackText: c.technologyStack?.join(", ") });
    setShowForm(true);
  };

  const submitSpotCheck = async () => {
    if (!spotCheckFor || !spotCheckForm.url) {
      toast.error("URL is required");
      return;
    }
    try {
      await marketingApi.post(`/competitors/${spotCheckFor._id}/spot-checks`, spotCheckForm);
      toast.success("Spot-check logged");
      setSpotCheckFor(null);
      setSpotCheckForm(emptySpotCheck);
      fetchAll();
    } catch {
      toast.error("Failed to log spot-check");
    }
  };

  const uploadScreenshot = async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await marketingApi.post("/competitors/upload-screenshot", formData);
      setForm((f) => ({ ...f, screenshotUrls: [...(f.screenshotUrls ?? []), res.data.data.url] }));
      toast.success("Screenshot uploaded");
    } catch {
      toast.error("Failed to upload screenshot");
    } finally {
      setUploading(false);
    }
  };

  const submitForm = async () => {
    if (!form.domain) {
      toast.error("Domain is required");
      return;
    }
    const payload: Partial<Competitor> = {
      ...form,
      categories: form.categoriesText
        ? form.categoriesText.split(",").map((c) => c.trim()).filter(Boolean)
        : undefined,
      technologyStack: form.technologyStackText
        ? form.technologyStackText.split(",").map((t) => t.trim()).filter(Boolean)
        : undefined,
      lastReviewedAt: new Date().toISOString(),
    };
    delete (payload as TCompetitorForm).categoriesText;
    delete (payload as TCompetitorForm).technologyStackText;
    try {
      if (editing) {
        await marketingApi.put(`/competitors/${editing._id}`, payload);
        toast.success("Competitor updated");
      } else {
        await marketingApi.post("/competitors", payload);
        toast.success("Competitor added");
      }
      setShowForm(false);
      fetchAll();
    } catch {
      toast.error("Failed to save competitor");
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm("Move this competitor to Trash?")) return;
    try {
      await marketingApi.delete(`/competitors/${id}`);
      toast.success("Moved to Trash");
      fetchAll();
    } catch {
      toast.error("Failed to delete competitor");
    }
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Competitor Analysis</h1>
          <p className="text-sm text-gray-500">Quarterly benchmark, keyword gaps, and qualitative notes.</p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600"
        >
          <Plus size={15} />
          Add Competitor
        </button>
      </div>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard icon={<Globe2 />} title="Tracked Competitors" value={summary.total} />
          <StatCard icon={<AlertCircle />} title="Stale (90d+)" value={summary.staleCount} color="text-amber-600" />
          <StatCard icon={<Globe2 />} title="Keyword Gaps Logged" value={summary.keywordGapCount} color="text-blue-600" />
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-400">Loading...</p>
      ) : competitors.length === 0 ? (
        <p className="text-sm text-gray-400">No competitors tracked yet.</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {competitors.map((c) => (
            <div key={c._id} className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-gray-800">{c.domain}</p>
                  <p className="text-xs text-gray-400">
                    {c.lastReviewedAt ? `Reviewed ${formatDate(c.lastReviewedAt)}` : "Never reviewed"}
                    {c.lastCheckedBy ? ` by ${c.lastCheckedBy}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {c.isStale && (
                    <span className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                      Stale
                    </span>
                  )}
                  <button onClick={() => remove(c._id)} className="text-gray-400 hover:text-red-600">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 mt-3 text-sm">
                <div>
                  <p className="text-xs text-gray-400">Domain Rating</p>
                  <p className="font-medium">{c.domainRating ?? "—"}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Est. Traffic</p>
                  <p className="font-medium">{c.estMonthlyTraffic ?? "—"}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Products</p>
                  <p className="font-medium">{c.productCount ?? "—"}</p>
                </div>
              </div>
              {c.categories && c.categories.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {c.categories.map((cat) => (
                    <span key={cat} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                      {cat}
                    </span>
                  ))}
                </div>
              )}
              {c.technologyStack && c.technologyStack.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1">
                  {c.technologyStack.map((tech) => (
                    <span key={tech} className="text-xs bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full">
                      {tech}
                    </span>
                  ))}
                </div>
              )}
              {c.trafficHistory && c.trafficHistory.length > 1 && (
                <div className="flex items-center gap-1 mt-2 text-xs text-gray-500">
                  <TrendingUp size={12} />
                  {c.trafficHistory.map((snap, i) => (
                    <span key={i}>
                      {snap.estMonthlyTraffic.toLocaleString()}
                      {i < c.trafficHistory!.length - 1 ? " →" : ""}
                    </span>
                  ))}
                </div>
              )}
              {(c.pricingNotes || c.schemaMarkupPresence) && (
                <div className="mt-2 text-xs text-gray-500 space-y-0.5">
                  {c.pricingNotes && <p>Pricing: {c.pricingNotes}</p>}
                  {c.schemaMarkupPresence && <p>Schema: {c.schemaMarkupPresence}</p>}
                </div>
              )}
              {(c.strengths || c.weaknesses) && (
                <div className="mt-2 text-xs text-gray-600 space-y-1">
                  {c.strengths && <p>+ {c.strengths}</p>}
                  {c.weaknesses && <p>- {c.weaknesses}</p>}
                </div>
              )}
              {c.pageSpotChecks && c.pageSpotChecks.length > 0 && (
                <div className="mt-2 text-xs text-gray-500">
                  {c.pageSpotChecks.length} page spot-check(s) logged — latest:{" "}
                  {c.pageSpotChecks[c.pageSpotChecks.length - 1].type} page at{" "}
                  {c.pageSpotChecks[c.pageSpotChecks.length - 1].url}
                </div>
              )}
              <div className="flex items-center gap-3 mt-3">
                <button onClick={() => openEdit(c)} className="text-xs font-medium text-[#F6550C] hover:underline">
                  Edit / Review
                </button>
                <button
                  onClick={() => setSpotCheckFor(c)}
                  className="text-xs font-medium text-gray-500 hover:underline"
                >
                  Log Page Spot-Check
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-5 space-y-3 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-800">{editing ? "Edit Competitor" : "Add Competitor"}</h2>
              <button onClick={() => setShowForm(false)}>
                <X size={18} className="text-gray-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                placeholder="Domain *"
                value={form.domain ?? ""}
                onChange={(e) => setForm({ ...form, domain: e.target.value })}
                className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Domain rating"
                value={form.domainRating ?? ""}
                onChange={(e) => setForm({ ...form, domainRating: e.target.value ? Number(e.target.value) : undefined })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Est. monthly traffic"
                value={form.estMonthlyTraffic ?? ""}
                onChange={(e) => setForm({ ...form, estMonthlyTraffic: e.target.value ? Number(e.target.value) : undefined })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Product count"
                value={form.productCount ?? ""}
                onChange={(e) => setForm({ ...form, productCount: e.target.value ? Number(e.target.value) : undefined })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Blog count"
                value={form.blogCount ?? ""}
                onChange={(e) => setForm({ ...form, blogCount: e.target.value ? Number(e.target.value) : undefined })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Categories (comma separated)"
                value={form.categoriesText ?? ""}
                onChange={(e) => setForm({ ...form, categoriesText: e.target.value })}
                className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Technology stack (comma separated, e.g. via Wappalyzer)"
                value={form.technologyStackText ?? ""}
                onChange={(e) => setForm({ ...form, technologyStackText: e.target.value })}
                className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Pricing spot-check notes"
                value={form.pricingNotes ?? ""}
                onChange={(e) => setForm({ ...form, pricingNotes: e.target.value })}
                className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Schema markup presence (view-source spot-check)"
                value={form.schemaMarkupPresence ?? ""}
                onChange={(e) => setForm({ ...form, schemaMarkupPresence: e.target.value })}
                className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <textarea
                placeholder="Strengths"
                value={form.strengths ?? ""}
                onChange={(e) => setForm({ ...form, strengths: e.target.value })}
                className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm"
                rows={2}
              />
              <textarea
                placeholder="Weaknesses"
                value={form.weaknesses ?? ""}
                onChange={(e) => setForm({ ...form, weaknesses: e.target.value })}
                className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm"
                rows={2}
              />
              <input
                placeholder="Last checked by"
                value={form.lastCheckedBy ?? ""}
                onChange={(e) => setForm({ ...form, lastCheckedBy: e.target.value })}
                className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <label className="col-span-2 inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer justify-center">
                <ImageIcon size={15} />
                {uploading ? "Uploading..." : `Add Screenshot (${form.screenshotUrls?.length ?? 0} attached)`}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && uploadScreenshot(e.target.files[0])}
                />
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600">
                Cancel
              </button>
              <button onClick={submitForm} className="px-4 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600">
                {editing ? "Save Review" : "Add Competitor"}
              </button>
            </div>
          </div>
        </div>
      )}

      {spotCheckFor && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-800">Log Page Spot-Check — {spotCheckFor.domain}</h2>
              <button onClick={() => setSpotCheckFor(null)}>
                <X size={18} className="text-gray-400" />
              </button>
            </div>
            <input
              placeholder="Page URL *"
              value={spotCheckForm.url}
              onChange={(e) => setSpotCheckForm({ ...spotCheckForm, url: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <select
              value={spotCheckForm.type}
              onChange={(e) => setSpotCheckForm({ ...spotCheckForm, type: e.target.value as TPageSpotCheckType })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            >
              <option value="new">New page</option>
              <option value="reindexed">Recently re-indexed</option>
              <option value="removed">Removed page</option>
            </select>
            <textarea
              placeholder="Note"
              value={spotCheckForm.note}
              onChange={(e) => setSpotCheckForm({ ...spotCheckForm, note: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              rows={2}
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setSpotCheckFor(null)} className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600">
                Cancel
              </button>
              <button onClick={submitSpotCheck} className="px-4 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600">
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
      <CompetitorsPage />
    </WithAuth>
  );
}
