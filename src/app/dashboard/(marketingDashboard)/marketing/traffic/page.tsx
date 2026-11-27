"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { toast } from "react-hot-toast";
import { BarChart3, Plus, Trash2, TrendingDown, Users, X } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";

const TrafficChart = dynamic(() => import("./components/TrafficChart"), {
  ssr: false,
  loading: () => <div className="h-[260px] flex items-center justify-center text-sm text-gray-400">Loading chart...</div>,
});
import {
  ClarityLink,
  FunnelStep,
  KpiMetric,
  LandingPageMetric,
  PageSpeedSnapshot,
  TKpiMetricKey,
  TrafficSummary,
} from "@/app/types/marketing.types";
import StatCard from "../components/StatCard";
import { formatDate } from "@/lib/utils/date";

const METRIC_OPTIONS: TKpiMetricKey[] = [
  "sessions",
  "organicSessions",
  "directSessions",
  "referralSessions",
  "paidSessions",
  "aiReferralSessions",
  "users",
  "conversionRate",
  "productViews",
  "addToCart",
  "checkout",
  "purchases",
  "impressions",
  "clicks",
];

const emptyKpiForm = { metricKey: "sessions" as TKpiMetricKey, date: "", value: "" };
const emptyLandingForm = { url: "", sessions: "", users: "", bounceRate: "", date: "" };

