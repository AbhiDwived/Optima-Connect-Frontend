import React from "react";
import {
  Globe,
  Package,
  ShoppingCart,
  ShoppingBag,
  Search,
  MessageCircle,
  CheckCircle,
  Activity,
  FileText,
  Phone,
  Bot,
  Share2,
  Link as LinkIcon,
} from "lucide-react";
import { SessionItem, LeadCrmRecord } from "../types/customerJourney.types";

export const formatTimeAgo = (dateString?: string): string => {
  if (!dateString) return "Offline";
  try {
    const d = new Date(dateString);
    const time = d.getTime();
    if (isNaN(time)) return "Recently";

    const diffMs = Date.now() - time;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);

    if (diffSec < 30) return "Active just now";
    if (diffSec < 60) return `${diffSec}s ago`;
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHour < 24) return `${diffHour}h ago`;
    return d.toLocaleDateString("en-IN", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "Recently";
  }
};

export const formatTimeOnly = (dateString?: string): string => {
  if (!dateString) return "--:--";
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return "--:--";
    return d.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return "--:--";
  }
};

export const cleanPhone = (phone?: string | number | null): string => {
  if (!phone) return "";
  return String(phone).replace(/\D/g, "");
};

export const maskPhone = (phone?: string | number | null, isUnmasked = false): string => {
  if (!phone) return "";
  const cleaned = String(phone).trim();
  if (isUnmasked || cleaned.length < 8) return cleaned;
  const digits = cleaned.replace(/\D/g, "");
  if (digits.length >= 10) {
    const prefix = digits.slice(0, 2);
    const suffix = digits.slice(-3);
    return `+91 ${prefix}*****${suffix}`;
  }
  return cleaned.slice(0, 3) + "****" + cleaned.slice(-2);
};

export const maskEmail = (email?: string | null, isUnmasked = false): string => {
  if (!email || typeof email !== "string") return "";
  if (isUnmasked) return email;
  const parts = email.split("@");
  if (parts.length !== 2) return email;
  const [user, domain] = parts;
  const maskedUser = user.length <= 2 ? user[0] + "***" : user.slice(0, 2) + "***" + user.slice(-1);
  return `${maskedUser}@${domain}`;
};

export const getDisplayName = (session: SessionItem): string => {
  const isNamed =
    session.userName &&
    typeof session.userName === "string" &&
    session.userName !== "Guest Visitor" &&
    !session.userName.startsWith("Loading") &&
    session.userName !== "Registered User";

  if (isNamed) return session.userName!;
  if (session.userPhone) return `Buyer (${String(session.userPhone).slice(-4)})`;
  if (session.userId) return "Customer";
  return "Guest Visitor";
};

export const getEventBadge = (type?: string) => {
  switch (type) {
    case "pageView":
      return {
        label: "Page View",
        bg: "bg-blue-50 text-blue-700 border-blue-200",
        icon: <Globe className="w-3.5 h-3.5" />,
      };
    case "productClick":
      return {
        label: "Product Viewed",
        bg: "bg-purple-50 text-purple-700 border-purple-200",
        icon: <Package className="w-3.5 h-3.5" />,
      };
    case "addToCart":
      return {
        label: "Added to Cart",
        bg: "bg-emerald-50 text-emerald-700 border-emerald-200",
        icon: <ShoppingCart className="w-3.5 h-3.5" />,
      };
    case "removeFromCart":
      return {
        label: "Removed from Cart",
        bg: "bg-rose-50 text-rose-700 border-rose-200",
        icon: <ShoppingCart className="w-3.5 h-3.5" />,
      };
    case "checkout":
      return {
        label: "Checkout Started",
        bg: "bg-amber-50 text-amber-800 border-amber-200",
        icon: <ShoppingBag className="w-3.5 h-3.5" />,
      };
    case "search":
      return {
        label: "Search",
        bg: "bg-indigo-50 text-indigo-700 border-indigo-200",
        icon: <Search className="w-3.5 h-3.5" />,
      };
    case "whatsappClick":
      return {
        label: "WhatsApp Inquiry",
        bg: "bg-emerald-50 text-emerald-800 border-emerald-200",
        icon: <MessageCircle className="w-3.5 h-3.5 text-green-600" />,
      };
    case "callClick":
      return {
        label: "Call Click",
        bg: "bg-blue-50 text-blue-700 border-blue-200",
        icon: <Phone className="w-3.5 h-3.5 text-blue-600" />,
      };
    case "purchase":
      return {
        label: "Order Placed 🎉",
        bg: "bg-emerald-100 text-emerald-800 border-emerald-300 font-bold",
        icon: <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />,
      };
    case "downloadBrochure":
    case "catalogDownload":
      return {
        label: "Catalog Download",
        bg: "bg-teal-50 text-teal-700 border-teal-200",
        icon: <FileText className="w-3.5 h-3.5" />,
      };
    default:
      return {
        label: type || "Action",
        bg: "bg-gray-50 text-gray-700 border-gray-200",
        icon: <Activity className="w-3.5 h-3.5" />,
      };
  }
};

