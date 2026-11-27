"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { useBanners } from "./BannerProvider";
import { BannerType } from "./types";

const AnnouncementBar: React.FC = () => {
  const { getBanner } = useBanners();
  const [isVisible, setIsVisible] = useState(true);

  const banner = getBanner(BannerType.ANNOUNCEMENT_BAR);

  if (!isVisible) return null;

  return (
    <div className="w-full bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 text-white px-3 sm:px-4 h-7 min-h-[28px] max-h-7 flex items-center justify-between gap-2.5 overflow-hidden text-[11px] sm:text-xs shadow-sm">
      <div className="flex items-center gap-1.5 truncate">
        <span className="font-semibold tracking-wide text-blue-200">Bulk enquiries:</span>
        <span className="truncate">
          Get the <strong className="text-white">best quote</strong> for your quantity, usually within 24 hours
        </span>
      </div>
      <div className="flex items-center gap-2.5 flex-shrink-0">
        <a
          href="/request-quote"
          className="bg-white text-blue-700 font-bold px-2 py-0.5 rounded text-[10px] sm:text-[11px] hover:bg-blue-50 transition whitespace-nowrap leading-none shadow-sm"
        >
          Get Quote →
        </a>
        <button
          onClick={() => setIsVisible(false)}
          className="text-blue-200 hover:text-white rounded p-0.5 flex items-center justify-center leading-none"
          aria-label="Dismiss announcement"
        >
          <X size={13} />
        </button>
      </div>
    </div>
  );
};

export default AnnouncementBar;