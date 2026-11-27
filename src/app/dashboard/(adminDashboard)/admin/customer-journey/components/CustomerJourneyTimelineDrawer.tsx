import React, { useState, useEffect, useMemo } from "react";
import {
  X,
  Phone,
  PhoneCall,
  Mail,
  UserCheck,
  ExternalLink,
  MessageCircle,
  ShoppingCart,
  RefreshCw,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Save,
  Tag,
  Compass,
} from "lucide-react";
import {
  SessionItem,
  TimelineResponse,
  TimelineEvent,
  LeadStatus,
  LeadCrmRecord,
} from "../types/customerJourney.types";
import {
  formatTimeAgo,
  formatTimeOnly,
  cleanPhone,
  maskPhone,
  maskEmail,
  getDisplayName,
  getEventBadge,
  getLeadCrm,
  saveLeadCrm,
  getSourceBadge,
} from "../utils/customerJourneyUtils";

interface CustomerJourneyTimelineDrawerProps {
  selectedSession: SessionItem;
  timelineLoading: boolean;
  timelineData: TimelineResponse | null;
  onClose: () => void;
  isUnmasked: boolean;
  onToggleUnmask: () => void;
}

type TimelineFilterTab = "all" | "cart" | "products" | "searches" | "pages";

export const CustomerJourneyTimelineDrawer: React.FC<CustomerJourneyTimelineDrawerProps> = ({
  selectedSession,
  timelineLoading,
  timelineData,
  onClose,
  isUnmasked,
  onToggleUnmask,
}) => {
  // ESC key listener to close drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // Drawer filtering & search
  const [timelineFilter, setTimelineFilter] = useState<TimelineFilterTab>("all");
  const [timelineSearch, setTimelineSearch] = useState("");

  // CRM State
  const crmKey = selectedSession.userId || selectedSession.sessionId;
  const [leadStatus, setLeadStatus] = useState<LeadStatus>("new");
  const [leadNote, setLeadNote] = useState("");
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [isSavingCrm, setIsSavingCrm] = useState(false);

  useEffect(() => {
    if (crmKey) {
      const existing = getLeadCrm(crmKey);
      if (existing) {
        setLeadStatus(existing.status);
        setLeadNote(existing.note);
        setSavedAt(existing.updatedAt);
      } else {
        setLeadStatus("new");
        setLeadNote("");
        setSavedAt(null);
      }
    }
  }, [crmKey]);

  const handleSaveCrm = () => {
    if (!crmKey) return;
    setIsSavingCrm(true);
    const now = new Date().toISOString();
    const record: LeadCrmRecord = {
      status: leadStatus,
      note: leadNote,
      updatedAt: now,
    };
    saveLeadCrm(crmKey, record);
    setSavedAt(now);
    setTimeout(() => setIsSavingCrm(false), 300);
  };

  // Resolve best user identity
  const drawerPhone = timelineData?.userProfile?.phone || selectedSession.userPhone;
  const drawerEmail = timelineData?.userProfile?.email || selectedSession.userEmail;
  const rawDrawerName = timelineData?.userProfile?.name || selectedSession.userName;
  const isDrawerNameValid =
    rawDrawerName &&
    typeof rawDrawerName === "string" &&
    rawDrawerName !== "Guest Visitor" &&
    !rawDrawerName.startsWith("Loading");

  const displayName = isDrawerNameValid
    ? rawDrawerName
    : drawerPhone
    ? `Buyer (${String(drawerPhone).slice(-4)})`
    : selectedSession.userId
    ? "Registered Customer"
    : "Guest Visitor";

  const drawerRole =
    timelineData?.userProfile?.role ||
    selectedSession.userRole ||
    (drawerPhone ? "lead" : "guest");

  const cPhone = cleanPhone(drawerPhone);
  const displayPhone = maskPhone(drawerPhone, isUnmasked);
  const displayEmail = maskEmail(drawerEmail, isUnmasked);

  // Cart information
  const cartItems = timelineData?.summary?.activeCartItems || [];
  const cartTotalValue = timelineData?.summary?.cartTotalValue || 0;
  const firstCartItemName = cartItems[0]?.name || "items in your cart";

  // WhatsApp cart recovery link
  const recoveryWhatsAppText = encodeURIComponent(
    `Hello ${displayName}, we noticed you showed interest in ${firstCartItemName} on Optima Connect. Would you like assistance with special business pricing or placing this order?`
  );

  // Filtered timeline events
  const filteredEvents = useMemo(() => {
    const events = timelineData?.events || [];
    return events.filter((e) => {
      // Tab filter
      if (timelineFilter === "cart") {
        if (!["addToCart", "removeFromCart", "checkout", "purchase"].includes(e.eventType))
          return false;
      } else if (timelineFilter === "products") {
        if (e.eventType !== "productClick") return false;
      } else if (timelineFilter === "searches") {
        if (e.eventType !== "search") return false;
      } else if (timelineFilter === "pages") {
        if (e.eventType !== "pageView") return false;
      }

      // Search query filter
      if (!timelineSearch.trim()) return true;
      const q = timelineSearch.toLowerCase();
      const meta = e.metadata || {};
      const url = (e.pageUrl || "").toLowerCase();
      const type = (e.eventType || "").toLowerCase();
      const pName = (meta.productName || meta.name || "").toLowerCase();
      const sTerm = (meta.searchTerm || "").toLowerCase();

      return url.includes(q) || type.includes(q) || pName.includes(q) || sTerm.includes(q);
    });
  }, [timelineData, timelineFilter, timelineSearch]);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/40 backdrop-blur-2xs flex justify-end animate-in fade-in duration-200">
      {/* Background click closes modal */}
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative w-full max-w-2xl lg:max-w-3xl xl:max-w-4xl bg-white h-full shadow-2xl flex flex-col justify-between animate-in slide-in-from-right duration-300">
        {/* Drawer Header */}
        <div className="p-4 sm:p-5 border-b border-gray-200 bg-gray-50/80 flex items-start justify-between">
          <div className="flex-1 min-w-0 pr-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-lg font-bold text-gray-900 truncate">{displayName}</h2>
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${
                  drawerRole === "lead"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : selectedSession.userId
                    ? "bg-blue-50 text-blue-700 border-blue-200"
                    : "bg-gray-100 text-gray-700 border-gray-200"
                }`}
              >
                {drawerRole === "lead"
                  ? "Verified Lead"
                  : selectedSession.userId
                  ? "Customer"
                  : "Guest"}
              </span>

              {selectedSession.isAbandoned && (
                <span className="text-xs px-2 py-0.5 rounded-full font-semibold bg-amber-100 text-amber-800 border border-amber-300 animate-pulse">
                  Cart Abandoned
                </span>
              )}

              {/* CRM Status Tag */}
              {savedAt && (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 font-semibold capitalize">
                  CRM: {leadStatus}
                </span>
              )}
            </div>

            {/* Contact Information Subline */}
            <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-600 flex-wrap">
              {drawerPhone && (
                <span className="flex items-center gap-1 font-semibold text-emerald-700">
                  <Phone className="w-3.5 h-3.5 text-emerald-600" />
                  {displayPhone}
                </span>
              )}
              {drawerEmail && (
                <span className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-gray-400" />
                  {displayEmail}
                </span>
              )}
              <span className="font-mono text-[11px] text-gray-400">
                Session: {(selectedSession.sessionId || "").slice(0, 16)}...
              </span>
            </div>

            {/* Direct Action Toolbar */}
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              {cPhone && (
                <a
                  href={`tel:${cPhone}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 rounded-lg transition"
                  title="Direct phone call"
                >
                  <PhoneCall className="w-3.5 h-3.5" /> Call Buyer
                </a>
              )}
              {cPhone && (
                <a
                  href={`https://wa.me/${cPhone}?text=${recoveryWhatsAppText}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition"
                  title="Chat on WhatsApp"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-600" /> WhatsApp
                </a>
              )}
              {drawerEmail && (
                <a
                  href={`mailto:${drawerEmail}?subject=${encodeURIComponent("Assistance with your Optima Connect journey")}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200 rounded-lg transition"
                  title="Send email"
                >
                  <Mail className="w-3.5 h-3.5" /> Email
                </a>
              )}
              {selectedSession.userId && (
                <a
                  href={`/dashboard/admin/users?search=${encodeURIComponent(drawerEmail || displayName)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-orange-50 text-[#F6550C] hover:bg-orange-100 border border-orange-200 rounded-lg transition"
                  title="View user details in Admin Users"
                >
                  <UserCheck className="w-3.5 h-3.5" /> View User Profile <ExternalLink className="w-2.5 h-2.5" />
                </a>
              )}
              <button
                onClick={onToggleUnmask}
                className="text-[11px] text-gray-500 hover:text-gray-700 underline ml-auto"
              >
                {isUnmasked ? "Mask Numbers" : "Reveal Numbers"}
              </button>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-200 rounded-lg transition cursor-pointer"
            aria-label="Close Drawer (Esc)"
            title="Press Esc to close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* CRM Follow-up & Status Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 shadow-2xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#F6550C]" /> Lead Follow-Up Status (CRM)
              </span>
              {savedAt && (
                <span className="text-[10px] text-slate-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Updated {formatTimeAgo(savedAt)}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="sm:col-span-1">
                <label className="text-[11px] font-medium text-slate-600 block mb-1">Status:</label>
                <select
                  value={leadStatus}
                  onChange={(e) => setLeadStatus(e.target.value as LeadStatus)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-1 focus:ring-[#F6550C]"
                >
                  <option value="new">New Lead</option>
                  <option value="contacted">📞 Contacted</option>
                  <option value="quoted">📄 Quotation Sent</option>
                  <option value="converted">🎉 Converted (Deal Closed)</option>
                  <option value="lost">❌ Not Interested</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="text-[11px] font-medium text-slate-600 block mb-1">Sales Note:</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="e.g. Buyer asked for 5% discount on 200 pcs..."
                    value={leadNote}
                    onChange={(e) => setLeadNote(e.target.value)}
                    className="flex-1 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#F6550C]"
                  />
                  <button
                    onClick={handleSaveCrm}
                    disabled={isSavingCrm}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#F6550C] hover:bg-[#e04a08] text-white rounded-lg transition disabled:opacity-50 cursor-pointer shadow-2xs"
                  >
                    <Save className="w-3 h-3" />
                    <span>{isSavingCrm ? "Saved" : "Save"}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Traffic Origin & Acquisition Card */}
          {(() => {
            const traffic = timelineData?.summary?.trafficSource || selectedSession.trafficSource;
            const landing = timelineData?.summary?.landingPage || selectedSession.landingPageUrl;
            if (!traffic && !landing) return null;
            const src = getSourceBadge(traffic?.channel, traffic?.label);

            return (
              <div className="bg-blue-50/50 border border-blue-200/80 rounded-xl p-3.5 shadow-2xs text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gray-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-blue-600" /> Traffic Origin & Acquisition
                  </span>
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${src.bg}`}>
                    {src.icon}
                    <span>{src.label}</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-gray-700 pt-1">
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase font-semibold">Incoming Referrer:</span>
                    <span className="font-mono text-gray-900 truncate block" title={traffic?.referrer || "Direct visit / no referrer"}>
                      {traffic?.referrer || "Direct navigation (typed URL / bookmarks / WhatsApp)"}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase font-semibold">First Landing Page:</span>
                    <span className="font-mono text-blue-700 truncate block" title={landing || "/"}>
                      {landing || "/"}
                    </span>
                  </div>
                </div>

                {traffic?.channel === "google" && (
                  <p className="text-[11px] text-blue-800 bg-blue-100/60 p-2 rounded-lg mt-1">
                    🔍 <strong>Google Search Visitor:</strong> This buyer searched on Google and clicked through to Optima Connect (matches Google Search Console organic click).
                  </p>
                )}
                {traffic?.channel === "direct" && (
                  <p className="text-[11px] text-emerald-800 bg-emerald-100/60 p-2 rounded-lg mt-1">
                    📲 <strong>Direct / WhatsApp Visitor:</strong> This visitor opened a shared link (e.g., from WhatsApp chat or group), used a bookmark, or typed the URL directly.
                  </p>
                )}
                {traffic?.channel === "ai" && (
                  <p className="text-[11px] text-purple-800 bg-purple-100/60 p-2 rounded-lg mt-1">
                    🤖 <strong>AI Assistant Recommendation:</strong> This visitor clicked a tool citation link recommended by ChatGPT / AI assistant.
                  </p>
                )}
              </div>
            );
          })()}

          {timelineLoading ? (
            <div className="py-20 text-center text-gray-400">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#F6550C] mb-2" />
              <p className="text-sm font-medium">Assembling live customer journey timeline...</p>
            </div>
          ) : timelineData ? (
            <>
              {/* Cart Overview Card */}
              {cartItems.length > 0 && (
                <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl p-4 shadow-2xs">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <ShoppingCart className="w-4 h-4 text-emerald-700" />
                      <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                        Current Cart Contents ({cartItems.length} items)
                      </h3>
                    </div>
                    <span className="text-sm font-bold text-emerald-800">
                      Total: ₹{cartTotalValue.toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className="space-y-1.5 mt-2">
                    {cartItems.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-xs bg-white/80 p-2 rounded-lg border border-emerald-100"
                      >
                        <div className="flex items-center gap-2 truncate max-w-[280px]">
                          {item.image && (
                            <img
                              src={item.image}
                              alt=""
                              className="w-6 h-6 rounded object-cover flex-shrink-0"
                            />
                          )}
                          <span className="font-medium text-gray-800 truncate">{item.name || "Item"}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-gray-500">Qty: {item.quantity || 1}</span>
                          <span className="font-semibold text-gray-900">
                            ₹{((item.price || 0) * (item.quantity || 1)).toLocaleString("en-IN")}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {cPhone && (
                    <div className="mt-3 pt-3 border-t border-emerald-200/60 flex items-center justify-between">
                      <span className="text-xs text-emerald-800">Directly recover this cart:</span>
                      <a
                        href={`https://wa.me/${cPhone}?text=${recoveryWhatsAppText}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition shadow-2xs"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        1-Click Cart Recovery WhatsApp
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* Journey Summary Metrics */}
              <div className="grid grid-cols-4 gap-2 text-center text-xs bg-gray-50 rounded-xl p-3 border border-gray-200">
                <div>
                  <p className="text-gray-400 text-[10px]">Total Steps</p>
                  <p className="font-bold text-gray-800">{timelineData.summary?.totalEvents || 0}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-[10px]">Pages Visited</p>
                  <p className="font-bold text-gray-800">{timelineData.summary?.pagesVisitedCount || 0}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-[10px]">Products Viewed</p>
                  <p className="font-bold text-gray-800">{timelineData.summary?.productsViewedCount || 0}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-[10px]">Searches</p>
                  <p className="font-bold text-gray-800">{timelineData.summary?.searchesCount || 0}</p>
                </div>
              </div>

              {/* Timeline Header & Filters */}
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 mb-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-600">
                    Action Timeline ({filteredEvents.length} of {timelineData.events.length} events)
                  </h3>

                  {/* Search within Timeline */}
                  <div className="relative w-full sm:w-48">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Filter timeline..."
                      value={timelineSearch}
                      onChange={(e) => setTimelineSearch(e.target.value)}
                      className="w-full pl-8 pr-2 py-1 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#F6550C] bg-white"
                    />
                  </div>
                </div>

                {/* Category Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 mb-4 text-xs">
                  {[
                    { id: "all", label: "All" },
                    { id: "cart", label: "🛒 Cart & Orders" },
                    { id: "products", label: "📦 Products" },
                    { id: "searches", label: "🔍 Searches" },
                    { id: "pages", label: "🌐 Pages" },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setTimelineFilter(tab.id as TimelineFilterTab)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition cursor-pointer ${
                        timelineFilter === tab.id
                          ? "bg-gray-900 text-white font-semibold"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Chronological Vertical Events */}
                {filteredEvents.length === 0 ? (
                  <div className="py-12 text-center text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                    <p className="text-xs">No events matched the selected filter.</p>
                  </div>
                ) : (
                  <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-200">
                    {filteredEvents.map((event, index) => {
                      const badge = getEventBadge(event.eventType);
                      const meta = event.metadata || {};

                      return (
                        <div key={event._id || index} className="relative group">
                          {/* Dot on timeline */}
                          <span className="absolute -left-6 top-1.5 w-5 h-5 rounded-full bg-white border-2 border-[#F6550C] flex items-center justify-center shadow-2xs">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#F6550C]" />
                          </span>

                          {/* Event Card */}
                          <div className="bg-white rounded-xl border border-gray-200 p-3 shadow-2xs hover:border-gray-300 transition">
                            <div className="flex items-center justify-between mb-1.5">
                              <span
                                className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-0.5 rounded-full font-medium border ${badge.bg}`}
                              >
                                {badge.icon}
                                {badge.label}
                              </span>
                              <span className="text-[11px] font-mono text-gray-400">
                                {formatTimeOnly(event.createdAt)} ({formatTimeAgo(event.createdAt)})
                              </span>
                            </div>

                            {/* Details based on event type */}
                            {event.eventType === "pageView" && (
                              <div className="text-xs space-y-1">
                                <p className="font-mono text-gray-800 font-semibold break-all">
                                  {event.pageUrl || "/"}
                                </p>
                                {meta.previousPageDurationSec && (
                                  <p className="text-[11px] text-gray-500">
                                    ⏱️ Stayed on previous page for: <strong>{meta.previousPageDurationSec}s</strong>
                                  </p>
                                )}
                                {meta.fromPath && (
                                  <p className="text-[11px] text-gray-400">Came from: {meta.fromPath}</p>
                                )}
                              </div>
                            )}

                            {event.eventType === "productClick" && (
                              <div className="text-xs space-y-1 bg-purple-50/50 p-2.5 rounded-lg border border-purple-100 flex items-start gap-3">
                                {meta.image && (
                                  <img
                                    src={meta.image}
                                    alt=""
                                    className="w-10 h-10 rounded-md object-cover border border-purple-200 flex-shrink-0"
                                  />
                                )}
                                <div className="flex-1 min-w-0">
                                  <p className="font-semibold text-purple-900 truncate">
                                    {meta.productName || "Product"}
                                  </p>
                                  <div className="flex items-center gap-3 text-gray-600 text-[11px] flex-wrap mt-0.5">
                                    {meta.price && <span className="font-bold text-gray-900">₹{meta.price}</span>}
                                    {meta.category && <span>Category: {meta.category}</span>}
                                    {meta.brand && <span>Brand: {meta.brand}</span>}
                                  </div>
                                </div>
                              </div>
                            )}

                            {event.eventType === "addToCart" && (
                              <div className="text-xs space-y-1 bg-emerald-50/60 p-2.5 rounded-lg border border-emerald-100 flex items-start gap-3">
                                {meta.image && (
                                  <img
                                    src={meta.image}
                                    alt=""
                                    className="w-10 h-10 rounded-md object-cover border border-emerald-200 flex-shrink-0"
                                  />
                                )}
                                <div className="flex-1 min-w-0">
                                  <p className="font-bold text-emerald-900 truncate">
                                    🛒 Added: {meta.productName || "Product"}
                                  </p>
                                  <div className="flex items-center gap-3 text-emerald-800 text-[11px] flex-wrap mt-0.5">
                                    <span>Quantity: <strong>{meta.quantity || 1}</strong></span>
                                    {meta.price && <span>Price: ₹{meta.price}</span>}
                                    {meta.color && <span>Color: {meta.color}</span>}
                                    {meta.size && <span>Size: {meta.size}</span>}
                                  </div>
                                </div>
                              </div>
                            )}

                            {event.eventType === "removeFromCart" && (
                              <div className="text-xs space-y-1 bg-rose-50/60 p-2.5 rounded-lg border border-rose-100">
                                <p className="font-semibold text-rose-900">
                                  🗑️ Removed from cart: {meta.productName || "Product"}
                                </p>
                                {meta.remainingCartItems !== undefined && (
                                  <p className="text-[11px] text-rose-700">
                                    Remaining in cart: {meta.remainingCartItems} items
                                  </p>
                                )}
                              </div>
                            )}

                            {event.eventType === "search" && (
                              <div className="text-xs bg-indigo-50/60 p-2.5 rounded-lg border border-indigo-100">
                                <p className="text-indigo-900 font-medium">
                                  🔍 Searched: <strong className="font-bold">"{meta.searchTerm}"</strong>
                                </p>
                                {meta.resultCount !== undefined && (
                                  <p className="text-[11px] text-indigo-700 mt-0.5">
                                    Found {meta.resultCount} results
                                  </p>
                                )}
                              </div>
                            )}

                            {event.eventType === "checkout" && (
                              <div className="text-xs bg-amber-50/60 p-2.5 rounded-lg border border-amber-200">
                                <p className="font-bold text-amber-900">
                                  💳 Initiated Checkout (Order Value: ₹{meta.totalAmount || 0})
                                </p>
                                <p className="text-[11px] text-amber-800 mt-0.5">
                                  Items in checkout: {meta.itemCount || 0}
                                </p>
                              </div>
                            )}

                            {event.eventType === "purchase" && (
                              <div className="text-xs bg-emerald-50/90 p-3 rounded-lg border border-emerald-300 shadow-2xs">
                                <div className="flex items-center justify-between">
                                  <p className="font-bold text-emerald-950 flex items-center gap-1.5">
                                    🎉 Order Placed Successfully #{meta.orderId ? String(meta.orderId).slice(-6).toUpperCase() : ""}
                                  </p>
                                  {meta.grandTotal && (
                                    <span className="font-extrabold text-emerald-800 text-sm">
                                      ₹{Number(meta.grandTotal).toLocaleString("en-IN")}
                                    </span>
                                  )}
                                </div>
                                {meta.paymentMethod && (
                                  <p className="text-[11px] text-emerald-800 mt-1">
                                    Payment Method: <strong className="capitalize">{meta.paymentMethod}</strong>
                                  </p>
                                )}
                                {meta.orderId && (
                                  <a
                                    href={`/dashboard/admin/orders/${meta.orderId}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="mt-2 inline-flex items-center gap-1 text-[11px] text-emerald-700 font-semibold hover:underline"
                                  >
                                    View Order in Admin <ExternalLink className="w-2.5 h-2.5" />
                                  </a>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="py-20 text-center text-gray-400">
              <p className="text-sm">No timeline events found for this session.</p>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="p-4 border-t border-gray-200 bg-gray-50 flex items-center justify-between text-xs text-gray-500">
          <span>Telemetry stored securely in MongoDB • Press Esc to close</span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium rounded-lg transition cursor-pointer"
          >
            Close Drawer
          </button>
        </div>
      </div>
    </div>
  );
};
