"use client";
import React, { FC, useEffect, useState, useRef, useCallback, useMemo } from "react";
import Image from "next/image";
import { formatDate } from "@/lib/utils/date";

interface Testimonial {
  createdAt: string;
  userName: string;
  review: string;
  image: string;
  rating: number;
}

interface Props {
  initialReviews: Testimonial[];
  totalReviews?: number;
  totalPages?: number;
}

const generateFallbackImage = (userName: string) => {
  const letter = userName ? userName.charAt(0).toUpperCase() : "U";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="50" height="50"><rect width="50" height="50" fill="#f8f8f8"/><text x="25" y="30" font-size="20" text-anchor="middle" fill="#999">${letter}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const TestimonialsClient: FC<Props> = ({ initialReviews }) => {
  const [testimonials, setTestimonials] = useState<Testimonial[]>(initialReviews || []);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [cardsPerView, setCardsPerView] = useState(4);
  const [isPaused, setIsPaused] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(true);

  const touchStartX = useRef(0);
  const touchEndX = useRef(0);

  // Responsive cards per view (4 on desktop, 2 on tablet, 1 on mobile)
  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      if (w >= 1024) setCardsPerView(4);
      else if (w >= 640) setCardsPerView(2);
      else setCardsPerView(1);
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Fetch fresh reviews on client mount to bypass any stale CDN HTML cache
  useEffect(() => {
    let isMounted = true;
    const fetchFreshReviews = async () => {
      try {
        const { default: axios } = await import("axios");
        const apiBase = (
          typeof window !== "undefined" && window.location.hostname.includes("optimaconnect.in")
            ? "https://api.optimaconnect.in/api"
            : (process.env.NEXT_PUBLIC_API_URL && !process.env.NEXT_PUBLIC_API_URL.includes("localhost")
              ? process.env.NEXT_PUBLIC_API_URL
              : "https://api.optimaconnect.in/api")
        ).replace(/\/+$/, "");

        const res = await axios.get(`${apiBase}/reviews/all?page=1&limit=36`);
        if (!isMounted) return;
        if (res.data?.data && Array.isArray(res.data.data)) {
          const fresh = res.data.data
            .filter((r: any) => !/test\s*user|^test\b/i.test(r.userName || ""))
            .map((r: any) => ({
              userName: r.userName || "Verified Buyer",
              review: r.comment,
              image: generateFallbackImage(r.userName),
              rating: r.rating || 5,
              createdAt: formatDate(r.createdAt),
            }));
          if (fresh.length > 0) {
            setTestimonials(fresh);
          }
        }
      } catch {
        // Silently keep initialReviews
      }
    };

    fetchFreshReviews();
    return () => {
      isMounted = false;
    };
  }, []);

  // Append first cardsPerView reviews at the end for seamless infinite loop (no rewind)
  const displayItems = useMemo(() => {
    if (testimonials.length <= cardsPerView) return testimonials;
    return [...testimonials, ...testimonials.slice(0, cardsPerView)];
  }, [testimonials, cardsPerView]);

  const nextSlide = useCallback(() => {
    if (testimonials.length <= cardsPerView) return;
    setIsTransitioning(true);
    setCurrentIndex((prev) => prev + 1);
  }, [testimonials.length, cardsPerView]);

  const prevSlide = useCallback(() => {
    if (testimonials.length <= cardsPerView) return;
    if (currentIndex <= 0) {
      // Snap to cloned items at end with no animation, then transition to previous
      setIsTransitioning(false);
      setCurrentIndex(testimonials.length);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsTransitioning(true);
          setCurrentIndex(testimonials.length - 1);
        });
      });
    } else {
      setIsTransitioning(true);
      setCurrentIndex((prev) => prev - 1);
    }
  }, [testimonials.length, cardsPerView, currentIndex]);

  // Handle transition end for infinite looping
  const handleTransitionEnd = () => {
    if (currentIndex >= testimonials.length) {
      // We reached the cloned cards at the end: instantly snap to index 0 with no transition
      setIsTransitioning(false);
      setCurrentIndex(0);
    }
  };

  // Continuous auto-advance every 3.5 seconds (pauses on card hover)
  useEffect(() => {
    if (isPaused || testimonials.length <= cardsPerView) return;

    const interval = setInterval(() => {
      nextSlide();
    }, 3500);

    return () => clearInterval(interval);
  }, [isPaused, testimonials.length, cardsPerView, nextSlide]);

  // Touch swipe support for mobile/tablets
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const diff = touchStartX.current - touchEndX.current;
    if (diff > 40) nextSlide();
    else if (diff < -40) prevSlide();
    touchStartX.current = 0;
    touchEndX.current = 0;
  };

  if (testimonials.length === 0) return null;

  return (
    <section className="w-full py-4 sm:py-6 relative select-none">
      {/* Header */}
      <div className="flex items-center justify-between mb-3 sm:mb-4 px-2 sm:px-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
            Customer Reviews
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Real feedback from verified buyers across India
          </p>
        </div>

        {/* Minimal Navigation Arrows */}
        {testimonials.length > cardsPerView && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={prevSlide}
              aria-label="Previous reviews"
              className="w-8 h-8 rounded-full border border-gray-200 bg-white hover:bg-gray-100 flex items-center justify-center text-gray-700 shadow-2xs hover:shadow-xs transition cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              type="button"
              onClick={nextSlide}
              aria-label="Next reviews"
              className="w-8 h-8 rounded-full border border-gray-200 bg-white hover:bg-gray-100 flex items-center justify-center text-gray-700 shadow-2xs hover:shadow-xs transition cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}
      </div>

      {/* Overflow wrapper */}
      <div
        className="overflow-hidden px-2 sm:px-4"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="flex -mx-2"
          onTransitionEnd={handleTransitionEnd}
          style={{
            transform: `translateX(-${currentIndex * (100 / cardsPerView)}%)`,
            transition: isTransitioning
              ? "transform 650ms cubic-bezier(0.25, 1, 0.5, 1)"
              : "none",
            willChange: "transform",
          }}
        >
          {displayItems.map((testimonial, index) => (
            <div
              key={`${testimonial.userName}-${index}`}
              className="flex-shrink-0 px-2 box-border"
              style={{ width: `${100 / cardsPerView}%` }}
            >
              <div className="bg-white border border-gray-200/90 hover:border-orange-300 shadow-xs hover:shadow-md transition-all duration-300 rounded-xl p-4 flex flex-col justify-between h-full min-h-[185px]">
                <div>
                  <div className="flex items-center gap-3 mb-2.5">
                    <Image
                      src={testimonial.image}
                      alt={`${testimonial.userName} - Verified Review`}
                      title={`${testimonial.userName} - Verified Review`}
                      width={40}
                      height={40}
                      unoptimized
                      className="rounded-full border border-gray-200 shrink-0 bg-gray-50"
                    />
                    <div className="min-w-0 flex-1">
                      <strong className="text-sm font-semibold text-gray-900 truncate block">
                        {testimonial.userName}
                      </strong>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-amber-500 text-xs tracking-wider">
                          {"★".repeat(testimonial.rating)}
                        </span>
                        <span className="text-[11px] font-semibold text-gray-600">
                          {testimonial.rating}.0
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-gray-700 text-xs sm:text-[13px] leading-relaxed line-clamp-4">
                    &ldquo;{testimonial.review}&rdquo;
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 mt-2 border-t border-gray-100">
                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                    <svg className="w-3.5 h-3.5 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                    Verified Purchase
                  </span>
                  {testimonial.createdAt && (
                    <span className="text-[11px] text-gray-400">
                      {testimonial.createdAt}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TestimonialsClient;
