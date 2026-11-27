"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import { Activity, Users2 } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import { EventLogEntry, EventLogSummary, TEventType } from "@/app/types/marketing.types";
import StatCard from "../components/StatCard";
import { formatDateTime } from "@/lib/utils/date";

const EVENT_TYPES: TEventType[] = [
  "search",
  "categoryClick",
  "productClick",
  "inquiry",
  "whatsappClick",
  "callClick",
  "addToCart",
  "checkout",
  "purchase",
  "downloadBrochure",
  "catalogDownload",
  "vendorRegistration",
];

const LIVE_HOOKS: TEventType[] = ["inquiry", "purchase", "vendorRegistration"];

const EventsPage = () => {
  const [events, setEvents] = useState<EventLogEntry[]>([]);
  const [summary, setSummary] = useState<EventLogSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState("");

  const fetchAll = async () => {
    try {
      const [eventsRes, summaryRes] = await Promise.all([
        marketingApi.get("/events", { params: typeFilter ? { eventType: typeFilter } : {} }),
        marketingApi.get("/events/summary"),
      ]);
      setEvents(eventsRes.data.data);
      setSummary(summaryRes.data.data);
    } catch {
      toast.error("Failed to load events");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typeFilter]);

  const unwiredTypes = useMemo(() => EVENT_TYPES.filter((t) => !LIVE_HOOKS.includes(t)), []);

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-800">Event Tracking</h1>
        <p className="text-sm text-gray-500">
          Shared event log feeding Customer Journey, Product Performance, and Attribution.
        </p>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
        <strong>{LIVE_HOOKS.join(", ")}</strong> events are logged automatically from real backend actions (Inquiry/RFQ
        submission, order purchase, seller registration). The remaining event types (
        {unwiredTypes.join(", ")}) have a working ingest endpoint (<code>POST /marketing/events/track</code>) but need
        client-side tracking calls added to the storefront pages themselves before any data appears here — that's a
        separate frontend instrumentation task, not yet done.
      </div>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard icon={<Activity />} title="Events (30d)" value={summary.total30d} />
          <StatCard icon={<Users2 />} title="Unique Sessions" value={summary.uniqueSessions} color="text-blue-600" />
          {Object.entries(summary.byType)
            .slice(0, 2)
            .map(([type, count]) => (
              <StatCard key={type} icon={<Activity />} title={type} value={count} color="text-green-600" />
            ))}
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 space-y-3">
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
        >
          <option value="">All Event Types</option>
          {EVENT_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        {loading ? (
          <p className="text-sm text-gray-400">Loading...</p>
        ) : events.length === 0 ? (
          <p className="text-sm text-gray-400">No events logged yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold uppercase text-gray-500 border-b border-gray-200">
                  <th className="py-2 pr-2">Type</th>
                  <th className="py-2 pr-2">Page</th>
                  <th className="py-2 pr-2">Metadata</th>
                  <th className="py-2">When</th>
                </tr>
              </thead>
              <tbody>
                {events.map((e) => (
                  <tr key={e._id} className="border-b border-gray-50">
                    <td className="py-2 pr-2 font-medium">{e.eventType}</td>
                    <td className="py-2 pr-2 text-gray-500">{e.pageUrl ?? "—"}</td>
                    <td className="py-2 pr-2 text-gray-500 max-w-[300px] truncate">
                      {e.metadata ? JSON.stringify(e.metadata) : "—"}
                    </td>
                    <td className="py-2 text-gray-500">{formatDateTime(e.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["marketing"]}>
      <EventsPage />
    </WithAuth>
  );
}
