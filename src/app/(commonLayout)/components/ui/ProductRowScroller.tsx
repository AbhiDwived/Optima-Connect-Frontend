"use client";

import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * One horizontal row of cards with left/right arrows (scrollbar hidden).
 * `autoPlay` (ms) slides one card at a time on its own, loops back to the start at the end,
 * and pauses while the pointer is over the row.
 */
export default function ProductRowScroller({ children, autoPlay }: { children: React.ReactNode; autoPlay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const paused = useRef(false);

  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  useEffect(() => {
    if (!autoPlay) return;
    const id = setInterval(() => {
      const el = ref.current;
      if (!el || paused.current || document.hidden) return;
      const step = (el.firstElementChild as HTMLElement | null)?.getBoundingClientRect().width || 120;
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) {
        el.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        el.scrollBy({ left: step + 12, behavior: "smooth" });
      }
    }, autoPlay);
    return () => clearInterval(id);
  }, [autoPlay]);

  const btn =
    "hidden sm:flex absolute top-1/2 -translate-y-1/2 z-10 w-9 h-9 items-center justify-center rounded-full bg-white border border-gray-200 shadow-md text-gray-700 hover:bg-[#F85606] hover:text-white hover:border-[#F85606] transition";
  return (
    <div
      className="relative"
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
      onTouchStart={() => (paused.current = true)}
      onTouchEnd={() => (paused.current = false)}
    >
      <button type="button" aria-label="Previous" onClick={() => scroll(-1)} className={`${btn} -left-1`}>
        <ChevronLeft className="w-5 h-5" />
      </button>
      <div ref={ref} className="w-full px-0 sm:px-1 py-1 flex overflow-x-auto no-scrollbar gap-1.5 sm:gap-2 lg:gap-3 snap-x scroll-smooth">
        {children}
      </div>
      <button type="button" aria-label="Next" onClick={() => scroll(1)} className={`${btn} -right-1`}>
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
}
