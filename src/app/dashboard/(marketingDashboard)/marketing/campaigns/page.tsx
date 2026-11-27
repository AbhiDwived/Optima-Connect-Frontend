"use client";

import { useEffect, useMemo, useState } from "react";
import { getUrlParam, updateUrlParams } from "@/lib/utils/urlParams";
import { toast } from "react-hot-toast";
import { DollarSign, Megaphone, Pencil, Plus, Trash2, TrendingUp, X } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import { Campaign, CampaignSummary, TCampaignChannel } from "@/app/types/marketing.types";
import StatCard from "../components/StatCard";
import { formatDate } from "@/lib/utils/date";

const CHANNELS: TCampaignChannel[] = ["google", "meta", "linkedin", "whatsapp", "email", "sms", "marketplacePromotion"];
const CHANNEL_LABELS: Record<TCampaignChannel, string> = {
  google: "Google",
  meta: "Meta",
  linkedin: "LinkedIn",
  whatsapp: "WhatsApp",
  email: "Email",
  sms: "SMS",
  marketplacePromotion: "Marketplace Promotion",
};

const emptyForm: Partial<Campaign> = { channel: "google", spend: 0, sales: 0 };

const CampaignsPage = () => {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [summary, setSummary] = useState<CampaignSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [channelFilter, setChannelFilter] = useState(() => getUrlParam("channel", ""));
  const [showForm, setShowForm] = useState(false);

  // Sync channel filter with URL query parameters so refresh keeps filter
  useEffect(() => {
    updateUrlParams({ channel: channelFilter }, { channel: "" });
  }, [channelFilter]);
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [form, setForm] = useState<Partial<Campaign>>(emptyForm);

  const fetchAll = async () => {
    try {
      const [campaignsRes, summaryRes] = await Promise.all([
        marketingApi.get("/campaigns", { params: channelFilter ? { channel: channelFilter } : {} }),
        marketingApi.get("/campaigns/summary"),
      ]);
      setCampaigns(campaignsRes.data.data);
      setSummary(summaryRes.data.data);
    } catch {
      toast.error("Failed to load campaigns");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (c: Campaign) => {
    setEditing(c);
    setForm(c);
    setShowForm(true);
  };

  const submitForm = async () => {
    if (!form.name || !form.dateStart || !form.dateEnd) {
      toast.error("Name, start date, and end date are required");
      return;
    }
    try {
      if (editing) {
        await marketingApi.put(`/campaigns/${editing._id}`, form);
        toast.success("Campaign updated");
      } else {
        await marketingApi.post("/campaigns", form);
        toast.success("Campaign added");
      }
      setShowForm(false);
      fetchAll();
    } catch {
      toast.error("Failed to save campaign");
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm("Move this campaign to Trash?")) return;
    try {
      await marketingApi.delete(`/campaigns/${id}`);
      toast.success("Moved to Trash");
      fetchAll();
    } catch {
      toast.error("Failed to delete campaign");
    }
  };

  const sortedCampaigns = useMemo(
    () => [...campaigns].sort((a, b) => new Date(b.dateStart).getTime() - new Date(a.dateStart).getTime()),
    [campaigns]
  );

  return (
    <div className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Marketing Campaign Manager</h1>
          <p className="text-sm text-gray-500">
            Manual-entry mode — paste numbers from each ad platform's own dashboard. ROI/ROAS/CPC/CPM are always
            computed, never entered directly.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600"
        >
          <Plus size={15} />
          Add Campaign
        </button>
      </div>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard icon={<DollarSign />} title="Total Spend" value={`₹${summary.totalSpend.toLocaleString()}`} />
          <StatCard icon={<TrendingUp />} title="Total Sales" value={`₹${summary.totalSales.toLocaleString()}`} color="text-green-600" />
          <StatCard icon={<TrendingUp />} title="Avg. ROAS" value={summary.avgRoas ?? "—"} color="text-blue-600" />
          <StatCard icon={<Megaphone />} title="Active Campaigns" value={summary.activeCampaigns} />
        </div>
      )}

      {summary && summary.byChannel.some((c) => c.count > 0) && (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
          <h2 className="font-semibold text-gray-800 mb-3">Spend & Sales by Channel</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
            {summary.byChannel.map((c) => (
              <div key={c.channel} className="border border-gray-100 rounded-lg p-2 text-center">
                <p className="text-xs text-gray-500">{CHANNEL_LABELS[c.channel]}</p>
                <p className="text-sm font-semibold text-gray-800">₹{c.spend.toLocaleString()}</p>
                <p className="text-xs text-green-600">₹{c.sales.toLocaleString()} sales</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 space-y-3">
        <select
          value={channelFilter}
          onChange={(e) => setChannelFilter(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
        >
          <option value="">All Channels</option>
          {CHANNELS.map((c) => (
            <option key={c} value={c}>
              {CHANNEL_LABELS[c]}
            </option>
          ))}
        </select>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                {["Campaign", "Channel", "Period", "Spend", "Sales", "ROI", "ROAS", "CPC", ""].map((h) => (
                  <th key={h} className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-3 py-6 text-center text-gray-400">
                    Loading...
                  </td>
                </tr>
              ) : sortedCampaigns.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-3 py-6 text-center text-gray-400">
                    No campaigns yet — add one from your ad platform's dashboard numbers.
                  </td>
                </tr>
              ) : (
                sortedCampaigns.map((c) => (
                  <tr key={c._id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-3 py-3 font-medium text-gray-800">{c.name}</td>
                    <td className="px-3 py-3 text-gray-600">{CHANNEL_LABELS[c.channel]}</td>
                    <td className="px-3 py-3 text-gray-600 text-xs">
                      {formatDate(c.dateStart)} – {formatDate(c.dateEnd)}
                    </td>
                    <td className="px-3 py-3 text-gray-600">₹{c.spend.toLocaleString()}</td>
                    <td className="px-3 py-3 text-gray-600">₹{c.sales.toLocaleString()}</td>
                    <td className={`px-3 py-3 font-medium ${(c.roi ?? 0) >= 0 ? "text-green-600" : "text-red-600"}`}>
                      {c.roi !== undefined ? `${c.roi}x` : "—"}
                    </td>
                    <td className="px-3 py-3 text-gray-600">{c.roas !== undefined ? `${c.roas}x` : "—"}</td>
                    <td className="px-3 py-3 text-gray-600">{c.cpc !== undefined ? `₹${c.cpc}` : "—"}</td>
                    <td className="px-3 py-3">
                      <div className="flex gap-2">
                        <button onClick={() => openEdit(c)} className="text-gray-400 hover:text-blue-600">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => remove(c._id)} className="text-gray-400 hover:text-red-600">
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
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-800">{editing ? "Edit Campaign" : "Add Campaign"}</h2>
              <button onClick={() => setShowForm(false)}>
                <X size={18} className="text-gray-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={form.channel ?? "google"}
                onChange={(e) => setForm({ ...form, channel: e.target.value as TCampaignChannel })}
                className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm"
              >
                {CHANNELS.map((c) => (
                  <option key={c} value={c}>
                    {CHANNEL_LABELS[c]}
                  </option>
                ))}
              </select>
              <input
                placeholder="Campaign name *"
                value={form.name ?? ""}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="date"
                value={form.dateStart ? String(form.dateStart).slice(0, 10) : ""}
                onChange={(e) => setForm({ ...form, dateStart: e.target.value })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="date"
                value={form.dateEnd ? String(form.dateEnd).slice(0, 10) : ""}
                onChange={(e) => setForm({ ...form, dateEnd: e.target.value })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Budget"
                value={form.budget ?? ""}
                onChange={(e) => setForm({ ...form, budget: e.target.value ? Number(e.target.value) : undefined })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Spend *"
                value={form.spend ?? ""}
                onChange={(e) => setForm({ ...form, spend: Number(e.target.value) })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Clicks"
                value={form.clicks ?? ""}
                onChange={(e) => setForm({ ...form, clicks: e.target.value ? Number(e.target.value) : undefined })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Impressions"
                value={form.impressions ?? ""}
                onChange={(e) => setForm({ ...form, impressions: e.target.value ? Number(e.target.value) : undefined })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Leads"
                value={form.leads ?? ""}
                onChange={(e) => setForm({ ...form, leads: e.target.value ? Number(e.target.value) : undefined })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Sales (revenue) *"
                value={form.sales ?? ""}
                onChange={(e) => setForm({ ...form, sales: Number(e.target.value) })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Linked landing page"
                value={form.linkedLandingPage ?? ""}
                onChange={(e) => setForm({ ...form, linkedLandingPage: e.target.value })}
                className="col-span-2 border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
              <textarea
                placeholder="Notes"
                value={form.notes ?? ""}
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
                {editing ? "Save Changes" : "Add Campaign"}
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
      <CampaignsPage />
    </WithAuth>
  );
}