export const getSourceBadge = (channel?: string, label?: string) => {
  switch (channel) {
    case "google":
      return {
        label: label || "Google Search",
        bg: "bg-blue-50 text-blue-700 border-blue-200",
        icon: <Search className="w-3 h-3 text-blue-600" />,
        badgeText: "Search Console Organic",
      };
    case "ai":
      return {
        label: label || "AI Search (ChatGPT)",
        bg: "bg-purple-50 text-purple-700 border-purple-200",
        icon: <Bot className="w-3 h-3 text-purple-600" />,
        badgeText: "AI Recommended",
      };
    case "otherSearch":
      return {
        label: label || "Bing / Yahoo",
        bg: "bg-indigo-50 text-indigo-700 border-indigo-200",
        icon: <Search className="w-3 h-3 text-indigo-600" />,
        badgeText: "Search Engine",
      };
    case "social":
      return {
        label: label || "Social Media",
        bg: "bg-pink-50 text-pink-700 border-pink-200",
        icon: <Share2 className="w-3 h-3 text-pink-600" />,
        badgeText: "Social Share",
      };
    case "referral":
      return {
        label: label || "Referral Link",
        bg: "bg-amber-50 text-amber-700 border-amber-200",
        icon: <LinkIcon className="w-3 h-3 text-amber-600" />,
        badgeText: "External Link",
      };
    case "direct":
    default:
      return {
        label: label || "Direct / WhatsApp",
        bg: "bg-emerald-50 text-emerald-800 border-emerald-200",
        icon: <Globe className="w-3 h-3 text-emerald-600" />,
        badgeText: "Direct URL / Chat",
      };
  }
};

/**
 * Downloads sessions as CSV using robust Blob + URL.createObjectURL
 * to avoid browser URI length limits.
 */
