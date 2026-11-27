"use client";

import Link from "next/link";
import { useRef, useCallback, useEffect, useState } from "react";
import CategoryImage from "./CategoryImage";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getCategoryAltText, getCategoryImageTitle } from "@/lib/utils/seoImageHelper";

interface Category {
  _id: string;
  name: string;
  slug: string;
  bannerImage?: string;
  image?: string;
}

interface Props {
  categories: Category[];
}

export default function CategorySection({ categories }: Props) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const handlePrev = useCallback(() => {
    if (!scrollContainerRef.current) return;
    const container = scrollContainerRef.current;
    const firstChild = container.firstElementChild as HTMLElement | null;
    const isMobile = typeof window !== "undefined" && window.innerWidth < 640;
    const slideCount = isMobile ? 2 : 4;
    const cardWidth = firstChild ? firstChild.getBoundingClientRect().width : container.clientWidth / (isMobile ? 3 : 12);
    const scrollAmount = cardWidth * slideCount;
    const maxScroll = container.scrollWidth - container.clientWidth;

    if (container.scrollLeft <= 5) {
      container.scrollTo({ left: maxScroll, behavior: "smooth" });
    } else {
      container.scrollBy({ left: -scrollAmount, behavior: "smooth" });
    }
  }, []);

  const handleNext = useCallback(() => {
    if (!scrollContainerRef.current) return;
    const container = scrollContainerRef.current;
    const firstChild = container.firstElementChild as HTMLElement | null;
    const isMobile = typeof window !== "undefined" && window.innerWidth < 640;
    const slideCount = isMobile ? 2 : 4;
    const cardWidth = firstChild ? firstChild.getBoundingClientRect().width : container.clientWidth / (isMobile ? 3 : 12);
    const scrollAmount = cardWidth * slideCount;
    const maxScroll = container.scrollWidth - container.clientWidth;

    if (container.scrollLeft >= maxScroll - 5) {
      container.scrollTo({ left: 0, behavior: "smooth" });
    } else {
      container.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
  }, []);

  // Auto-advance the slider; pauses while the visitor hovers or touches it.
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || !categories?.length) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(handleNext, 3000);
    return () => window.clearInterval(id);
  }, [paused, handleNext, categories?.length]);

  if (!categories || categories.length === 0) {
    return (
      <div className="text-center py-10 text-gray-500 text-sm">
        No categories available. Please add categories from admin panel.
      </div>
    );
  }

  return (
    <section className="w-full py-1 sm:py-2 px-2 sm:px-4">
      <div className="flex items-center justify-between mb-2 px-1">
        <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 text-left">
          Browse Categories
        </h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous categories"
            className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white border border-gray-200 text-gray-700 shadow-xs hover:bg-[#F85606] hover:text-white hover:border-[#F85606] transition-all cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next categories"
            className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white border border-gray-200 text-gray-700 shadow-xs hover:bg-[#F85606] hover:text-white hover:border-[#F85606] transition-all cursor-pointer"
          >
            <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
      </div>

      <div
        ref={scrollContainerRef}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => setTimeout(() => setPaused(false), 4000)}
        className="flex overflow-x-auto no-scrollbar scroll-smooth py-0.5"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        {categories.map((category, index) => (
          <Link
            key={`${category._id}-${index}`}
            href={`/category/${category.slug}`}
            prefetch={false}
            className="flex-shrink-0 w-[28%] sm:w-1/6 md:w-[12.5%] lg:w-[9.09%] xl:w-[8.333333%] min-w-[96px] sm:min-w-[110px] px-1 py-0.5 group flex flex-col items-center text-center"
          >
            <div className="w-full h-full p-1.5 sm:p-2 border border-gray-200 rounded-xl bg-white shadow-xs hover:shadow-md hover:border-orange-300 transition-all flex flex-col items-center justify-between text-center">
              <div className="w-full h-14 sm:h-16 md:h-20 relative rounded-lg overflow-hidden bg-white flex items-center justify-center">
                <CategoryImage
                  src={category.bannerImage || category.image || "/placeholder-category.svg"}
                  alt={getCategoryAltText(category.name)}
                  title={getCategoryImageTitle(category.name)}
                  fill
                  sizes="(max-width: 640px) 28vw, (max-width: 1024px) 14vw, 110px"
                  loading="lazy"
                  fetchPriority="low"
                  quality={75}
                  className="w-full h-full object-contain p-0.5 group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <p className="mt-1.5 text-xs sm:text-sm font-semibold text-gray-900 group-hover:text-[#C24500] transition truncate w-full max-w-full overflow-hidden text-center leading-tight">
                {category.name}
              </p>
            </div>
          </Link>
        ))}
        <Link
          href="/category"
          prefetch={false}
          className="flex-shrink-0 w-[28%] sm:w-1/6 md:w-[12.5%] lg:w-[9.09%] xl:w-[8.333333%] min-w-[96px] sm:min-w-[110px] px-1 py-0.5 group flex flex-col items-center text-center"
        >
          <div className="w-full h-full p-1.5 sm:p-2 border border-dashed border-orange-300 rounded-xl bg-orange-50/40 hover:bg-orange-50 hover:border-orange-500 transition-all flex flex-col items-center justify-center text-center min-h-[80px] sm:min-h-[105px]">
            <span className="text-xs sm:text-sm font-bold text-[#F85606] group-hover:underline">
              View All →
            </span>
            <span className="text-[10px] sm:text-xs text-gray-500 mt-1">
              All Categories
            </span>
          </div>
        </Link>
      </div>
    </section>
  );
}
