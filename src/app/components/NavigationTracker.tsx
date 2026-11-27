"use client";

import { useEffect, useRef, Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { trackPageView, dispatchTelemetryEvent } from "@/app/lib/tracker";

function NavigationTrackerInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const prevPathRef = useRef<string>("");
  const pageLoadedAtRef = useRef<number>(Date.now());

  useEffect(() => {
    const fullPath = searchParams?.toString()
      ? `${pathname}?${searchParams.toString()}`
      : pathname;

    if (!fullPath) return;

    const now = Date.now();
    const timeSpentSeconds = prevPathRef.current
      ? Math.max(1, Math.round((now - pageLoadedAtRef.current) / 1000))
      : 0;

    // Send pageView event for new route
    trackPageView(fullPath, {
      fromPath: prevPathRef.current || undefined,
      previousPageDurationSec: timeSpentSeconds > 0 ? timeSpentSeconds : undefined,
    });

    prevPathRef.current = fullPath;
    pageLoadedAtRef.current = now;
  }, [pathname, searchParams]);

  // Capture final page dwell time upon tab close or page exit
  useEffect(() => {
    const handleBeforeUnload = () => {
      const duration = Math.max(1, Math.round((Date.now() - pageLoadedAtRef.current) / 1000));
      if (prevPathRef.current && duration >= 2) {
        dispatchTelemetryEvent({
          eventType: "pageView",
          pageUrl: prevPathRef.current,
          metadata: {
            isExit: true,
            totalDwellTimeSec: duration,
          },
        });
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("pagehide", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("pagehide", handleBeforeUnload);
    };
  }, []);

  return null;
}

export default function NavigationTracker() {
  return (
    <Suspense fallback={null}>
      <NavigationTrackerInner />
    </Suspense>
  );
}
