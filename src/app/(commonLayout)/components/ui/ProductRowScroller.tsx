"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** One horizontal row of product cards with left/right arrows (scrollbar hidden). */
export default function ProductRowScroller({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };
  const btn =
    "hidden sm:flex absolute top-1/2 -translate-y-1/2 z-10 w-9 h-9 items-center justify-center rounded-full bg-white border border-gray-200 shadow-md text-gray-700 hover:bg-[#F85606] hover:text-white hover:border-[#F85606] transition";
  return (
    <div className="relative">
      <button type="button" aria-label="Previous products" onClick={() => scroll(-1)} className={`${btn} -left-1`}>
        <ChevronLeft className="w-5 h-5" />
      </button>
      <div ref={ref} className="w-full px-1 py-1 flex overflow-x-auto no-scrollbar gap-1.5 sm:gap-2 lg:gap-3 snap-x scroll-smooth">
        {children}
      </div>
      <button type="button" aria-label="Next products" onClick={() => scroll(1)} className={`${btn} -right-1`}>
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
}
