"use client";

import { useReportWebVitals } from "next/web-vitals";
import { usePathname } from "next/navigation";

export default function WebVitals() {
  const pathname = usePathname();

  useReportWebVitals((metric) => {
    const path = pathname || (typeof window !== "undefined" ? window.location.pathname : "");
    const pageType =
      path === "/"
        ? "home"
        : path.startsWith("/category")
        ? "category"
        : path.startsWith("/brand")
        ? "brand"
        : path.startsWith("/product")
        ? "product"
        : path.startsWith("/stores")
        ? "store"
        : path.startsWith("/blog")
        ? "blog"
        : "other";

    const deviceCategory =
      typeof window !== "undefined"
        ? window.innerWidth < 768
          ? "mobile"
          : window.innerWidth < 1024
          ? "tablet"
          : "desktop"
        : "unknown";

    if (typeof window !== "undefined" && (window as any).gtag) {
      (window as any).gtag("event", metric.name, {
        value: Math.round(metric.name === "CLS" ? metric.value * 1000 : metric.value),
        event_label: metric.id,
        metric_value: metric.value,
        metric_delta: metric.delta,
        metric_rating: metric.rating, 
        page_path: path,
        page_type: pageType,
        device_category: deviceCategory,
        non_interaction: true,
      });
    }

    if (process.env.NODE_ENV === "development") {
      console.debug(`[Web-Vitals] ${metric.name} (${metric.rating}):`, {
        value: metric.value,
        path: pathname,
        id: metric.id,
      });
    }
  });

  return null;
}