export const exportJourneysToCSV = (sessions: SessionItem[], filename?: string): void => {
  if (!sessions || sessions.length === 0) return;
  const headers = [
    "Session/User ID",
    "User Name",
    "Role",
    "Email",
    "Phone",
    "Device",
    "Browser",
    "Steps Completed",
    "Products Viewed Count",
    "Has Cart",
    "Cart Abandoned",
    "Last Event",
    "Last Visited Page",
    "Last Active Time",
  ];

  const rows = sessions.map((s) => [
    `"${(s.sessionId || "").replace(/"/g, '""')}"`,
    `"${(s.userName || "Guest Visitor").replace(/"/g, '""')}"`,
    `"${s.userRole || "guest"}"`,
    `"${s.userEmail || ""}"`,
    `"${cleanPhone(s.userPhone)}"`,
    `"${s.deviceType || "desktop"}"`,
    `"${s.browser || "Web"}"`,
    s.totalEvents || 0,
    s.productsViewed?.length || 0,
    s.hasCart ? "Yes" : "No",
    s.isAbandoned ? "Yes" : "No",
    `"${s.lastEventType || ""}"`,
    `"${(s.lastPageUrl || "/").replace(/"/g, '""')}"`,
    `"${s.lastActiveAt || ""}"`,
  ]);

  const csvContent = [headers.join(","), ...rows.map((e) => e.join(","))].join("\r\n");
  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute(
    "download",
    filename || `customer_journeys_${new Date().toISOString().slice(0, 10)}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const CRM_STORAGE_KEY = "ig_customer_crm_records";

export const getLeadCrm = (id: string): LeadCrmRecord | null => {
  if (typeof window === "undefined" || !id) return null;
  try {
    const raw = localStorage.getItem(CRM_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed[id] || null;
  } catch {
    return null;
  }
};

export const saveLeadCrm = (id: string, record: LeadCrmRecord): void => {
  if (typeof window === "undefined" || !id) return;
  try {
    const raw = localStorage.getItem(CRM_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    parsed[id] = record;
    localStorage.setItem(CRM_STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // ignore local storage error
  }
};

/**
 * Format YYYY-MM-DD or ISO string to DD/MM/YYYY
 */
export const formatToDDMMYYYY = (dateStr?: string): string => {
  if (!dateStr) return "";
  if (dateStr.includes("T")) {
    try {
      const d = new Date(dateStr);
      if (!isNaN(d.getTime())) {
        const day = String(d.getDate()).padStart(2, "0");
        const month = String(d.getMonth() + 1).padStart(2, "0");
        const year = d.getFullYear();
        return `${day}/${month}/${year}`;
      }
    } catch {
      // fallback
    }
  }
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const [y, m, d] = parts;
    return `${d.padStart(2, "0")}/${m.padStart(2, "0")}/${y}`;
  }
  return dateStr;
};

/**
 * Extract YYYY-MM-DD key from timestamp in local timezone
 */
export const formatDateKey = (dateString?: string): string => {
  if (!dateString) return "unknown";
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return "unknown";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  } catch {
    return "unknown";
  }
};

/**
 * Returns human-readable label for a YYYY-MM-DD date key
 */
export const formatDayHeader = (dateKey: string) => {
  if (!dateKey || dateKey === "unknown") {
    return {
      label: "Other Activity",
      isToday: false,
      isYesterday: false,
      dayName: "",
      formattedDate: "Unknown Date",
    };
  }

  try {
    const [y, m, d] = dateKey.split("-").map(Number);
    const target = new Date(y, m - 1, d);
    const now = new Date();
    const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
      now.getDate()
    ).padStart(2, "0")}`;

    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = `${yesterday.getFullYear()}-${String(
      yesterday.getMonth() + 1
    ).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}`;

    const isToday = dateKey === todayKey;
    const isYesterday = dateKey === yesterdayKey;

    const dayName = target.toLocaleDateString("en-IN", { weekday: "short" });
    const formattedDate = target.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

    const label = isToday
      ? `Today (${formattedDate})`
      : isYesterday
      ? `Yesterday (${formattedDate})`
      : `${dayName}, ${formattedDate}`;

    return { label, isToday, isYesterday, dayName, formattedDate };
  } catch {
    return {
      label: dateKey,
      isToday: false,
      isYesterday: false,
      dayName: "",
      formattedDate: dateKey,
    };
  }
};

export interface DayGroupedSessions {
  dateKey: string;
  sessions: SessionItem[];
  totalSessions: number;
  leadsCount: number;
  cartCount: number;
  abandonedCount: number;
  totalEvents: number;
}

/**
 * Groups sessions by day (YYYY-MM-DD) sorted latest day first
 */
export const groupSessionsByDay = (sessions: SessionItem[]): DayGroupedSessions[] => {
  if (!Array.isArray(sessions) || sessions.length === 0) return [];

  const map = new Map<string, SessionItem[]>();

  for (const session of sessions) {
    const key = formatDateKey(session.lastActiveAt || session.firstSeenAt);
    if (!map.has(key)) {
      map.set(key, []);
    }
    map.get(key)!.push(session);
  }

  // Sort keys descending (latest day first)
  const sortedKeys = Array.from(map.keys()).sort((a, b) => {
    if (a === "unknown") return 1;
    if (b === "unknown") return -1;
    return b.localeCompare(a);
  });

  return sortedKeys.map((dateKey) => {
    const daySessions = map.get(dateKey) || [];
    const totalSessions = daySessions.length;
    const leadsCount = daySessions.filter(
      (s) => s.userPhone || s.userRole === "lead"
    ).length;
    const cartCount = daySessions.filter((s) => s.hasCart).length;
    const abandonedCount = daySessions.filter((s) => s.isAbandoned).length;
    const totalEvents = daySessions.reduce((acc, s) => acc + (s.totalEvents || 0), 0);

    return {
      dateKey,
      sessions: daySessions,
      totalSessions,
      leadsCount,
      cartCount,
      abandonedCount,
      totalEvents,
    };
  });
};

