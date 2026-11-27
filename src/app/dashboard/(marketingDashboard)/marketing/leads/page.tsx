"use client";

import { useEffect, useMemo, useState } from "react";
import { getUrlParam, updateUrlParams } from "@/lib/utils/urlParams";
import { toast } from "react-hot-toast";
import { Mail, MessageSquare, Phone, Plus, Trash2, Users, X } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import {
  Lead,
  LeadActivity,
  LeadDetail,
  LeadSummary,
  TLeadActivityType,
  TPipelineStage,
} from "@/app/types/marketing.types";
import StatCard from "../components/StatCard";
import { formatDateTime } from "@/lib/utils/date";

const STAGES: TPipelineStage[] = ["New", "Contacted", "Qualified", "Quoted", "Won", "Lost"];

const STAGE_COLORS: Record<TPipelineStage, string> = {
  New: "border-blue-300 bg-blue-50",
  Contacted: "border-amber-300 bg-amber-50",
  Qualified: "border-purple-300 bg-purple-50",
  Quoted: "border-cyan-300 bg-cyan-50",
  Won: "border-green-300 bg-green-50",
  Lost: "border-gray-300 bg-gray-100",
};

const emptyForm: Partial<Lead> = { name: "", pipelineStage: "New" };
const activityTypeLabels: Record<string, string> = {
  callNote: "Call",
  emailNote: "Email",
  whatsappNote: "WhatsApp",
  reminderSet: "Reminder",
};

