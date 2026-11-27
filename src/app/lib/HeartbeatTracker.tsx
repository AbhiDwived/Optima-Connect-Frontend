"use client";

import { useEffect, useRef } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import { hasAuthSession } from "@/app/lib/authSession";

const apiBase = process.env.NEXT_PUBLIC_API_URL || "";
const PING_INTERVAL_MS = 60 * 1000; // 60 seconds (paused when tab hidden)

export default function HeartbeatTracker() {
  const user = useSelector((state: RootState) => state.auth.user);
  const token = useSelector((state: RootState) => state.auth.token);
  const isInitialized = useSelector((state: RootState) => state.auth.isInitialized);
  const lastPingTimeRef = useRef<number>(0);

  useEffect(() => {
    // Strictly gate: only run if initialized, user has an ID, AND has an active auth session
    if (!isInitialized || !user?._id || !hasAuthSession() || !apiBase) return;

    const getHeaders = (): Record<string, string> => {
      const headers: Record<string, string> = {};
      if (token && token !== "cookie-session") {
        headers["Authorization"] = `Bearer ${token}`;
      }
      return headers;
    };

    const sendHeartbeat = async () => {
      if (typeof document !== "undefined" && document.hidden) return;
      if (!hasAuthSession()) return;

      const now = Date.now();
      if (now - lastPingTimeRef.current < 60 * 1000) return;
      lastPingTimeRef.current = now;

      try {
        await axios.post(
          `${apiBase}/users/heartbeat`,
          {},
          { headers: getHeaders(), withCredentials: true }
        );
      } catch {
        // Silently ignore ping errors
      }
    };

    const sendOfflineBeacon = () => {
      if (!hasAuthSession()) return;
      try {
        const headers = getHeaders();
        if (typeof navigator !== "undefined" && navigator.sendBeacon) {
          navigator.sendBeacon(`${apiBase}/users/offline`);
        } else if (typeof fetch !== "undefined") {
          fetch(`${apiBase}/users/offline`, {
            method: "POST",
            headers: Object.keys(headers).length > 0 ? headers : undefined,
            keepalive: true,
            credentials: "include",
          });
        }
      } catch {
        // Ignore beacon errors on unload
      }
    };

    // Initial ping on load/login
    sendHeartbeat();

    // Periodic ping timer
    const intervalId = setInterval(() => {
      if (document.visibilityState === "visible") {
        sendHeartbeat();
      }
    }, PING_INTERVAL_MS);

    // Tab focus / visibility change handler
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        const elapsed = Date.now() - lastPingTimeRef.current;
        if (elapsed >= 60 * 1000) {
          sendHeartbeat();
        }
      }
    };

    // Browser close / Tab close handlers
    const handleUnload = () => {
      sendOfflineBeacon();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handleUnload);
    window.addEventListener("beforeunload", handleUnload);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handleUnload);
      window.removeEventListener("beforeunload", handleUnload);
    };
  }, [user?._id, isInitialized]);

  return null;
}