const TrafficPage = () => {
  const [metrics, setMetrics] = useState<KpiMetric[]>([]);
  const [landingPages, setLandingPages] = useState<LandingPageMetric[]>([]);
  const [funnel, setFunnel] = useState<FunnelStep[]>([]);
  const [summary, setSummary] = useState<TrafficSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [chartMetric, setChartMetric] = useState<TKpiMetricKey>("sessions");
  const [showKpiForm, setShowKpiForm] = useState(false);
  const [kpiForm, setKpiForm] = useState(emptyKpiForm);
  const [showLandingForm, setShowLandingForm] = useState(false);
  const [landingForm, setLandingForm] = useState(emptyLandingForm);
  const [pageSpeed, setPageSpeed] = useState<PageSpeedSnapshot[]>([]);
  const [clarityLinks, setClarityLinks] = useState<ClarityLink[]>([]);
  const [speedForm, setSpeedForm] = useState({ pageUrl: "", mobileScore: "", desktopScore: "" });
  const [clarityForm, setClarityForm] = useState({ pageUrl: "", clarityViewUrl: "" });

  const fetchAll = async () => {
    try {
      const [metricsRes, landingRes, funnelRes, summaryRes, speedRes, clarityRes] = await Promise.all([
        marketingApi.get("/traffic/kpi"),
        marketingApi.get("/traffic/landing-pages"),
        marketingApi.get("/traffic/funnel"),
        marketingApi.get("/traffic/summary"),
        marketingApi.get("/traffic/page-speed"),
        marketingApi.get("/traffic/clarity-links"),
      ]);
      setMetrics(metricsRes.data.data);
      setLandingPages(landingRes.data.data);
      setFunnel(funnelRes.data.data);
      setSummary(summaryRes.data.data);
      setPageSpeed(speedRes.data.data);
      setClarityLinks(clarityRes.data.data);
    } catch {
      toast.error("Failed to load traffic data");
    } finally {
      setLoading(false);
    }
  };

  const submitPageSpeed = async () => {
    if (!speedForm.pageUrl) {
      toast.error("Page URL is required");
      return;
    }
    try {
      await marketingApi.post("/traffic/page-speed", {
        pageUrl: speedForm.pageUrl,
        mobileScore: speedForm.mobileScore ? Number(speedForm.mobileScore) : undefined,
        desktopScore: speedForm.desktopScore ? Number(speedForm.desktopScore) : undefined,
      });
      toast.success("Page speed logged");
      setSpeedForm({ pageUrl: "", mobileScore: "", desktopScore: "" });
      fetchAll();
    } catch {
      toast.error("Failed to log page speed");
    }
  };

  const submitClarityLink = async () => {
    if (!clarityForm.pageUrl || !clarityForm.clarityViewUrl) {
      toast.error("Page URL and Clarity link are required");
      return;
    }
    try {
      await marketingApi.post("/traffic/clarity-links", clarityForm);
      toast.success("Clarity link saved");
      setClarityForm({ pageUrl: "", clarityViewUrl: "" });
      fetchAll();
    } catch {
      toast.error("Failed to save Clarity link");
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const chartData = useMemo(() => {
    return metrics
      .filter((m) => m.metricKey === chartMetric)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map((m) => ({ date: formatDate(m.date), value: m.value }));
  }, [metrics, chartMetric]);

  const submitKpi = async () => {
    if (!kpiForm.date || !kpiForm.value) {
      toast.error("Date and value are required");
      return;
    }
    try {
      await marketingApi.post("/traffic/kpi", {
        metricKey: kpiForm.metricKey,
        date: kpiForm.date,
        value: Number(kpiForm.value),
      });
      toast.success("KPI logged");
      setShowKpiForm(false);
      setKpiForm(emptyKpiForm);
      fetchAll();
    } catch {
      toast.error("Failed to log KPI");
    }
  };

  const deleteKpi = async (id: string) => {
    try {
      await marketingApi.delete(`/traffic/kpi/${id}`);
      fetchAll();
    } catch {
      toast.error("Failed to delete");
    }
  };

  const submitLanding = async () => {
    if (!landingForm.url || !landingForm.sessions || !landingForm.date) {
      toast.error("URL, sessions, and date are required");
      return;
    }
    try {
      await marketingApi.post("/traffic/landing-pages", {
        url: landingForm.url,
        sessions: Number(landingForm.sessions),
        users: landingForm.users ? Number(landingForm.users) : undefined,
        bounceRate: landingForm.bounceRate ? Number(landingForm.bounceRate) : undefined,
        date: landingForm.date,
      });
      toast.success("Landing page metric saved");
      setShowLandingForm(false);
      setLandingForm(emptyLandingForm);
      fetchAll();
    } catch {
      toast.error("Failed to save landing page metric");
    }
  };

  const deleteLanding = async (id: string) => {
    try {
      await marketingApi.delete(`/traffic/landing-pages/${id}`);
      fetchAll();
    } catch {
      toast.error("Failed to delete");
    }
  };

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-800">Traffic & Conversion Analytics</h1>
        <p className="text-sm text-gray-500">
          Manual-entry GA4/GSC metrics until live API sync (Phase C) is connected.
        </p>
      </div>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard icon={<Users />} title="Organic Sessions (30d)" value={summary.organicSessions30d} />
          <StatCard
            icon={<BarChart3 />}
            title="Avg. Conversion Rate"
            value={summary.avgConversionRate !== null ? `${summary.avgConversionRate}%` : "—"}
            color="text-green-600"
          />
          <StatCard
            icon={<TrendingDown />}
            title="Zero-click Gap (30d)"
            value={summary.zeroClickGap}
            color="text-amber-600"
          />
          <StatCard icon={<BarChart3 />} title="Landing Pages Tracked" value={summary.landingPageCount} />
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-gray-800">Traffic Over Time</h2>
          <div className="flex items-center gap-2">
            <select
              value={chartMetric}
              onChange={(e) => setChartMetric(e.target.value as TKpiMetricKey)}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
            >
              {METRIC_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <button
              onClick={() => setShowKpiForm(true)}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600"
            >
              <Plus size={15} />
              Log KPI
            </button>
          </div>
        </div>
        <TrafficChart chartData={chartData} chartMetric={chartMetric} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
          <h2 className="font-semibold text-gray-800 mb-3">Ecommerce Funnel</h2>
          {funnel.every((f) => f.value === 0) ? (
            <p className="text-sm text-gray-400">No funnel KPI entries yet.</p>
          ) : (
            <div className="space-y-2">
              {funnel.map((step) => (
                <div key={step.stage} className="flex items-center justify-between border-b border-gray-100 pb-2">
                  <span className="text-sm text-gray-700 capitalize">{step.stage}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-gray-800">{step.value}</span>
                    {step.dropOffPercent > 0 && (
                      <span className="text-xs font-medium text-red-600">-{step.dropOffPercent}%</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-800">Top Landing Pages</h2>
            <button
              onClick={() => setShowLandingForm(true)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50"
            >
              <Plus size={13} />
              Add
            </button>
          </div>
          {landingPages.length === 0 ? (
            <p className="text-sm text-gray-400">No landing page metrics yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-xs font-semibold uppercase text-gray-500 border-b border-gray-200">
                    <th className="py-2 pr-2">Page</th>
                    <th className="py-2 pr-2">Sessions</th>
                    <th className="py-2 pr-2">Bounce</th>
                    <th className="py-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {landingPages.slice(0, 8).map((p) => (
                    <tr key={p._id} className="border-b border-gray-50">
                      <td className="py-2 pr-2 max-w-[160px] truncate">{p.url}</td>
                      <td className="py-2 pr-2">{p.sessions}</td>
                      <td className="py-2 pr-2">{p.bounceRate !== undefined ? `${p.bounceRate}%` : "—"}</td>
                      <td className="py-2">
                        <button onClick={() => deleteLanding(p._id)} className="text-gray-400 hover:text-red-600">
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="bg-gray-50 border border-dashed border-gray-300 rounded-xl p-4 text-sm text-gray-500">
        <span className="font-medium text-gray-700">Real-Time Visitors:</span> not available — this requires GA4's
        Realtime API (Phase C, needs OAuth credentials). No manual equivalent exists for live session counts.
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
          <h2 className="font-semibold text-gray-800 mb-3">Page Speed (PageSpeed Insights, manual)</h2>
          <div className="flex flex-wrap gap-2 mb-3">
            <input
              placeholder="Page URL"
              value={speedForm.pageUrl}
              onChange={(e) => setSpeedForm({ ...speedForm, pageUrl: e.target.value })}
              className="flex-1 min-w-[140px] border border-gray-200 rounded-lg px-2 py-1.5 text-sm"
            />
            <input
              type="number"
              placeholder="Mobile"
              value={speedForm.mobileScore}
              onChange={(e) => setSpeedForm({ ...speedForm, mobileScore: e.target.value })}
              className="w-20 border border-gray-200 rounded-lg px-2 py-1.5 text-sm"
            />
            <input
              type="number"
              placeholder="Desktop"
              value={speedForm.desktopScore}
              onChange={(e) => setSpeedForm({ ...speedForm, desktopScore: e.target.value })}
              className="w-20 border border-gray-200 rounded-lg px-2 py-1.5 text-sm"
            />
            <button onClick={submitPageSpeed} className="px-3 py-1.5 rounded-lg bg-[#F6550C] text-white text-sm">
              Log
            </button>
          </div>
          <div className="space-y-1 max-h-40 overflow-y-auto">
            {pageSpeed.length === 0 ? (
              <p className="text-xs text-gray-400">No page speed snapshots yet.</p>
            ) : (
              pageSpeed.map((s) => (
                <div key={s._id} className="flex items-center justify-between text-xs border-b border-gray-50 pb-1">
                  <span className="truncate flex-1">{s.pageUrl}</span>
                  <span className="text-gray-500">M:{s.mobileScore ?? "—"} D:{s.desktopScore ?? "—"}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
          <h2 className="font-semibold text-gray-800 mb-3">Microsoft Clarity Links (heatmaps/session replay)</h2>
          <div className="flex flex-wrap gap-2 mb-3">
            <input
              placeholder="Page URL"
              value={clarityForm.pageUrl}
              onChange={(e) => setClarityForm({ ...clarityForm, pageUrl: e.target.value })}
              className="flex-1 min-w-[100px] border border-gray-200 rounded-lg px-2 py-1.5 text-sm"
            />
            <input
              placeholder="Clarity view URL"
              value={clarityForm.clarityViewUrl}
              onChange={(e) => setClarityForm({ ...clarityForm, clarityViewUrl: e.target.value })}
              className="flex-1 min-w-[140px] border border-gray-200 rounded-lg px-2 py-1.5 text-sm"
            />
            <button onClick={submitClarityLink} className="px-3 py-1.5 rounded-lg bg-[#F6550C] text-white text-sm">
              Save
            </button>
          </div>
          <div className="space-y-1 max-h-40 overflow-y-auto">
            {clarityLinks.length === 0 ? (
              <p className="text-xs text-gray-400">No Clarity links saved yet.</p>
            ) : (
              clarityLinks.map((c) => (
                <a
                  key={c._id}
                  href={c.clarityViewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between text-xs border-b border-gray-50 pb-1 hover:bg-gray-50"
                >
                  <span className="truncate flex-1">{c.pageUrl}</span>
                  <span className="text-[#F6550C]">View →</span>
                </a>
              ))
            )}
          </div>
        </div>
      </div>

      {!loading && metrics.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
          <h2 className="font-semibold text-gray-800 mb-3">Logged KPI Entries</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold uppercase text-gray-500 border-b border-gray-200">
                  <th className="py-2 pr-2">Metric</th>
                  <th className="py-2 pr-2">Date</th>
                  <th className="py-2 pr-2">Value</th>
                  <th className="py-2 pr-2">Source</th>
                  <th className="py-2"></th>
                </tr>
              </thead>
              <tbody>
                {metrics
                  .slice()
                  .reverse()
                  .slice(0, 15)
                  .map((m) => (
                    <tr key={m._id} className="border-b border-gray-50">
                      <td className="py-2 pr-2">{m.metricKey}</td>
                      <td className="py-2 pr-2">{formatDate(m.date)}</td>
                      <td className="py-2 pr-2">{m.value}</td>
                      <td className="py-2 pr-2 capitalize">{m.source}</td>
                      <td className="py-2">
                        <button onClick={() => deleteKpi(m._id)} className="text-gray-400 hover:text-red-600">
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showKpiForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-800">Log KPI Entry</h2>
              <button onClick={() => setShowKpiForm(false)}>
                <X size={18} className="text-gray-400" />
              </button>
            </div>
            <select
              value={kpiForm.metricKey}
              onChange={(e) => setKpiForm({ ...kpiForm, metricKey: e.target.value as TKpiMetricKey })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            >
              {METRIC_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={kpiForm.date}
              onChange={(e) => setKpiForm({ ...kpiForm, date: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="number"
              placeholder="Value"
              value={kpiForm.value}
              onChange={(e) => setKpiForm({ ...kpiForm, value: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowKpiForm(false)}
                className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600"
              >
                Cancel
              </button>
              <button
                onClick={submitKpi}
                className="px-4 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {showLandingForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-800">Add Landing Page Metric</h2>
              <button onClick={() => setShowLandingForm(false)}>
                <X size={18} className="text-gray-400" />
              </button>
            </div>
            <input
              placeholder="URL (e.g. /products)"
              value={landingForm.url}
              onChange={(e) => setLandingForm({ ...landingForm, url: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="number"
              placeholder="Sessions"
              value={landingForm.sessions}
              onChange={(e) => setLandingForm({ ...landingForm, sessions: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="number"
              placeholder="Users"
              value={landingForm.users}
              onChange={(e) => setLandingForm({ ...landingForm, users: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="number"
              placeholder="Bounce rate (%)"
              value={landingForm.bounceRate}
              onChange={(e) => setLandingForm({ ...landingForm, bounceRate: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="date"
              value={landingForm.date}
              onChange={(e) => setLandingForm({ ...landingForm, date: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowLandingForm(false)}
                className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600"
              >
                Cancel
              </button>
              <button
                onClick={submitLanding}
                className="px-4 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600"
              >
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
      <TrafficPage />
    </WithAuth>
  );
}
