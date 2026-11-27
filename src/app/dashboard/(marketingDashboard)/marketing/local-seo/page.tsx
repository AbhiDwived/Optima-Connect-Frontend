"use client";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { CheckCircle2, MapPin, Pencil, Plus, Star, Trash2, X } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import { LocalListing, LocalSeoSummary, TNapStatus } from "@/app/types/marketing.types";
import StatCard from "../components/StatCard";
import { formatDate } from "@/lib/utils/date";

const emptyForm: Partial<LocalListing> = { platform: "", name: "", napStatus: "pending" };

const NAP_STYLES: Record<TNapStatus, string> = {
  consistent: "bg-green-50 text-green-700 border-green-200",
  inconsistent: "bg-red-50 text-red-700 border-red-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
};

const LocalSeoPage = () => {
  const [listings, setListings] = useState<LocalListing[]>([]);
  const [summary, setSummary] = useState<LocalSeoSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<LocalListing | null>(null);
  const [form, setForm] = useState<Partial<LocalListing>>(emptyForm);

  const fetchAll = async () => {
    try {
      const [listRes, summaryRes] = await Promise.all([
        marketingApi.get("/local-seo"),
        marketingApi.get("/local-seo/summary"),
      ]);
      setListings(listRes.data.data);
      setSummary(summaryRes.data.data);
    } catch {
      toast.error("Failed to load local SEO data");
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

  const openEdit = (l: LocalListing) => {
    setEditing(l);
    setForm(l);
    setShowForm(true);
  };

  const submitForm = async () => {
    if (!form.platform || !form.name) {
      toast.error("Platform and name are required");
      return;
    }
    try {
      if (editing) {
        await marketingApi.put(`/local-seo/${editing._id}`, form);
        toast.success("Listing updated");
      } else {
        await marketingApi.post("/local-seo", form);
        toast.success("Listing added");
      }
      setShowForm(false);
      fetchAll();
    } catch {
      toast.error("Failed to save listing");
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm("Move this listing to Trash?")) return;
    try {
      await marketingApi.delete(`/local-seo/${id}`);
      toast.success("Moved to Trash");
      fetchAll();
    } catch {
      toast.error("Failed to delete listing");
    }
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Local SEO</h1>
          <p className="text-sm text-gray-500">Google Business Profile, NAP consistency, and citation tracking.</p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600"
        >
          <Plus size={15} />
          Add Listing
        </button>
      </div>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            icon={<CheckCircle2 />}
            title="GBP Status"
            value={summary.gbpVerified ? "Verified" : "Not Verified"}
            color={summary.gbpVerified ? "text-green-600" : "text-amber-600"}
          />
          <StatCard icon={<MapPin />} title="NAP Issues" value={summary.napIssues} color="text-red-600" />
          <StatCard icon={<Star />} title="Total Reviews" value={summary.totalReviews} />
          <StatCard icon={<MapPin />} title="Citation Coverage" value={`${summary.citationCoverage}%`} color="text-blue-600" />
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                {["Platform", "Name", "Phone", "NAP Status", "Reviews", "Rating", "Last Checked", ""].map((h) => (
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
              ) : listings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-6 text-center text-gray-400">
                    No listings tracked yet — add GBP or a directory listing.
                  </td>
                </tr>
              ) : (
                listings.map((l) => (
                  <tr key={l._id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-3 py-3 font-medium text-gray-800">{l.platform}</td>
                    <td className="px-3 py-3 text-gray-600">{l.name}</td>
                    <td className="px-3 py-3 text-gray-600">{l.phone ?? "—"}</td>
                    <td className="px-3 py-3">
                      <span className={`text-xs font-semibold px-2 py-1 rounded-full border ${NAP_STYLES[l.napStatus]}`}>
                        {l.napStatus}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-gray-600">{l.reviewCount ?? "—"}</td>
                    <td className="px-3 py-3 text-gray-600">{l.avgRating ?? "—"}</td>
                    <td className="px-3 py-3 text-gray-600">
                      {l.lastCheckedAt ? formatDate(l.lastCheckedAt) : "—"}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex gap-2">
                        <button onClick={() => openEdit(l)} className="text-gray-400 hover:text-blue-600">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => remove(l._id)} className="text-gray-400 hover:text-red-600">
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
              <h2 className="font-semibold text-gray-800">{editing ? "Edit Listing" : "Add Listing"}</h2>
              <button onClick={() => setShowForm(false)}>
                <X size={18} className="text-gray-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                placeholder="Platform (e.g. Google Business Profile) *"
                value={form.platform ?? ""}
                onChange={(e) => setForm({ ...form, platform: e.target.value })}
                className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Listing name *"
                value={form.name ?? ""}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Address"
                value={form.address ?? ""}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Phone"
                value={form.phone ?? ""}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <select
                value={form.napStatus ?? "pending"}
                onChange={(e) => setForm({ ...form, napStatus: e.target.value as TNapStatus })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="pending">Pending</option>
                <option value="consistent">Consistent</option>
                <option value="inconsistent">Inconsistent</option>
              </select>
              <input
                type="number"
                placeholder="Review count"
                value={form.reviewCount ?? ""}
                onChange={(e) => setForm({ ...form, reviewCount: e.target.value ? Number(e.target.value) : undefined })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                step="0.1"
                placeholder="Avg rating"
                value={form.avgRating ?? ""}
                onChange={(e) => setForm({ ...form, avgRating: e.target.value ? Number(e.target.value) : undefined })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <label className="col-span-2 flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={form.isGbpVerified ?? false}
                  onChange={(e) => setForm({ ...form, isGbpVerified: e.target.checked })}
                  className="accent-[#F6550C]"
                />
                GBP verified
              </label>
              <textarea
                placeholder="NAP issue detail / notes"
                value={form.napIssueDetail ?? form.notes ?? ""}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm"
                rows={2}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600">
                Cancel
              </button>
              <button onClick={submitForm} className="px-4 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600">
                {editing ? "Save Changes" : "Add Listing"}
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
      <LocalSeoPage />
    </WithAuth>
  );
}
