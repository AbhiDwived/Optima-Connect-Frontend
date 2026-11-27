"use client";

import Script from "next/script";
import { useEffect, useState } from "react";

const MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "";

type AnalyticsWindow = typeof window & {
  __optimaConnectGaQueued?: boolean;
  dataLayer: unknown[];
  gtag: (...args: any[]) => void;
};

export default function DeferredAnalytics() {
  const [loadScript, setLoadScript] = useState(false);

  useEffect(() => {
    if (!MEASUREMENT_ID) return;
    const analyticsWindow = window as AnalyticsWindow;
    analyticsWindow.dataLayer ||= [];
    analyticsWindow.gtag ||= (...args: any[]) => {
      analyticsWindow.dataLayer.push(args as any);
    };

    if (!analyticsWindow.__optimaConnectGaQueued) {
      analyticsWindow.__optimaConnectGaQueued = true;
      analyticsWindow.gtag("js", new Date());
      analyticsWindow.gtag("config", MEASUREMENT_ID);
    }

    let loaded = false;
    const triggerLoad = () => {
      if (loaded) return;
      loaded = true;
      setLoadScript(true);
      cleanup();
    };

    const events = ["scroll", "pointerdown", "touchstart", "keydown"];
    const cleanup = () => {
      events.forEach((event) => {
        window.removeEventListener(event, triggerLoad);
      });
    };

    events.forEach((event) => {
      window.addEventListener(event, triggerLoad, { passive: true, once: true });
    });

    const timeoutId = setTimeout(() => {
      if ("requestIdleCallback" in window) {
        (window as any).requestIdleCallback(triggerLoad, { timeout: 3000 });
      } else {
        triggerLoad();
      }
    }, 12000);

    return () => {
      clearTimeout(timeoutId);
      cleanup();
    };
  }, []);

  if (!MEASUREMENT_ID || !loadScript) return null;

  return (
    <Script
      src={`https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`}
      strategy="lazyOnload"
    />
  );
}
