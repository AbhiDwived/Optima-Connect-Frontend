"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const DynamicToastHost = dynamic(() => import("./DynamicToastHost"), { ssr: false });

export default function DeferredClientComponents() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    let activated = false;
    const triggerMount = () => {
      if (activated) return;
      activated = true;
      setMounted(true);
      cleanup();
    };

    const events = ["scroll", "pointerdown", "touchstart", "keydown"];
    const cleanup = () => {
      events.forEach((event) => {
        window.removeEventListener(event, triggerMount);
      });
    };

    events.forEach((event) => {
      window.addEventListener(event, triggerMount, { passive: true, once: true });
    });

    const timer = setTimeout(() => {
      if ("requestIdleCallback" in window) {
        (window as any).requestIdleCallback(triggerMount, { timeout: 2000 });
      } else {
        triggerMount();
      }
    }, 2000);

    return () => {
      clearTimeout(timer);
      cleanup();
    };
  }, []);

  if (!mounted) return null;

  return (
    <>
      <DynamicToastHost />
    </>
  );
}
