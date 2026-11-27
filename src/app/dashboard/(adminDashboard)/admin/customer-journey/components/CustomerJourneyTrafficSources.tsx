import React from "react";
import {
  Compass,
  Search,
  Globe,
  Bot,
  Link as LinkIcon,
  Share2,
  Check,
  X,
  Info,
} from "lucide-react";
import { TrafficChannelType, JourneyOverallStats } from "../types/customerJourney.types";

interface CustomerJourneyTrafficSourcesProps {
  stats: JourneyOverallStats | null;
  selectedChannel: TrafficChannelType;
  onSelectChannel: (channel: TrafficChannelType) => void;
  dateLabel?: string;
}

export const CustomerJourneyTrafficSources: React.FC<CustomerJourneyTrafficSourcesProps> = ({
  stats,
  selectedChannel,
  onSelectChannel,
  dateLabel,
}) => {
  const sources = stats?.trafficSources || {
    google: 0,
    direct: 0,
    ai: 0,
    otherSearch: 0,
    referral: 0,
    social: 0,
  };

  const totalSessions = stats?.totalSessions || 0;

  const channels: {
    id: TrafficChannelType;
    title: string;
    count: number;
    badgeText: string;
    desc: string;
    icon: React.ReactNode;
    colorClasses: {
      active: string;
      inactive: string;
      iconBg: string;
      tagBg: string;
    };
  }[] = [
    {
      id: "all",
      title: "All Traffic Channels",
      count: totalSessions,
      badgeText: "100% Traffic",
      desc: "All visitor acquisition channels combined",
      icon: <Compass className="w-4 h-4 text-gray-700" />,
      colorClasses: {
        active: "border-orange-500 bg-orange-50/40 ring-2 ring-orange-200",
        inactive: "border-gray-200 bg-white hover:border-orange-300",
        iconBg: "bg-gray-100 text-gray-700",
        tagBg: "bg-gray-100 text-gray-700",
      },
    },
    {
      id: "google",
      title: "Google Search (Organic)",
      count: sources.google,
      badgeText: "Matches Search Console",
      desc: "Visitors clicking organic results on Google.com",
      icon: <Search className="w-4 h-4 text-blue-600" />,
      colorClasses: {
        active: "border-blue-500 bg-blue-50/50 ring-2 ring-blue-200",
        inactive: "border-gray-200 bg-white hover:border-blue-300",
        iconBg: "bg-blue-100 text-blue-700",
        tagBg: "bg-blue-100 text-blue-800 font-semibold",
      },
    },
    {
      id: "direct",
      title: "Direct / WhatsApp / Bookmarks",
      count: sources.direct,
      badgeText: "Direct & Chat",
      desc: "Direct URL entry, WhatsApp link shares, bookmarks & returning buyers",
      icon: <Globe className="w-4 h-4 text-emerald-600" />,
      colorClasses: {
        active: "border-emerald-500 bg-emerald-50/50 ring-2 ring-emerald-200",
        inactive: "border-gray-200 bg-white hover:border-emerald-300",
        iconBg: "bg-emerald-100 text-emerald-700",
        tagBg: "bg-emerald-100 text-emerald-800 font-semibold",
      },
    },
    {
      id: "ai",
      title: "AI Search & ChatGPT",
      count: sources.ai,
      badgeText: "AI Recommended",
      desc: "Visitors arriving via ChatGPT, DuckAI & AI assistant tool citations",
      icon: <Bot className="w-4 h-4 text-purple-600" />,
      colorClasses: {
        active: "border-purple-500 bg-purple-50/50 ring-2 ring-purple-200",
        inactive: "border-gray-200 bg-white hover:border-purple-300",
        iconBg: "bg-purple-100 text-purple-700",
        tagBg: "bg-purple-100 text-purple-800 font-semibold",
      },
    },
    {
      id: "otherSearch",
      title: "Bing / Yahoo / DuckDuckGo",
      count: sources.otherSearch,
      badgeText: "Search Engines",
      desc: "Organic searches from Bing, Yahoo, and DuckDuckGo",
      icon: <Search className="w-4 h-4 text-indigo-600" />,
      colorClasses: {
        active: "border-indigo-500 bg-indigo-50/50 ring-2 ring-indigo-200",
        inactive: "border-gray-200 bg-white hover:border-indigo-300",
        iconBg: "bg-indigo-100 text-indigo-700",
        tagBg: "bg-indigo-100 text-indigo-800 font-semibold",
      },
    },
    {
      id: "referral",
      title: "Referral & Partner Links",
      count: sources.referral,
      badgeText: "External Backlinks",
      desc: "Incoming traffic from blogs, partner sites & external forums",
      icon: <LinkIcon className="w-4 h-4 text-amber-600" />,
      colorClasses: {
        active: "border-amber-500 bg-amber-50/50 ring-2 ring-amber-200",
        inactive: "border-gray-200 bg-white hover:border-amber-300",
        iconBg: "bg-amber-100 text-amber-700",
        tagBg: "bg-amber-100 text-amber-800 font-semibold",
      },
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-2xs space-y-3">
      {/* Header with Search Console clarity note */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 pb-2.5 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600 border border-blue-100">
            <Compass className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                Traffic Acquisition Channels & Origin ({dateLabel || "Selected Period"})
              </h3>
              {selectedChannel !== "all" && (
                <button
                  type="button"
                  onClick={() => onSelectChannel("all")}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#F6550C] hover:underline cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  Clear Channel Filter
                </button>
              )}
            </div>
            <p className="text-[11px] text-gray-500 mt-0.5">
              Click any source below to filter customer journeys. Google Search aligns with Search Console clicks; Direct/WhatsApp represents chat links, direct URLs, and returning buyers.
            </p>
          </div>
        </div>

        {/* Info pill explaining Search Console vs Direct */}
        <div className="hidden lg:flex items-center gap-1.5 text-[11px] bg-slate-50 border border-slate-200 text-slate-700 px-3 py-1.5 rounded-xl">
          <Info className="w-3.5 h-3.5 text-blue-500 flex-shrink-0" />
          <span>
            <strong>GSC Clicks = Google Search</strong> ({sources.google}) • Remaining ({sources.direct + sources.ai + sources.otherSearch + sources.referral}) are WhatsApp, Direct & Other
          </span>
        </div>
      </div>

      {/* Grid of Traffic Acquisition Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5">
        {channels.map((ch) => {
          const isSelected = selectedChannel === ch.id;
          const percentage = totalSessions > 0 ? Math.round((ch.count / totalSessions) * 100) : 0;

          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => onSelectChannel(isSelected ? "all" : ch.id)}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                isSelected ? ch.colorClasses.active : ch.colorClasses.inactive
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <div className={`p-1.5 rounded-lg ${ch.colorClasses.iconBg}`}>
                    {ch.icon}
                  </div>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-md ${ch.colorClasses.tagBg}`}>
                    {ch.badgeText}
                  </span>
                </div>
                <p className="text-xs font-bold text-gray-900 truncate" title={ch.title}>
                  {ch.title}
                </p>
                <p className="text-[10px] text-gray-500 line-clamp-1 mt-0.5" title={ch.desc}>
                  {ch.desc}
                </p>
              </div>

              <div className="mt-2.5 pt-2 border-t border-gray-100 flex items-baseline justify-between">
                <span className="text-lg font-extrabold text-gray-900">
                  {ch.count}
                </span>
                <span className="text-[10px] font-semibold text-gray-400">
                  {percentage}% of traffic
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
