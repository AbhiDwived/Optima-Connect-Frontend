import React from "react";
import {
  Phone,
  PhoneCall,
  Mail,
  ArrowRight,
  Smartphone,
  Laptop,
  CheckCircle2,
  AlertTriangle,
  ShoppingCart,
  MessageCircle,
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

interface CustomerJourneyTableProps {
  sessions: SessionItem[];
  onSelectSession: (session: SessionItem) => void;
  isUnmasked: boolean;
  groupByDay?: boolean;
}

export const CustomerJourneyTable: React.FC<CustomerJourneyTableProps> = ({
  sessions,
  onSelectSession,
  isUnmasked,
  groupByDay = true,
}) => {
  const dayGroups = groupByDay ? groupSessionsByDay(sessions) : [];

  const renderSessionRow = (session: SessionItem, sIdx: number) => {
    const lastTime = session.lastActiveAt ? new Date(session.lastActiveAt).getTime() : 0;
    const isLiveNow = !isNaN(lastTime) && lastTime > 0 && Date.now() - lastTime < 45 * 1000;
    const badge = getEventBadge(session.lastEventType);
    const displayName = getDisplayName(session);
    const initials = displayName.slice(0, 2).toUpperCase() || "GV";
    const sid = session.sessionId || `session_${sIdx}`;
    const cPhone = cleanPhone(session.userPhone);
    const displayPhone = maskPhone(session.userPhone, isUnmasked);
    const displayEmail = maskEmail(session.userEmail, isUnmasked);

    const roleBadge =
      session.userRole === "lead" || (!session.userId && session.userPhone)
        ? { label: "Verified Lead", class: "bg-emerald-50 text-emerald-700 border-emerald-200 font-semibold" }
        : session.userId
        ? { label: "Customer", class: "bg-blue-50 text-blue-700 border-blue-200 font-medium" }
        : { label: "Guest", class: "bg-gray-100 text-gray-600 border-gray-200" };

    return (
      <tr
        key={sid}
        onClick={() => onSelectSession(session)}
        className="hover:bg-orange-50/40 cursor-pointer transition-colors group"
      >
        {/* Visitor / Identity */}
        <td className="py-3 px-4">
          <div className="flex items-center gap-2.5">
            <div className="relative flex-shrink-0">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-orange-400 to-[#F6550C] text-white font-bold flex items-center justify-center text-xs shadow-2xs">
                {initials}
              </div>
              {isLiveNow && (
                <span
                  className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white animate-pulse"
                  title="Active right now"
                />
              )}
            </div>
            <div className="min-w-0 max-w-[180px]">
              <p className="font-bold text-gray-900 truncate text-xs group-hover:text-[#F6550C] transition-colors">
                {displayName}
              </p>
              <p className="text-[10px] text-gray-400 font-mono truncate" title={sid}>
                {sid.slice(0, 16)}...
              </p>
            </div>
          </div>
        </td>

        {/* Contact Info */}
        <td className="py-3 px-4">
          <div className="space-y-0.5 min-w-[180px] max-w-[230px]">
            {session.userPhone ? (
              <div className="flex items-center gap-1.5">
                <a
                  href={cPhone ? `tel:${cPhone}` : "#"}
                  onClick={(e) => e.stopPropagation()}
                  className="font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 text-xs transition"
                  title="Click to direct call"
                >
                  <Phone className="w-3 h-3 text-emerald-600 flex-shrink-0" />
                  <span>{displayPhone}</span>
                </a>
                <div className="flex items-center gap-1">
                  {cPhone && (
                    <a
                      href={`tel:${cPhone}`}
                      onClick={(e) => e.stopPropagation()}
                      className="p-1 rounded bg-blue-50 text-blue-600 hover:bg-blue-100 transition"
                      title={`Call ${displayPhone}`}
                    >
                      <PhoneCall className="w-3 h-3" />
                    </a>
                  )}
                  {cPhone && (
                    <a
                      href={`https://wa.me/${cPhone}?text=${encodeURIComponent(
                        `Hello ${displayName}, we noticed your interest on Optima Connect. How can we assist you today?`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="p-1 rounded bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition"
                      title="WhatsApp chat"
                    >
                      <MessageCircle className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <span className="text-[11px] text-gray-400 italic" title="Guest visitor browsing catalog without submitting a contact form yet">
                Guest (No form submitted)
              </span>
            )}
            {session.userEmail ? (
              <a
                href={`mailto:${session.userEmail}`}
                onClick={(e) => e.stopPropagation()}
                className="text-[11px] text-gray-500 hover:text-gray-700 truncate block flex items-center gap-1 transition"
                title={session.userEmail}
              >
                <Mail className="w-3 h-3 text-gray-400 flex-shrink-0" />
                <span className="truncate">{displayEmail}</span>
              </a>
            ) : null}
          </div>
        </td>

        {/* Type Badge */}
        <td className="py-3 px-4 whitespace-nowrap">
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] border ${roleBadge.class}`}>
            {roleBadge.label}
          </span>
        </td>

        {/* Traffic Source Channel */}
        <td className="py-3 px-4 whitespace-nowrap">
          {(() => {
            const src = getSourceBadge(session.trafficSource?.channel, session.trafficSource?.label);
            return (
              <div className="space-y-0.5 max-w-[160px]">
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] border font-medium ${src.bg}`}>
                  {src.icon}
                  <span className="truncate">{src.label}</span>
                </span>
                {session.landingPageUrl && (
                  <p className="text-[10px] text-gray-400 font-mono truncate" title={`Landed on: ${session.landingPageUrl}`}>
                    ↳ {session.landingPageUrl}
                  </p>
                )}
              </div>
            );
          })()}
        </td>

        {/* Latest Stage */}
        <td className="py-3 px-4 max-w-[200px]">
          <span className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border ${badge.bg}`}>
            {badge.icon}
            <span className="truncate">{badge.label}</span>
          </span>
          {session.lastPageUrl && (
            <p className="text-[10px] text-gray-400 font-mono truncate mt-0.5" title={session.lastPageUrl}>
              {session.lastPageUrl}
            </p>
          )}
        </td>

        {/* Cart Status */}
        <td className="py-3 px-4 whitespace-nowrap">
          {session.hasCheckout ? (
            <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-medium bg-blue-50 text-blue-700 border border-blue-200">
              <CheckCircle2 className="w-3 h-3 text-blue-600" /> Ordered
            </span>
          ) : session.isAbandoned ? (
            <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-semibold bg-amber-50 text-amber-800 border border-amber-300">
              <AlertTriangle className="w-3 h-3 text-amber-600" /> Abandoned
            </span>
          ) : session.hasCart ? (
            <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
              <ShoppingCart className="w-3 h-3 text-emerald-600" /> In Cart
            </span>
          ) : (
            <span className="text-[11px] text-gray-400">Browsing</span>
          )}
        </td>

        {/* Device */}
        <td className="py-3 px-4 whitespace-nowrap">
          <span className="inline-flex items-center gap-1 text-[11px] text-gray-600">
            {session.deviceType === "mobile" ? (
              <Smartphone className="w-3 h-3 text-slate-500" />
            ) : (
              <Laptop className="w-3 h-3 text-slate-500" />
            )}
            <span className="capitalize">{session.deviceType || "Desktop"}</span>
            <span className="text-gray-400">({session.browser || "Web"})</span>
          </span>
        </td>

        {/* Steps */}
        <td className="py-3 px-4 text-center whitespace-nowrap">
          <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 font-bold text-xs">
            {session.totalEvents || 0}
          </span>
        </td>

        {/* Last Active */}
        <td className="py-3 px-4 whitespace-nowrap">
          <div className="font-medium text-gray-800 text-xs">
            {formatTimeAgo(session.lastActiveAt)}
          </div>
          <div className="text-[10px] text-gray-400">
            {formatTimeOnly(session.lastActiveAt)}
          </div>
        </td>

        {/* Action */}
        <td className="py-3 px-4 text-right whitespace-nowrap">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onSelectSession(session);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#F6550C] hover:bg-[#d44304] rounded-lg transition shadow-2xs cursor-pointer"
          >
            <span>Journey</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </td>
      </tr>
    );
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-gray-50/80 border-b border-gray-200 text-gray-500 uppercase tracking-wider text-[11px] font-semibold">
              <th className="py-3 px-4">Visitor / Identity</th>
              <th className="py-3 px-4">Contact (Phone & Email)</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Traffic Source</th>
              <th className="py-3 px-4">Latest Stage</th>
              <th className="py-3 px-4">Cart Status</th>
              <th className="py-3 px-4">Device</th>
              <th className="py-3 px-4 text-center">Steps</th>
              <th className="py-3 px-4">Last Active</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {groupByDay
              ? dayGroups.map((group) => {
                  const header = formatDayHeader(group.dateKey);
                  return (
                    <React.Fragment key={group.dateKey}>
                      {/* Day Divider Row */}
                      <tr className="bg-gradient-to-r from-orange-50/90 via-amber-50/50 to-gray-50/80 border-y border-orange-200/70">
                        <td colSpan={10} className="py-2.5 px-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Calendar className="w-4 h-4 text-[#F6550C]" />
                              <span className="font-bold text-gray-900 text-xs tracking-tight">
                                {header.label}
                              </span>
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
                              <span className="text-gray-400 text-[10px]">
                                {group.totalEvents} actions
                              </span>
                            </div>
                          </div>
                        </td>
                      </tr>
                      {/* Sessions for this Day */}
                      {group.sessions.map((session, sIdx) => renderSessionRow(session, sIdx))}
                    </React.Fragment>
                  );
                })
              : sessions.map((session, sIdx) => renderSessionRow(session, sIdx))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
