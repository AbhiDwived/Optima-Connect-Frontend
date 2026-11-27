"use client";

import { useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAppDispatch } from "@/app/lib/redux/hook";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import { loginUser } from "@/app/lib/redux/features/authSlice";
import { getOrCreateSessionId, identifyUserOnLogin } from "@/app/lib/tracker";

declare global {
  interface Window {
    google: any;
  }
}

export default function GoogleOneTap() {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const currentUser = useSelector((state: RootState) => state.auth.user);
  const isInitializedRef = useRef(false);

  useEffect(() => {
    // Skip if user is already logged in
    if (currentUser) return;

    // Skip inside admin/seller/marketing dashboards
    if (pathname?.startsWith("/dashboard")) return;

    const isLocalhost =
      typeof window !== "undefined" &&
      (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");
    if (isLocalhost) return;

    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId) return;

    const initOneTap = () => {
      if (isInitializedRef.current || !window.google?.accounts?.id) return;
      isInitializedRef.current = true;

      try {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response: { credential: string }) => {
            try {
              const sessionId = getOrCreateSessionId();
              const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/google-onetap`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ credential: response.credential, sessionId }),
              });

              const csrf = res.headers.get("x-csrf-token") || res.headers.get("X-CSRF-Token");
              if (csrf) {
                const { setClientCsrfToken } = await import("@/app/lib/AuthSessionBootstrap");
                setClientCsrfToken(csrf);
              }
              const resData = await res.json();
              const { data } = resData;

              if (data) {
                dispatch(loginUser({ user: data, token: "cookie-session" }));
                const uid = data._id || data.id;
                if (uid) {
                  identifyUserOnLogin(uid);
                }

                if (data.role === "admin") router.push("/dashboard/admin");
                else if (data.role === "seller") router.push("/dashboard/seller");
                else router.refresh();
              }
            } catch (err) {
              console.error("Google One Tap login error:", err);
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
          use_fedcm_for_prompt: true,
          itp_support: true,
        });

        window.google.accounts.id.prompt((notification: any) => {
          if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
            console.log(
              "Google One Tap prompt status:",
              notification.getNotDisplayedReason?.() || notification.getSkippedReason?.()
            );
          }
        });
      } catch (err) {
        console.warn("One Tap initialization warning:", err);
      }
    };

    const load = () => {
      if (document.querySelector('script[src="https://accounts.google.com/gsi/client"]')) {
        if (window.google?.accounts?.id) initOneTap();
        return;
      }
      if (window.google?.accounts?.id) {
        initOneTap();
      } else {
        const script = document.createElement("script");
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.defer = true;
        script.onload = initOneTap;
        document.body.appendChild(script);
      }
    };

    // Load promptly after brief layout render so guest visitors see 1-tap Google prompt
    const timer = setTimeout(load, 1200);

    return () => {
      clearTimeout(timer);
      try {
        window.google?.accounts?.id?.cancel();
      } catch {}
    };
  }, [currentUser, pathname, dispatch, router]);

  return null;
}
