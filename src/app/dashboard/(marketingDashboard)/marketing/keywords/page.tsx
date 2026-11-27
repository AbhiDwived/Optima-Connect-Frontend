"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import {
  AlertTriangle,
  Download,
  Pencil,
  Plus,
  Search as SearchIcon,
  Star,
  Trash2,
  TrendingDown,
  TrendingUp,
  Upload,
  X,
} from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import {
  Keyword,
  KeywordCannibalizationEntry,
  KeywordLostAndNew,
  KeywordSummary,
  TKeywordDevice,
  TKeywordIntent,
} from "@/app/types/marketing.types";
import StatCard from "../components/StatCard";

const emptyForm: Partial<Keyword> = {
  term: "",
  device: "both",
  source: "manual",
};

const rankBadge = (current?: number, previous?: number) => {
  if (current === undefined) return <span className="text-gray-400">—</span>;
  if (previous === undefined) return <span className="text-gray-700 font-medium">{current}</span>;
  const delta = previous - current;
  if (delta === 0) return <span className="text-gray-700 font-medium">{current} (—)</span>;
  return (
    <span className={`font-medium ${delta > 0 ? "text-green-600" : "text-red-600"}`}>
      {current} ({delta > 0 ? "▲" : "▼"}
      {Math.abs(delta)})
    </span>
  );
};

