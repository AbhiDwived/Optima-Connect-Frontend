"use client";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { AlertTriangle, Bell, CheckCheck, RefreshCw } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import { MarketingNotification, NotificationPreference, TNotificationType } from "@/app/types/marketing.types";
import StatCard from "../components/StatCard";
import { formatDateTime } from "@/lib/utils/date";

const TYPE_LABELS: Record<TNotificationType, string> = {
  taskOverdue: "Task Overdue",
  taskBlocked: "Task Blocked",
  rankDrop: "Ranking Drop",
  sslExpiring: "SSL Expiring",
  contentReviewDue: "Content Review Due",
  automationTriggered: "Automation Rule",
  leadFollowUp: "Lead Follow-up",
};

const SEVERITY_STYLES: Record<string, string> = {
  critical: "bg-red-50 text-red-700 border-red-200",
  high: "bg-amber-50 text-amber-700 border-amber-200",
  medium: "bg-blue-50 text-blue-700 border-blue-200",
  low: "bg-gray-100 text-gray-600 border-gray-200",
};

const NotificationsPage = () => {
  const [notifications, setNotifications] = useState<MarketingNotification[]>([]);
  const [preferences, setPreferences] = useState<NotificationPreference[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const fetchAll = async () => {
    try {
      const [notifRes, unreadRes, prefRes] = await Promise.all([
        marketingApi.get("/notifications", filter === "unread" ? { params: { isRead: "false" } } : {}),
        marketingApi.get("/notifications/unread-count"),
        marketingApi.get("/notifications/preferences"),
      ]);
      setNotifications(notifRes.data.data);
      setUnreadCount(unreadRes.data.data.count);
      setPreferences(prefRes.data.data);
    } catch {
      toast.error("Failed to load notifications");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const runScan = async () => {
    setScanning(true);
    try {
      await marketingApi.post("/notifications/scan");
      toast.success("Scan complete");
      fetchAll();
    } catch {
      toast.error("Scan failed");
    } finally {
      setScanning(false);
    }
  };

  const markRead = async (id: string) => {
    try {
      await marketingApi.patch(`/notifications/${id}/read`);
      fetchAll();
    } catch {
      toast.error("Failed to mark as read");
    }
  };

  const markAllRead = async () => {
    try {
      await marketingApi.post("/notifications/read-all");
      fetchAll();
    } catch {
      toast.error("Failed to mark all as read");
    }
  };

  const togglePreference = async (type: TNotificationType, isEnabled: boolean) => {
    try {
      await marketingApi.put(`/notifications/preferences/${type}`, { isEnabled: !isEnabled });
      fetchAll();
    } catch {
      toast.error("Failed to update preference");
    }
  };

  const isEnabled = (type: TNotificationType) => {
    const pref = preferences.find((p) => p.type === type);
    return pref ? pref.isEnabled : true;
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Notifications & Alerts</h1>
          <p className="text-sm text-gray-500">
            Overdue/blocked tasks, ranking drops, SSL expiry, and content review reminders.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={runScan}
            disabled={scanning}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={15} className={scanning ? "animate-spin" : ""} />
            {scanning ? "Scanning..." : "Scan Now"}
          </button>
          <button
            onClick={markAllRead}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600"
          >
            <CheckCheck size={15} />
            Mark All Read
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard icon={<Bell />} title="Unread" value={unreadCount} color="text-red-600" />
        <StatCard icon={<AlertTriangle />} title="Total (last 200)" value={notifications.length} />
      </div>

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
        <h2 className="font-semibold text-gray-800 mb-3">Trigger Preferences</h2>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(TYPE_LABELS) as TNotificationType[]).map((type) => (
            <button
              key={type}
              onClick={() => togglePreference(type, isEnabled(type))}
              className={`px-3 py-2 rounded-lg text-xs font-medium border ${
                isEnabled(type)
                  ? "bg-[#F6550C]/10 border-[#F6550C] text-[#F6550C]"
                  : "border-gray-200 text-gray-400 bg-gray-50"
              }`}
            >
              {TYPE_LABELS[type]} {isEnabled(type) ? "" : "(muted)"}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-gray-800">Notification History</h2>
          <div className="flex gap-1">
            {(["all", "unread"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize ${
                  filter === f ? "bg-[#F6550C] text-white" : "bg-gray-100 text-gray-600"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
        {loading ? (
          <p className="text-sm text-gray-400">Loading...</p>
        ) : notifications.length === 0 ? (
          <p className="text-sm text-gray-400">
            No notifications yet — click &quot;Scan Now&quot; to check for overdue tasks, rank drops, and more.
          </p>
        ) : (
          <div className="space-y-2 max-h-[500px] overflow-y-auto">
            {notifications.map((n) => (
              <div
                key={n._id}
                className={`flex items-start justify-between gap-3 border rounded-lg px-3 py-2 ${
                  n.isRead ? "border-gray-100" : "border-gray-200 bg-gray-50"
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${SEVERITY_STYLES[n.severity]}`}>
                      {n.severity}
                    </span>
                    <span className="text-xs text-gray-400">{TYPE_LABELS[n.type]}</span>
                  </div>
                  <p className="text-sm text-gray-800 font-medium mt-1">{n.title}</p>
                  <p className="text-sm text-gray-600">{n.message}</p>
                  <p className="text-xs text-gray-400 mt-1">{formatDateTime(n.createdAt)}</p>
                </div>
                {!n.isRead && (
                  <button
                    onClick={() => markRead(n._id)}
                    className="text-xs font-medium text-[#F6550C] hover:underline shrink-0"
                  >
                    Mark read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["marketing"]}>
      <NotificationsPage />
    </WithAuth>
  );
}
