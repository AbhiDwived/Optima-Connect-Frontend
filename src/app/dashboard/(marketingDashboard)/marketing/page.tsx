"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "react-hot-toast";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ListChecks,
  ShieldAlert,
  Sparkles,
  Search,
  TrendingUp,
  Link2,
  Cpu,
  Layers,
  Activity,
  ArrowRight,
  RefreshCw,
  FolderKanban,
} from "lucide-react";
import {
  FaTasks,
  FaCheckCircle,
  FaHourglassHalf,
  FaExclamationTriangle,
  FaChartLine,
  FaSearch,
  FaLink,
  FaRobot,
  FaBullhorn,
  FaStore,
} from "react-icons/fa";
import { marketingApi } from "./lib/marketingApi";
import { MarketingOverview } from "@/app/types/marketing.types";
import WithAuth from "@/lib/utils/withAuth";
import StatCard from "./components/StatCard";
import PhaseProgressBar from "./components/PhaseProgressBar";
import CountUp from "@/app/(commonLayout)/components/reactbit/CountUp/CountUp";
import { formatDateTime } from "@/lib/utils/date";

const formatFieldValue = (value: unknown): string => {
  if (value === null || value === undefined || value === "") return "—";
  if (Array.isArray(value)) return value.length ? `${value.length} item(s)` : "none";
  return String(value);
};

