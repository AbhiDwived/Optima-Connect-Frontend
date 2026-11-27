"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import { Download, Link2, Pencil, Plus, ShieldAlert, Trash2, TrendingDown, X } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import { Backlink, BacklinkSummary, TBacklinkStatus, TBacklinkType } from "@/app/types/marketing.types";
import StatCard from "../components/StatCard";
import { formatDate } from "@/lib/utils/date";

const emptyForm: Partial<Backlink> = {
  referringDomain: "",
  targetUrl: "",
  status: "live",
  linkType: "dofollow",
};

const STATUS_STYLES: Record<TBacklinkStatus, string> = {
  live: "bg-green-50 text-green-700 border-green-200",
  lost: "bg-gray-100 text-gray-600 border-gray-200",
  toxic: "bg-red-50 text-red-700 border-red-200",
  disavowed: "bg-purple-50 text-purple-700 border-purple-200",
};

const BacklinksPage = () => {
  const [backlinks, setBacklinks] = useState<Backlink[]>([]);
  const [summary, setSummary] = useState<BacklinkSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Backlink | null>(null);
  const [form, setForm] = useState<Partial<Backlink>>(emptyForm);

  const fetchAll = async () => {
    try {
      const [listRes, summaryRes] = await Promise.all([
        marketingApi.get("/backlinks"),
        marketingApi.get("/backlinks/summary"),
      ]);
      setBacklinks(listRes.data.data);
      setSummary(summaryRes.data.data);
    } catch {
      toast.error("Failed to load backlinks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const filtered = useMemo(() => {
    return backlinks.filter((b) => {
      if (statusFilter && b.status !== statusFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!`${b.referringDomain} ${b.targetUrl}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [backlinks, statusFilter, search]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (b: Backlink) => {
    setEditing(b);
    setForm(b);
    setShowForm(true);
  };

  const submitForm = async () => {
    if (!form.referringDomain || !form.targetUrl) {
      toast.error("Referring domain and target URL are required");
      return;
    }
    try {
      if (editing) {
        await marketingApi.put(`/backlinks/${editing._id}`, form);
        toast.success("Backlink updated");
      } else {
        await marketingApi.post("/backlinks", form);
        toast.success("Backlink added");
      }
      setShowForm(false);
      fetchAll();
    } catch {
      toast.error("Failed to save backlink");
    }
  };

  const setStatus = async (b: Backlink, status: TBacklinkStatus) => {
    try {
      await marketingApi.put(`/backlinks/${b._id}`, { status });
      fetchAll();
    } catch {
      toast.error("Failed to update status");
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm("Move this backlink to Trash?")) return;
    try {
      await marketingApi.delete(`/backlinks/${id}`);
      toast.success("Moved to Trash");
      fetchAll();
    } catch {
      toast.error("Failed to delete backlink");
    }
  };

  const exportDisavow = async () => {
    try {
      const res = await marketingApi.get("/backlinks/disavow-export", { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = "disavow-links.txt";
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Failed to export disavow file");
    }
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Backlink / Off-Page Monitoring</h1>
          <p className="text-sm text-gray-500">
            Referring domains, DR/DA snapshots, toxic review, and disavow export.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={exportDisavow}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <Download size={15} />
            Disavow Export
          </button>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600"
          >
            <Plus size={15} />
            Add Backlink
          </button>
        </div>
      </div>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard icon={<Link2 />} title="Referring Domains" value={summary.referringDomains} />
          <StatCard
            icon={<TrendingDown />}
            title="Latest Domain Rating"
            value={summary.latestDomainRating ?? "—"}
            color="text-blue-600"
            subtext={summary.latestCheckedAt ? `as of ${formatDate(summary.latestCheckedAt)}` : undefined}
          />
          <StatCard icon={<ShieldAlert />} title="Toxic Flags" value={summary.toxicCount} color="text-red-600" />
          <StatCard icon={<TrendingDown />} title="Lost Links" value={summary.lostCount} color="text-gray-600" />
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search domain or target URL..."
            className="flex-1 min-w-[220px] border border-gray-200 rounded-lg px-3 py-2 text-sm"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700"
          >
            <option value="">All Statuses</option>
            <option value="live">Live</option>
            <option value="lost">Lost</option>
            <option value="toxic">Toxic</option>
            <option value="disavowed">Disavowed</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                {["Domain", "Target URL", "Anchor", "Type", "DR", "Checked Via", "Status", ""].map((h) => (
                  <th key={h} className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-3 py-6 text-center text-gray-400">
                    Loading...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-6 text-center text-gray-400">
                    No backlinks yet — add one from GSC Links, Bing Webmaster, or a free checker snapshot.
                  </td>
                </tr>
              ) : (
                filtered.map((b) => (
                  <tr key={b._id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-3 py-3 font-medium text-gray-800">{b.referringDomain}</td>
                    <td className="px-3 py-3 text-gray-600 max-w-[180px] truncate">{b.targetUrl}</td>
                    <td className="px-3 py-3 text-gray-600">{b.anchorText ?? "—"}</td>
                    <td className="px-3 py-3 text-gray-600 capitalize">{b.linkType}</td>
                    <td className="px-3 py-3 text-gray-600">{b.domainRating ?? "—"}</td>
                    <td className="px-3 py-3 text-gray-600">{b.checkedVia ?? "—"}</td>
                    <td className="px-3 py-3">
                      <select
                        value={b.status}
                        onChange={(e) => setStatus(b, e.target.value as TBacklinkStatus)}
                        className={`text-xs font-semibold px-2 py-1 rounded-full border ${STATUS_STYLES[b.status]}`}
                      >
                        <option value="live">Live</option>
                        <option value="lost">Lost</option>
                        <option value="toxic">Toxic</option>
                        <option value="disavowed">Disavowed</option>
                      </select>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex gap-2">
                        <button onClick={() => openEdit(b)} className="text-gray-400 hover:text-blue-600">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => remove(b._id)} className="text-gray-400 hover:text-red-600">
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
              <h2 className="font-semibold text-gray-800">{editing ? "Edit Backlink" : "Add Backlink"}</h2>
              <button onClick={() => setShowForm(false)}>
                <X size={18} className="text-gray-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                placeholder="Referring domain *"
                value={form.referringDomain ?? ""}
                onChange={(e) => setForm({ ...form, referringDomain: e.target.value })}
                className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Target URL *"
                value={form.targetUrl ?? ""}
                onChange={(e) => setForm({ ...form, targetUrl: e.target.value })}
                className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Anchor text"
                value={form.anchorText ?? ""}
                onChange={(e) => setForm({ ...form, anchorText: e.target.value })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <select
                value={form.linkType ?? "dofollow"}
                onChange={(e) => setForm({ ...form, linkType: e.target.value as TBacklinkType })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="dofollow">Dofollow</option>
                <option value="nofollow">Nofollow</option>
              </select>
              <input
                type="number"
                placeholder="Domain rating"
                value={form.domainRating ?? ""}
                onChange={(e) => setForm({ ...form, domainRating: e.target.value ? Number(e.target.value) : undefined })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Checked via (e.g. Ahrefs free checker)"
                value={form.checkedVia ?? ""}
                onChange={(e) => setForm({ ...form, checkedVia: e.target.value })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="date"
                placeholder="Checked at"
                value={form.checkedAt ? String(form.checkedAt).slice(0, 10) : ""}
                onChange={(e) => setForm({ ...form, checkedAt: e.target.value as unknown as string })}
                className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <select
                value={form.status ?? "live"}
                onChange={(e) => setForm({ ...form, status: e.target.value as TBacklinkStatus })}
                className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="live">Live</option>
                <option value="lost">Lost</option>
                <option value="toxic">Toxic</option>
                <option value="disavowed">Disavowed</option>
              </select>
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
                {editing ? "Save Changes" : "Add Backlink"}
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
      <BacklinksPage />
    </WithAuth>
  );
}