const LeadsPage = () => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [summary, setSummary] = useState<LeadSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(() => getUrlParam("search", ""));
  const [showForm, setShowForm] = useState(false);

  // Sync search state with URL query parameters so refresh keeps filter
  useEffect(() => {
    updateUrlParams({ search }, { search: "" });
  }, [search]);
  const [form, setForm] = useState<Partial<Lead>>(emptyForm);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detail, setDetail] = useState<LeadDetail | null>(null);
  const [activityForm, setActivityForm] = useState<{ type: TLeadActivityType; body: string }>({
    type: "callNote",
    body: "",
  });

  const fetchAll = async () => {
    try {
      const [leadsRes, summaryRes] = await Promise.all([
        marketingApi.get("/leads"),
        marketingApi.get("/leads/summary"),
      ]);
      setLeads(leadsRes.data.data);
      setSummary(summaryRes.data.data);
    } catch {
      toast.error("Failed to load leads");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchDetail = async (id: string) => {
    try {
      const res = await marketingApi.get(`/leads/${id}`);
      setDetail(res.data.data);
    } catch {
      toast.error("Failed to load lead detail");
    }
  };

  useEffect(() => {
    if (detailId) fetchDetail(detailId);
    else setDetail(null);
  }, [detailId]);

  const filteredLeads = useMemo(() => {
    if (!search) return leads;
    const q = search.toLowerCase();
    return leads.filter((l) => `${l.name} ${l.email ?? ""} ${l.companyName ?? ""}`.toLowerCase().includes(q));
  }, [leads, search]);

  const byStage = useMemo(() => {
    const map: Record<TPipelineStage, Lead[]> = { New: [], Contacted: [], Qualified: [], Quoted: [], Won: [], Lost: [] };
    filteredLeads.forEach((l) => map[l.pipelineStage].push(l));
    return map;
  }, [filteredLeads]);

  const submitForm = async () => {
    if (!form.name) {
      toast.error("Name is required");
      return;
    }
    try {
      await marketingApi.post("/leads", form);
      toast.success("Lead added");
      setShowForm(false);
      setForm(emptyForm);
      fetchAll();
    } catch {
      toast.error("Failed to add lead");
    }
  };

  const moveStage = async (lead: Lead, stage: TPipelineStage) => {
    try {
      await marketingApi.put(`/leads/${lead._id}`, { pipelineStage: stage });
      fetchAll();
      if (detailId === lead._id) fetchDetail(lead._id);
    } catch {
      toast.error("Failed to update stage");
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm("Move this lead to Trash?")) return;
    try {
      await marketingApi.delete(`/leads/${id}`);
      toast.success("Moved to Trash");
      setDetailId(null);
      fetchAll();
    } catch {
      toast.error("Failed to delete lead");
    }
  };

  const submitActivity = async () => {
    if (!detailId || !activityForm.body) return;
    try {
      await marketingApi.post(`/leads/${detailId}/activities`, activityForm);
      setActivityForm({ type: "callNote", body: "" });
      fetchDetail(detailId);
    } catch {
      toast.error("Failed to log activity");
    }
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Lead Management CRM</h1>
          <p className="text-sm text-gray-500">
            Contact form, inquiry, and RFQ submissions become tracked leads automatically.
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600"
        >
          <Plus size={15} />
          Add Lead
        </button>
      </div>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard icon={<Users />} title="Total Leads" value={summary.total} />
          <StatCard icon={<Users />} title="New This Week" value={summary.newThisWeek} color="text-blue-600" />
          <StatCard icon={<Users />} title="Won" value={summary.byStage.Won ?? 0} color="text-green-600" />
          <StatCard icon={<Users />} title="Lost" value={summary.byStage.Lost ?? 0} color="text-gray-500" />
        </div>
      )}

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search leads by name, email, or company..."
        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
      />

      {loading ? (
        <p className="text-sm text-gray-400">Loading...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {STAGES.map((stage) => (
            <div key={stage} className={`rounded-lg border ${STAGE_COLORS[stage]} p-2 min-h-[200px]`}>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-600 px-1 mb-2">
                {stage} ({byStage[stage].length})
              </p>
              <div className="space-y-2">
                {byStage[stage].map((lead) => (
                  <div
                    key={lead._id}
                    onClick={() => setDetailId(lead._id)}
                    className="bg-white rounded-lg border border-gray-200 shadow-sm p-2 cursor-pointer hover:shadow-md"
                  >
                    <p className="text-sm font-medium text-gray-800 truncate">{lead.name}</p>
                    <p className="text-xs text-gray-400 truncate">{lead.email ?? lead.phone ?? "—"}</p>
                    <p className="text-[10px] text-gray-400 mt-1 capitalize">{lead.sourceType}</p>
                    <select
                      value={lead.pipelineStage}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => moveStage(lead, e.target.value as TPipelineStage)}
                      className="mt-2 w-full text-xs border border-gray-200 rounded-md px-1 py-1"
                    >
                      {STAGES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
                {byStage[stage].length === 0 && <p className="text-xs text-gray-400 px-1">No leads</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-800">Add Lead</h2>
              <button onClick={() => setShowForm(false)}>
                <X size={18} className="text-gray-400" />
              </button>
            </div>
            <input
              placeholder="Name *"
              value={form.name ?? ""}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <input
              placeholder="Email"
              value={form.email ?? ""}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <input
              placeholder="Phone"
              value={form.phone ?? ""}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <input
              placeholder="Company name"
              value={form.companyName ?? ""}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <textarea
              placeholder="Notes"
              value={form.message ?? ""}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              rows={2}
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600">
                Cancel
              </button>
              <button onClick={submitForm} className="px-4 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600">
                Add Lead
              </button>
            </div>
          </div>
        </div>
      )}

      {detailId && detail && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-end">
          <div className="bg-white h-full w-full max-w-md shadow-xl p-5 space-y-4 overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-800 text-lg">{detail.lead.name}</h2>
              <button onClick={() => setDetailId(null)}>
                <X size={18} className="text-gray-400" />
              </button>
            </div>
            <div className="space-y-1 text-sm text-gray-600">
              {detail.lead.email && (
                <p className="flex items-center gap-2">
                  <Mail size={14} /> {detail.lead.email}
                </p>
              )}
              {detail.lead.phone && (
                <p className="flex items-center gap-2">
                  <Phone size={14} /> {detail.lead.phone}
                </p>
              )}
              {detail.lead.companyName && <p>{detail.lead.companyName}</p>}
              {detail.lead.productName && <p className="text-xs text-gray-400">Interested in: {detail.lead.productName}</p>}
              {detail.lead.message && <p className="text-xs text-gray-500 italic">"{detail.lead.message}"</p>}
              <p className="text-xs text-gray-400 capitalize">
                Source: {detail.lead.sourceType} · Stage: {detail.lead.pipelineStage}
              </p>
            </div>

            <button
              onClick={() => remove(detail.lead._id)}
              className="inline-flex items-center gap-2 text-xs text-red-600 hover:text-red-700"
            >
              <Trash2 size={13} />
              Move to Trash
            </button>

            <div className="border-t border-gray-100 pt-4 space-y-2">
              <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                <MessageSquare size={14} />
                Log Activity
              </h3>
              <select
                value={activityForm.type}
                onChange={(e) => setActivityForm({ ...activityForm, type: e.target.value as TLeadActivityType })}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="callNote">Call Note</option>
                <option value="emailNote">Email Note</option>
                <option value="whatsappNote">WhatsApp Note</option>
                <option value="reminderSet">Reminder</option>
              </select>
              <textarea
                value={activityForm.body}
                onChange={(e) => setActivityForm({ ...activityForm, body: e.target.value })}
                placeholder="What happened..."
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                rows={2}
              />
              <button
                onClick={submitActivity}
                className="w-full px-3 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600"
              >
                Add
              </button>
            </div>

            <div className="border-t border-gray-100 pt-4 space-y-2">
              <h3 className="text-sm font-semibold text-gray-700">Timeline</h3>
              {detail.activities.length === 0 ? (
                <p className="text-sm text-gray-400">No activity yet.</p>
              ) : (
                detail.activities.map((a: LeadActivity) => (
                  <div key={a._id} className="text-sm border-b border-gray-50 pb-2">
                    <p className="text-gray-700">
                      {a.type === "stageChange" ? (
                        <>
                          Stage changed: <span className="font-medium">{a.previousStage}</span> →{" "}
                          <span className="font-medium">{a.newStage}</span>
                        </>
                      ) : (
                        <>
                          <span className="font-medium">{activityTypeLabels[a.type] ?? a.type}:</span> {a.body}
                        </>
                      )}
                    </p>
                    <p className="text-xs text-gray-400">
                      {a.actorName ?? "Marketing"} · {formatDateTime(a.createdAt)}
                    </p>
                  </div>
                ))
              )}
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
      <LeadsPage />
    </WithAuth>
  );
}