const MarketingOverviewPage = () => {
  const [data, setData] = useState<MarketingOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const fetchOverview = async () => {
    try {
      const res = await marketingApi.get("/overview");
      setData(res.data.data);
    } catch (err) {
      toast.error("Failed to load marketing overview");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const res = await marketingApi.post("/seo-tasks/seed");
      toast.success(
        `Seeded plan: ${res.data.data.tasksCreated} created, ${res.data.data.tasksUpdated} updated`
      );
      await fetchOverview();
    } catch (err) {
      toast.error("Failed to seed the SEO plan");
    } finally {
      setSeeding(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-32 bg-gray-200/70 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-64 bg-gray-200/70 rounded-xl animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-80 bg-gray-200/70 rounded-xl animate-pulse" />
          <div className="h-80 bg-gray-200/70 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-6 text-center text-gray-500">
        <div className="bg-white p-8 rounded-xl shadow-md border border-gray-200 max-w-md mx-auto">
          <p className="mb-4">Could not load the marketing overview.</p>
          <button
            onClick={fetchOverview}
            className="bg-[#F6550C] text-white px-5 py-2 rounded-lg hover:bg-orange-600 transition"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const { kpis, phaseProgress, overdueAndBlocked, criticalFixes, recentActivity } = data;
  const inProgressTasks = Math.max(
    0,
    kpis.totalTasks -
      Math.round((kpis.tasksCompletedPercent / 100) * kpis.totalTasks) -
      kpis.blockedCount
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl shadow-md border border-gray-200">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#F6550C] animate-pulse"></span>
            <span className="text-xs uppercase font-semibold tracking-wider text-[#F6550C]">
              Marketing & SEO Command Center
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">
            Marketing Overview
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            SEO plan execution status & growth analytics — {kpis.totalTasks} tracked tasks.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={fetchOverview}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition"
          >
            <RefreshCw size={15} />
            Refresh
          </button>
          <Link
            href="/dashboard/marketing/seo-tasks"
            className="flex items-center gap-2 px-5 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600 shadow-sm transition"
          >
            <FolderKanban size={16} />
            Open Task Tracker
          </Link>
        </div>
      </div>

      {!criticalFixes.allDone && criticalFixes.total > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-5 flex items-start gap-3 shadow-xs">
          <ShieldAlert className="text-red-500 shrink-0 mt-0.5" size={22} />
          <div>
            <p className="text-sm font-bold text-red-700">
              {criticalFixes.doneCount}/{criticalFixes.total} Phase 0 critical SEO fixes completed
            </p>
            <p className="text-xs text-red-600 mt-0.5">
              Phase 0 items (JS-rendering, placeholder reviews, dead-end CTAs, canonical tags)
              must all be Done to ensure proper search engine indexing.
            </p>
          </div>
        </div>
      )}

      {kpis.totalTasks === 0 && (
        <div className="bg-white border-2 border-dashed border-gray-300 rounded-xl p-8 text-center shadow-sm">
          <Sparkles className="mx-auto text-[#F6550C] mb-3" size={32} />
          <h2 className="text-lg font-bold text-gray-800 mb-1">No tasks tracked yet</h2>
          <p className="text-sm text-gray-500 mb-5 max-w-lg mx-auto">
            Seed the dashboard with all 134 tasks from the SEO Implementation Plan (Phases 0–9) to start tracking.
          </p>
          <button
            onClick={handleSeed}
            disabled={seeding}
            className="px-6 py-2.5 rounded-lg bg-[#F6550C] text-white text-sm font-semibold hover:bg-orange-600 transition disabled:opacity-50 shadow-md"
          >
            {seeding ? "Seeding Plan..." : "Seed 134 SEO Tasks"}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
        <StatCard
          icon={<FaCheckCircle />}
          title="Completed"
          value={`${kpis.tasksCompletedPercent}%`}
          color="text-green-600"
          subtext="Overall SEO task completion"
        />
        <StatCard
          icon={<FaHourglassHalf />}
          title="In Progress"
          value={inProgressTasks}
          color="text-blue-600"
          subtext="Active execution tasks"
        />
        <StatCard
          icon={<FaHourglassHalf />}
          title="Overdue"
          value={kpis.overdueCount}
          color="text-yellow-600"
          subtext="Tasks past target date"
        />
        <StatCard
          icon={<FaExclamationTriangle />}
          title="Blocked"
          value={kpis.blockedCount}
          color="text-red-600"
          subtext="Requires resolution"
        />
        <StatCard
          icon={<FaTasks />}
          title="Total Tasks"
          value={kpis.totalTasks}
          color="text-[#F6550C]"
          subtext="Total tracked roadmap items"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={<TrendingUp />}
          title="Organic Traffic (30d)"
          value="—"
          color="text-emerald-600"
          subtext="Analytics integration sync"
        />
        <StatCard
          icon={<FaSearch />}
          title="Avg Keyword Rank"
          value="—"
          color="text-purple-600"
          subtext="Rank tracking tracker"
        />
        <StatCard
          icon={<FaLink />}
          title="Total Backlinks"
          value="—"
          color="text-indigo-600"
          subtext="Off-page backlink domain tally"
        />
        <StatCard
          icon={<FaRobot />}
          title="AI Visibility Score"
          value="—"
          color="text-[#F6550C]"
          subtext="GEO / Generative engine score"
        />
      </div>

      <PhaseProgressBar phases={phaseProgress} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6 hover:shadow-lg transition duration-300 flex flex-col">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100">
            <h2 className="text-xl font-semibold text-gray-700 flex items-center gap-2">
              🚨 Overdue & Blocked Tasks
            </h2>
            <Link
              href="/dashboard/marketing/seo-tasks"
              className="text-xs font-semibold text-[#F6550C] hover:underline flex items-center gap-1"
            >
              View All <ArrowRight size={13} />
            </Link>
          </div>

          {overdueAndBlocked.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-gray-400">
              <CheckCircle2 size={36} className="text-green-500 mb-2" />
              <p className="text-sm font-medium">Nothing overdue or blocked.</p>
              <p className="text-xs text-gray-400">All planned items are running on track.</p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {overdueAndBlocked.map((t) => (
                <Link
                  key={t._id}
                  href="/dashboard/marketing/seo-tasks"
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 border border-gray-100 transition-colors"
                >
                  <div className="min-w-0 pr-3">
                    <p className="text-sm font-semibold text-gray-800 truncate">
                      {t.title}
                    </p>
                    <p className="text-xs text-gray-500">
                      Phase {t.phaseNumber} · Task {t.taskNumber}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${
                      t.status === "Blocked"
                        ? "bg-red-100 text-red-600"
                        : "bg-amber-100 text-amber-600"
                    }`}
                  >
                    {t.status === "Blocked" ? "Blocked" : "Overdue"}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6 hover:shadow-lg transition duration-300 flex flex-col">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100">
            <h2 className="text-xl font-semibold text-gray-700 flex items-center gap-2">
              🕒 Recent Activity & Audit Trail
            </h2>
            <Link
              href="/dashboard/marketing/activity"
              className="text-xs font-semibold text-[#F6550C] hover:underline flex items-center gap-1"
            >
              View Full Log <ArrowRight size={13} />
            </Link>
          </div>

          {recentActivity.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-gray-400">
              <Activity size={36} className="text-gray-300 mb-2" />
              <p className="text-sm font-medium">No activity changes logged yet.</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {recentActivity.map((entry) => (
                <div
                  key={entry._id}
                  className="p-3 rounded-lg border border-gray-100 bg-gray-50/50 text-sm flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-gray-800">
                      {entry.changedByName || "Marketing Admin"}
                    </span>
                    <span className="text-[11px] text-gray-400">
                      {formatDateTime(entry.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600">
                    Updated <span className="font-medium text-gray-800">{entry.field}</span> on{" "}
                    {entry.task
                      ? `Phase ${entry.task.phaseNumber} · Task ${entry.task.taskNumber}`
                      : "a task"}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                    <span className="line-through text-gray-400 truncate max-w-[120px]">
                      {formatFieldValue(entry.previousValue)}
                    </span>
                    <span>→</span>
                    <span className="font-semibold text-[#F6550C] truncate max-w-[120px]">
                      {formatFieldValue(entry.newValue)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-md border border-gray-200">
        <h2 className="text-2xl font-semibold text-gray-700 mb-4">
          ⚡ Quick Marketing Modules
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {[
            { href: "/dashboard/marketing/seo-tasks", label: "Task Tracker", icon: FaTasks },
            { href: "/dashboard/marketing/keywords", label: "Keywords", icon: FaSearch },
            { href: "/dashboard/marketing/traffic", label: "Traffic", icon: FaChartLine },
            { href: "/dashboard/marketing/backlinks", label: "Backlinks", icon: FaLink },
            { href: "/dashboard/marketing/geo-ai", label: "GEO / AI", icon: FaRobot },
            { href: "/dashboard/marketing/campaigns", label: "Campaigns", icon: FaBullhorn },
          ].map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex flex-col items-center justify-center p-4 rounded-xl border border-gray-200 hover:border-[#F6550C] hover:bg-[#F6550C]/5 transition group text-center"
            >
              <Icon size={24} className="text-[#EA580C] group-hover:scale-110 transition-transform mb-2" />
              <span className="text-sm font-semibold text-gray-700 group-hover:text-[#F6550C]">
                {label}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["marketing", "admin"]}>
      <MarketingOverviewPage />
    </WithAuth>
  );
}