const KeywordsPage = () => {
  const [keywords, setKeywords] = useState<Keyword[]>([]);
  const [summary, setSummary] = useState<KeywordSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [intent, setIntent] = useState("");
  const [device, setDevice] = useState("");
  const [watchlistOnly, setWatchlistOnly] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Keyword | null>(null);
  const [form, setForm] = useState<Partial<Keyword>>(emptyForm);
  const [cannibalization, setCannibalization] = useState<KeywordCannibalizationEntry[]>([]);
  const [lostAndNew, setLostAndNew] = useState<KeywordLostAndNew | null>(null);
  const [showInsights, setShowInsights] = useState(false);

  const fetchAll = async () => {
    try {
      const [listRes, summaryRes, cannibalRes, lostNewRes] = await Promise.all([
        marketingApi.get("/keywords"),
        marketingApi.get("/keywords/summary"),
        marketingApi.get("/keywords/cannibalization"),
        marketingApi.get("/keywords/lost-new"),
      ]);
      setKeywords(listRes.data.data);
      setSummary(summaryRes.data.data);
      setCannibalization(cannibalRes.data.data);
      setLostAndNew(lostNewRes.data.data);
    } catch {
      toast.error("Failed to load keywords");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const filtered = useMemo(() => {
    return keywords.filter((k) => {
      if (intent && k.searchIntent !== intent) return false;
      if (device && k.device !== device) return false;
      if (watchlistOnly && !k.isWatchlisted) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!`${k.term} ${k.targetUrl ?? ""}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [keywords, intent, device, watchlistOnly, search]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (k: Keyword) => {
    setEditing(k);
    setForm(k);
    setShowForm(true);
  };

  const submitForm = async () => {
    if (!form.term) {
      toast.error("Keyword term is required");
      return;
    }
    try {
      if (editing) {
        await marketingApi.put(`/keywords/${editing._id}`, form);
        toast.success("Keyword updated");
      } else {
        await marketingApi.post("/keywords", form);
        toast.success("Keyword added");
      }
      setShowForm(false);
      fetchAll();
    } catch {
      toast.error("Failed to save keyword");
    }
  };

  const toggleWatchlist = async (id: string) => {
    try {
      await marketingApi.patch(`/keywords/${id}/watchlist`);
      fetchAll();
    } catch {
      toast.error("Failed to update watchlist");
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm("Move this keyword to Trash?")) return;
    try {
      await marketingApi.delete(`/keywords/${id}`);
      toast.success("Moved to Trash");
      fetchAll();
    } catch {
      toast.error("Failed to delete keyword");
    }
  };

  const exportCsv = async () => {
    const rows = filtered.map((k) => ({
      term: k.term,
      currentRank: k.currentRank ?? "",
      previousRank: k.previousRank ?? "",
      clicks: k.clicks ?? "",
      impressions: k.impressions ?? "",
      ctr: k.ctr ?? "",
      country: k.country ?? "",
      device: k.device,
      searchIntent: k.searchIntent ?? "",
      targetUrl: k.targetUrl ?? "",
      source: k.source,
    }));
    const { default: Papa } = await import("papaparse");
    const csv = Papa.unparse(rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "keywords-export.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const importCsv = async (file: File) => {
    const { default: Papa } = await import("papaparse");
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const rows = (results.data as Record<string, string>[])
          .filter((r) => r.term)
          .map((r) => ({
            term: r.term,
            currentRank: r.currentRank ? Number(r.currentRank) : undefined,
            searchVolume: r.searchVolume ? Number(r.searchVolume) : undefined,
            country: r.country || undefined,
            device: (r.device as TKeywordDevice) || "both",
            searchIntent: (r.searchIntent as TKeywordIntent) || undefined,
            targetUrl: r.targetUrl || undefined,
            source: "manual" as const,
          }));
        if (!rows.length) {
          toast.error("No valid rows found in CSV");
          return;
        }
        try {
          const res = await marketingApi.post("/keywords/import", { rows });
          toast.success(`Imported: ${res.data.data.created} created, ${res.data.data.updated} updated`);
          fetchAll();
        } catch {
          toast.error("Import failed");
        }
      },
    });
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Keyword Rank Tracking</h1>
          <p className="text-sm text-gray-500">Master keyword list, rank movement, and target mapping.</p>
        </div>
        <div className="flex gap-2">
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer">
            <Upload size={15} />
            Import CSV
            <input
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && importCsv(e.target.files[0])}
            />
          </label>
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <Download size={15} />
            Export CSV
          </button>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600"
          >
            <Plus size={15} />
            Add Keyword
          </button>
        </div>
      </div>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard icon={<SearchIcon />} title="Tracked Keywords" value={summary.total} />
          <StatCard icon={<SearchIcon />} title="Page 1 Keywords" value={summary.page1} color="text-green-600" />
          <StatCard
            icon={<SearchIcon />}
            title="Avg. Position"
            value={summary.avgPosition ?? "—"}
            color="text-blue-600"
          />
          <StatCard icon={<Star />} title="Watchlist" value={summary.watchlistCount} color="text-amber-500" />
        </div>
      )}

      <button
        onClick={() => setShowInsights((v) => !v)}
        className="text-xs font-medium text-[#F6550C] hover:underline"
      >
        {showInsights ? "Hide" : "Show"} Cannibalization &amp; Lost/New Insights
        {cannibalization.length > 0 && ` (${cannibalization.length} conflict${cannibalization.length === 1 ? "" : "s"})`}
      </button>

      {showInsights && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
            <h2 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
              <AlertTriangle size={15} className="text-amber-500" />
              Keyword Cannibalization
            </h2>
            {cannibalization.length === 0 ? (
              <p className="text-sm text-gray-400">No conflicts — no term targets two different URLs.</p>
            ) : (
              <div className="space-y-2">
                {cannibalization.map((c) => (
                  <div key={c.term} className="text-sm border border-amber-100 bg-amber-50 rounded-lg p-2">
                    <p className="font-medium text-gray-800">&quot;{c.term}&quot;</p>
                    <ul className="text-xs text-gray-600 mt-1 space-y-0.5">
                      {c.targets.map((t) => (
                        <li key={t.id}>
                          {t.targetUrl} {t.currentRank ? `(rank #${t.currentRank})` : ""}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
            <h2 className="font-semibold text-gray-800 mb-2">Lost / New Keywords</h2>
            <div className="space-y-2 text-sm">
              <div>
                <p className="text-xs font-semibold text-red-600 flex items-center gap-1 mb-1">
                  <TrendingDown size={13} /> Lost ({lostAndNew?.lost.length ?? 0})
                </p>
                {lostAndNew?.lost.length ? (
                  lostAndNew.lost.map((k) => (
                    <p key={k._id} className="text-xs text-gray-600">
                      {k.term} (was #{k.previousRank})
                    </p>
                  ))
                ) : (
                  <p className="text-xs text-gray-400">None</p>
                )}
              </div>
              <div>
                <p className="text-xs font-semibold text-green-600 flex items-center gap-1 mb-1">
                  <TrendingUp size={13} /> New ({lostAndNew?.new.length ?? 0})
                </p>
                {lostAndNew?.new.length ? (
                  lostAndNew.new.map((k) => (
                    <p key={k._id} className="text-xs text-gray-600">
                      {k.term} (now #{k.currentRank})
                    </p>
                  ))
                ) : (
                  <p className="text-xs text-gray-400">None</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2 flex-1 min-w-[220px]">
            <SearchIcon size={15} className="text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search keyword or target URL..."
              className="w-full text-sm outline-none"
            />
          </div>
          <select
            value={intent}
            onChange={(e) => setIntent(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700"
          >
            <option value="">All Intents</option>
            <option value="informational">Informational</option>
            <option value="transactional">Transactional</option>
            <option value="navigational">Navigational</option>
            <option value="commercial">Commercial</option>
          </select>
          <select
            value={device}
            onChange={(e) => setDevice(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700"
          >
            <option value="">All Devices</option>
            <option value="desktop">Desktop</option>
            <option value="mobile">Mobile</option>
            <option value="both">Both</option>
          </select>
          <button
            onClick={() => setWatchlistOnly((v) => !v)}
            className={`inline-flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium border ${
              watchlistOnly
                ? "bg-amber-50 border-amber-300 text-amber-700"
                : "bg-white border-gray-200 text-gray-600"
            }`}
          >
            <Star size={14} />
            Watchlist
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                {["", "Keyword", "Rank", "Clicks", "Impr.", "CTR", "Country", "Device", "Intent", "Target URL", ""].map(
                  (h, i) => (
                    <th key={`${h}-${i}`} className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={11} className="px-3 py-6 text-center text-gray-400">
                    Loading...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-3 py-6 text-center text-gray-400">
                    No keywords yet — import your list or add one manually.
                  </td>
                </tr>
              ) : (
                filtered.map((k) => (
                  <tr key={k._id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-3 py-3">
                      <button onClick={() => toggleWatchlist(k._id)}>
                        <Star
                          size={16}
                          className={k.isWatchlisted ? "fill-amber-400 text-amber-400" : "text-gray-300"}
                        />
                      </button>
                    </td>
                    <td className="px-3 py-3 font-medium text-gray-800">{k.term}</td>
                    <td className="px-3 py-3">{rankBadge(k.currentRank, k.previousRank)}</td>
                    <td className="px-3 py-3 text-gray-600">{k.clicks ?? "—"}</td>
                    <td className="px-3 py-3 text-gray-600">{k.impressions ?? "—"}</td>
                    <td className="px-3 py-3 text-gray-600">{k.ctr !== undefined ? `${k.ctr}%` : "—"}</td>
                    <td className="px-3 py-3 text-gray-600">{k.country ?? "—"}</td>
                    <td className="px-3 py-3 text-gray-600 capitalize">{k.device}</td>
                    <td className="px-3 py-3 text-gray-600 capitalize">{k.searchIntent ?? "—"}</td>
                    <td className="px-3 py-3 text-gray-600 max-w-[200px] truncate">{k.targetUrl ?? "—"}</td>
                    <td className="px-3 py-3">
                      <div className="flex gap-2">
                        <button onClick={() => openEdit(k)} className="text-gray-400 hover:text-blue-600">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => remove(k._id)} className="text-gray-400 hover:text-red-600">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-800">{editing ? "Edit Keyword" : "Add Keyword"}</h2>
              <button onClick={() => setShowForm(false)}>
                <X size={18} className="text-gray-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                placeholder="Keyword term *"
                value={form.term ?? ""}
                onChange={(e) => setForm({ ...form, term: e.target.value })}
                className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Current rank"
                value={form.currentRank ?? ""}
                onChange={(e) => setForm({ ...form, currentRank: e.target.value ? Number(e.target.value) : undefined })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Search volume"
                value={form.searchVolume ?? ""}
                onChange={(e) => setForm({ ...form, searchVolume: e.target.value ? Number(e.target.value) : undefined })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Country"
                value={form.country ?? ""}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <select
                value={form.device ?? "both"}
                onChange={(e) => setForm({ ...form, device: e.target.value as TKeywordDevice })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="both">Both</option>
                <option value="desktop">Desktop</option>
                <option value="mobile">Mobile</option>
              </select>
              <select
                value={form.searchIntent ?? ""}
                onChange={(e) => setForm({ ...form, searchIntent: (e.target.value || undefined) as TKeywordIntent })}
                className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="">Search intent...</option>
                <option value="informational">Informational</option>
                <option value="transactional">Transactional</option>
                <option value="navigational">Navigational</option>
                <option value="commercial">Commercial</option>
              </select>
              <input
                placeholder="Target URL"
                value={form.targetUrl ?? ""}
                onChange={(e) => setForm({ ...form, targetUrl: e.target.value })}
                className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <div className="col-span-2 border border-gray-100 rounded-lg p-2 space-y-2">
                <p className="text-xs font-semibold text-gray-500">SERP Features</p>
                <div className="flex flex-wrap gap-3 text-xs text-gray-600">
                  <label className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={form.featuredSnippet ?? false}
                      onChange={(e) => setForm({ ...form, featuredSnippet: e.target.checked })}
                    />
                    Featured Snippet
                  </label>
                  <label className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={form.peopleAlsoAsk ?? false}
                      onChange={(e) => setForm({ ...form, peopleAlsoAsk: e.target.checked })}
                    />
                    People Also Ask
                  </label>
                  <label className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={form.aiOverviewPresence ?? false}
                      onChange={(e) => setForm({ ...form, aiOverviewPresence: e.target.checked })}
                    />
                    AI Overview
                  </label>
                  <label className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={form.localPackPresence ?? false}
                      onChange={(e) => setForm({ ...form, localPackPresence: e.target.checked })}
                    />
                    Local Pack
                  </label>
                </div>
                {form.featuredSnippet && (
                  <input
                    placeholder="Featured snippet owner (domain)"
                    value={form.featuredSnippetOwner ?? ""}
                    onChange={(e) => setForm({ ...form, featuredSnippetOwner: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-2 py-1 text-xs"
                  />
                )}
              </div>
              <input
                placeholder="Competitor domain ranking above us"
                value={form.competitorDomain ?? ""}
                onChange={(e) => setForm({ ...form, competitorDomain: e.target.value })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Competitor rank"
                value={form.competitorRank ?? ""}
                onChange={(e) => setForm({ ...form, competitorRank: e.target.value ? Number(e.target.value) : undefined })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <label className="col-span-2 flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={form.isSeasonal ?? false}
                  onChange={(e) => setForm({ ...form, isSeasonal: e.target.checked })}
                  className="accent-[#F6550C]"
                />
                Seasonal keyword
              </label>
              {form.isSeasonal && (
                <input
                  placeholder="Seasonal note (e.g. peaks June-August)"
                  value={form.seasonalNote ?? ""}
                  onChange={(e) => setForm({ ...form, seasonalNote: e.target.value })}
                  className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm"
                />
              )}
              <textarea
                placeholder="Notes"
                value={form.notes ?? ""}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm"
                rows={2}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600"
              >
                Cancel
              </button>
              <button
                onClick={submitForm}
                className="px-4 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600"
              >
                {editing ? "Save Changes" : "Add Keyword"}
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
      <KeywordsPage />
    </WithAuth>
  );
}
