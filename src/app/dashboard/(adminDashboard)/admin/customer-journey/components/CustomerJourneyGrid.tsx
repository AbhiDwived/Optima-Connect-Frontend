import React from "react";
import {
  Phone,
  PhoneCall,
  Mail,
  ArrowRight,
  Smartphone,
  Laptop,
  AlertTriangle,
  ShoppingCart,
  MessageCircle,
  ExternalLink,
  Calendar,
} from "lucide-react";
import { SessionItem } from "../types/customerJourney.types";
import {
  formatTimeAgo,
  formatTimeOnly,
  cleanPhone,
  maskPhone,
  maskEmail,
  getDisplayName,
  getEventBadge,
  groupSessionsByDay,
  formatDayHeader,
  getSourceBadge,
} from "../utils/customerJourneyUtils";

interface CustomerJourneyGridProps {
  sessions: SessionItem[];
  onSelectSession: (session: SessionItem) => void;
  isUnmasked: boolean;
  groupByDay?: boolean;
}

export const CustomerJourneyGrid: React.FC<CustomerJourneyGridProps> = ({
  sessions,
  onSelectSession,
  isUnmasked,
  groupByDay = true,
}) => {
  const dayGroups = groupByDay ? groupSessionsByDay(sessions) : [];

  const renderCard = (session: SessionItem, sIdx: number) => {
    const lastTime = session.lastActiveAt ? new Date(session.lastActiveAt).getTime() : 0;
    const isLiveNow = !isNaN(lastTime) && lastTime > 0 && Date.now() - lastTime < 45 * 1000;
    const badge = getEventBadge(session.lastEventType);
    const displayName = getDisplayName(session);
    const initials = displayName.slice(0, 2).toUpperCase() || "GV";
    const prods = Array.isArray(session.productsViewed) ? session.productsViewed : [];
    const sid = session.sessionId || `session_${sIdx}`;
    const cPhone = cleanPhone(session.userPhone);
    const displayPhone = maskPhone(session.userPhone, isUnmasked);
    const displayEmail = maskEmail(session.userEmail, isUnmasked);

    const roleBadge =
      session.userRole === "lead" || (!session.userId && session.userPhone)
        ? { label: "Lead", class: "bg-emerald-50 text-emerald-700 border-emerald-200 font-semibold" }
        : session.userId
        ? { label: "Customer", class: "bg-blue-50 text-blue-700 border-blue-200 font-medium" }
        : { label: "Guest", class: "bg-gray-100 text-gray-600 border-gray-200" };

    return (
      <div
        key={sid}
        onClick={() => onSelectSession(session)}
        className="bg-white rounded-xl border border-gray-200 hover:border-orange-300 transition-all p-4 shadow-2xs hover:shadow-md flex flex-col justify-between cursor-pointer group"
      >
        <div>
          {/* Visitor Identity Header */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative flex-shrink-0">
                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-orange-400 to-[#F6550C] text-white font-bold flex items-center justify-center text-xs shadow-2xs">
                  {initials}
                </div>
                {isLiveNow && (
                  <span
                    className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white animate-pulse"
                    title="Active right now"
                  />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="text-xs font-bold text-gray-900 truncate max-w-[130px] group-hover:text-[#F6550C] transition-colors">
                    {displayName}
                  </p>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded font-medium border ${roleBadge.class}`}>
                    {roleBadge.label}
                  </span>
                </div>

                {session.userPhone ? (
                  <p className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1 truncate max-w-[170px] mt-0.5">
                    <Phone className="w-3 h-3 text-emerald-600 flex-shrink-0" />
                    <span>{displayPhone}</span>
                  </p>
                ) : session.userEmail ? (
                  <p className="text-[11px] text-gray-500 truncate max-w-[170px] flex items-center gap-1 mt-0.5">
                    <Mail className="w-3 h-3 text-gray-400 flex-shrink-0" />
                    <span>{displayEmail}</span>
                  </p>
                ) : (
                  <p className="text-[10px] text-gray-400 font-mono truncate max-w-[170px] mt-0.5">
                    {sid.slice(0, 16)}...
                  </p>
                )}
              </div>
            </div>

            {/* Last Active Timestamp & Quick Dial */}
            <div className="text-right flex flex-col items-end flex-shrink-0">
              <span className="text-[10px] font-medium text-gray-500 block">
                {formatTimeAgo(session.lastActiveAt)}
              </span>
              <span className="text-[9px] text-gray-400">{formatTimeOnly(session.lastActiveAt)}</span>
              {cPhone && (
                <div className="flex items-center gap-1 mt-1.5">
                  <a
                    href={`tel:${cPhone}`}
                    onClick={(e) => e.stopPropagation()}
                    className="p-1 rounded bg-blue-50 text-blue-600 hover:bg-blue-100 transition"
                    title={`Direct call ${displayPhone}`}
                  >
                    <PhoneCall className="w-3 h-3" />
                  </a>
                  <a
                    href={`https://wa.me/${cPhone}?text=${encodeURIComponent(
                      `Hello ${displayName}, we noticed your interest on Optima Connect. How can we assist you today?`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="p-1 rounded bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition"
                    title="Chat on WhatsApp"
                  >
                    <MessageCircle className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Current Status Pill & Device */}
          <div className="mt-3 flex items-center gap-1.5 flex-wrap">
            {session.trafficSource && (
              <span
                className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full border font-medium ${
                  getSourceBadge(session.trafficSource.channel, session.trafficSource.label).bg
                }`}
                title={`Traffic Channel: ${session.trafficSource.label} ${
                  session.trafficSource.referrer ? `(${session.trafficSource.referrer})` : ""
                }`}
              >
                {getSourceBadge(session.trafficSource.channel, session.trafficSource.label).icon}
                <span>{session.trafficSource.label}</span>
              </span>
            )}

            <span className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border ${badge.bg}`}>
              {badge.icon}
              {badge.label}
            </span>

            <span
              className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200"
              title={`Device: ${session.deviceType || "desktop"}, Browser: ${session.browser || "Web"}`}
            >
              {session.deviceType === "mobile" ? (
                <Smartphone className="w-3 h-3 text-slate-600" />
              ) : (
                <Laptop className="w-3 h-3 text-slate-600" />
              )}
              <span className="capitalize">{session.deviceType || "Desktop"}</span>
            </span>

            {session.hasCart && (
              <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ShoppingCart className="w-3 h-3" />
                In Cart
              </span>
            )}

            {session.isAbandoned && (
              <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-semibold animate-pulse">
                <AlertTriangle className="w-3 h-3" />
                Cart Abandoned
              </span>
            )}
          </div>

          {/* Last Visited Page */}
          <div className="mt-3 bg-gray-50 rounded-lg p-2.5 border border-gray-100 text-xs">
            <div className="flex items-center justify-between text-gray-500 mb-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider">Current Page</span>
              <a
                href={session.lastPageUrl || "/"}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-[#F6550C] hover:underline inline-flex items-center gap-0.5 text-[10px]"
              >
                Open <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>
            <p className="font-mono text-[11px] text-gray-800 truncate" title={session.lastPageUrl}>
              {session.lastPageUrl || "/"}
            </p>
          </div>

          {/* Products Inspected Preview */}
          {prods.length > 0 && (
            <div className="mt-2.5">
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">
                Products Viewed ({prods.length})
              </p>
              <div className="flex flex-wrap gap-1">
                {prods.slice(0, 3).map((prod, idx) => {
                  const pName = typeof prod === "string" ? prod : prod?.name || "Product";
                  const pImage = typeof prod === "object" ? prod?.image : null;
                  return (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 text-[10px] bg-purple-50 text-purple-700 border border-purple-100 px-2 py-0.5 rounded truncate max-w-[190px]"
                      title={pName}
                    >
                      {pImage && (
                        <img
                          src={pImage}
                          alt=""
                          className="w-3.5 h-3.5 rounded object-cover flex-shrink-0"
                        />
                      )}
                      <span className="truncate">{pName}</span>
                    </span>
                  );
                })}
                {prods.length > 3 && (
                  <span className="text-[10px] text-gray-500 px-1 py-0.5">
                    +{prods.length - 3} more
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Card Footer Button */}
        <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
          <span className="text-[11px] text-gray-500">
            <strong>{session.totalEvents || 0}</strong> steps
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectSession(session);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F6550C] hover:text-[#d44304] transition cursor-pointer"
          >
            <span>Full Journey</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  };

  if (!groupByDay) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
        {sessions.map((session, sIdx) => renderCard(session, sIdx))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {dayGroups.map((group) => {
        const header = formatDayHeader(group.dateKey);
        return (
          <div key={group.dateKey} className="space-y-3">
            {/* Day Header Banner */}
            <div className="bg-gradient-to-r from-orange-50/90 via-amber-50/50 to-gray-50/80 border border-orange-200/80 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#F6550C]" />
                <h4 className="font-bold text-gray-900 text-xs tracking-tight">
                  {header.label}
                </h4>
                {header.isToday && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                    LIVE TODAY
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 text-[11px]">
                <span className="px-2 py-0.5 rounded-md bg-white border border-gray-200 text-gray-700 font-semibold shadow-2xs">
                  {group.totalSessions} {group.totalSessions === 1 ? "Session" : "Sessions"}
                </span>
                {group.leadsCount > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold shadow-2xs">
                    📞 {group.leadsCount} {group.leadsCount === 1 ? "Lead" : "Leads"}
                  </span>
                )}
                {group.cartCount > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-blue-700 font-semibold shadow-2xs">
                    🛒 {group.cartCount} in Cart
                  </span>
                )}
                {group.abandonedCount > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 font-semibold shadow-2xs">
                    ⚠️ {group.abandonedCount} Abandoned
                  </span>
                )}
              </div>
            </div>

            {/* Grid of cards for this day */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
              {group.sessions.map((session, sIdx) => renderCard(session, sIdx))}
            </div>
          </div>
        );
      })}
    </div>
  );
};
