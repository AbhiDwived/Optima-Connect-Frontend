"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import toast from "@/app/lib/toast";
import { X } from "lucide-react";
import {
  saveStoredCustomerContact,
  getStoredCustomerContact,
} from "@/lib/utils/inquiryHelper";
import {
  dispatchTelemetryEvent,
  getOrCreateSessionId,
  identifyContact,
} from "@/app/lib/tracker";

const BUYER_VERIFIED_KEY = "ig_buyer_verified";
const BUYER_PHONE_KEY = "ig_buyer_phone";
const BUYER_NAME_KEY = "ig_buyer_name";
const STORAGE_KEY_PHONE = "optima_customer_phone";

/**
 * SECURITY ARCHITECTURE NOTE (Fix 2 - Client UI Gate Only):
 * `ig_buyer_verified` is purely a local client UI dismissal flag to prevent showing the
 * first-time visitor lead capture modal. It grants ZERO server privileges.
 * All actual buyer transactions (orders, bulk pricing, checkout) are authenticated
 * server-side via cryptographic JWT and database lookups.
 */
function isUserAlreadyLoggedInOrSubmitted(): boolean {
  if (typeof window === "undefined") return true;

  try {
    // Check if dismissed via close button in this session
    if (sessionStorage.getItem("ig_gate_dismissed") === "true") return true;

    // 1. Explicit verified flag in localStorage or cookies
    if (localStorage.getItem(BUYER_VERIFIED_KEY) === "true") return true;
    if (document.cookie.includes("ig_buyer_verified=true")) return true;

    // 2. Check if logged in via localStorage user object
    const localUserStr = localStorage.getItem("user");
    if (localUserStr) {
      try {
        const u = JSON.parse(localUserStr);
        if (u && (u.email || u._id || u.id || u.phone)) return true;
      } catch {}
    }

    // 3. Check if auth tokens or session cookies exist
    if (localStorage.getItem("accessToken") || localStorage.getItem("token")) {
      return true;
    }
    if (
      document.cookie.includes("accessToken=") ||
      document.cookie.includes("refreshToken=") ||
      document.cookie.includes("connect.sid=")
    ) {
      return true;
    }

    // 4. Check if phone number was EVER submitted on this device (Buyer gate, inquiry, whatsapp, signup)
    const savedPhone =
      localStorage.getItem(BUYER_PHONE_KEY) ||
      localStorage.getItem(STORAGE_KEY_PHONE) ||
      localStorage.getItem("signUpPhone") ||
      localStorage.getItem("inquiry_phone");
    if (savedPhone && String(savedPhone).replace(/\D/g, "").length >= 10) {
      return true;
    }

    if (
      document.cookie.includes("ig_buyer_phone=") ||
      document.cookie.includes("optima_customer_phone=")
    ) {
      return true;
    }

    // 5. Check helper contact
    const stored = getStoredCustomerContact();
    if (stored?.phone && String(stored.phone).replace(/\D/g, "").length >= 10) {
      return true;
    }
  } catch {
    // In case of restricted browser storage, fail safely
    return true;
  }

  return false;
}

const DELAY_SECONDS = 15;
const SESSION_START_KEY = "ig_session_start_ts";

export default function BuyerAccessGate() {
  const pathname = usePathname();
  const currentUser = useSelector((state: RootState) => state.auth.user);

  const [isOpen, setIsOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [buyerName, setBuyerName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    // 1. If currently logged in, never show
    if (currentUser) {
      setIsOpen(false);
      return;
    }

    // 2. If user already logged in or submitted data 1 time previously, NEVER show again
    if (isUserAlreadyLoggedInOrSubmitted()) {
      setIsOpen(false);
      return;
    }

    // 3. Never show on internal dashboards or auth routes
    if (
      pathname?.startsWith("/dashboard") ||
      pathname?.startsWith("/admin") ||
      pathname?.startsWith("/login") ||
      pathname?.startsWith("/register") ||
      pathname?.startsWith("/forgot-password") ||
      pathname?.startsWith("/reset-password") ||
      pathname?.startsWith("/verify-otp") ||
      pathname?.startsWith("/auth")
    ) {
      setIsOpen(false);
      return;
    }

    // 4. Calculate elapsed time on website (50 seconds delay)
    let startTime = Date.now();
    try {
      const saved = sessionStorage.getItem(SESSION_START_KEY);
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed > 0) {
          startTime = parsed;
        }
      } else {
        sessionStorage.setItem(SESSION_START_KEY, String(startTime));
      }
    } catch {}

    const elapsedMs = Date.now() - startTime;
    const remainingMs = Math.max(0, DELAY_SECONDS * 1000 - elapsedMs);

    // 5. Trigger popup only after 50 seconds have elapsed
    const timer = setTimeout(() => {
      // Re-verify in case user logged in or submitted during the 50-second window
      if (currentUser || isUserAlreadyLoggedInOrSubmitted()) {
        return;
      }

      const currentPath = typeof window !== "undefined" ? window.location.pathname : "";
      if (
        currentPath?.startsWith("/dashboard") ||
        currentPath?.startsWith("/admin") ||
        currentPath?.startsWith("/login") ||
        currentPath?.startsWith("/register") ||
        currentPath?.startsWith("/forgot-password") ||
        currentPath?.startsWith("/reset-password") ||
        currentPath?.startsWith("/verify-otp") ||
        currentPath?.startsWith("/auth")
      ) {
        return;
      }

      setIsOpen(true);
    }, remainingMs);

    return () => clearTimeout(timer);
  }, [currentUser, pathname]);

  // Lock body scroll while compulsory modal is active
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  const handleClose = () => {
    setIsOpen(false);
    try {
      sessionStorage.setItem("ig_gate_dismissed", "true");
    } catch {}
  };

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        handleClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 10);
    setPhone(digitsOnly);
    if (errorMsg) setErrorMsg("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const clean = phone.trim();
    if (!clean) {
      setErrorMsg("Please enter your 10-digit mobile number.");
      return;
    }
    if (clean.length !== 10 || !/^[6-9]\d{9}$/.test(clean)) {
      setErrorMsg("Please enter a valid 10-digit mobile number.");
      return;
    }

    setSubmitting(true);
    setErrorMsg("");

    const formattedPhone = `+91 ${clean}`;
    const trimmedName = buyerName.trim();
    const finalDisplayName = trimmedName || `B2B Buyer (${clean.slice(-4)})`;
    const buyerEmail = `lead.${clean}@optimaconnect.in`;
    const sessionId = getOrCreateSessionId();

    try {
      // 1. Mark verified PERMANENTLY across localStorage & 10-year cookies so it NEVER shows again ever
      localStorage.setItem(BUYER_VERIFIED_KEY, "true");
      localStorage.setItem(BUYER_PHONE_KEY, clean);
      localStorage.setItem(STORAGE_KEY_PHONE, clean);
      if (trimmedName) {
        localStorage.setItem(BUYER_NAME_KEY, trimmedName);
        localStorage.setItem("optima_customer_name", trimmedName);
      }
      document.cookie = `ig_buyer_verified=true; path=/; max-age=315360000; SameSite=Lax`;
      document.cookie = `ig_buyer_phone=${clean}; path=/; max-age=315360000; SameSite=Lax`;
      document.cookie = `optima_customer_phone=${clean}; path=/; max-age=315360000; SameSite=Lax`;

      // 2. Save customer contact for auto-filling cart/checkout/WhatsApp
      saveStoredCustomerContact({
        phone: clean,
        name: finalDisplayName,
        email: buyerEmail,
      });

      // 3. Identify contact in telemetry tracker
      identifyContact({
        phone: clean,
        name: finalDisplayName,
        email: buyerEmail,
      });

      // 4. Ingest into backend Leads CRM
      fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: finalDisplayName,
          phone: formattedPhone,
          email: buyerEmail,
          quantity: 1,
          message: `Verified mobile to access store on ${pathname || "/"}`,
          source: "general",
          status: "pending",
          sessionId,
        }),
      }).catch((err) => {
        console.warn("Buyer access lead submission warning:", err);
      });

      // 5. Dispatch telemetry event for live customer journey tracking
      dispatchTelemetryEvent({
        eventType: "inquiry",
        pageUrl: pathname || "/",
        sessionId,
        metadata: {
          action: "buyer_access_granted",
          phone: clean,
          userPhone: clean,
          name: finalDisplayName,
          userName: finalDisplayName,
          email: buyerEmail,
          userEmail: buyerEmail,
          unlockedPricing: true,
          timestamp: new Date().toISOString(),
        },
      });

      toast.success("Welcome to Optima Connect!", {
        position: "top-center",
        autoClose: 2000,
      });

      setIsOpen(false);
    } catch (err) {
      console.error("Error verifying buyer access:", err);
      setIsOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={handleClose}
      className="fixed inset-0 z-[999999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs cursor-pointer"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: "100vw",
        height: "100vh",
      }}
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-xl max-w-sm sm:max-w-md w-full p-6 sm:p-8 border border-gray-100 relative cursor-default"
      >
        {/* Close (X) Button */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close"
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 p-1.5 rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Logo */}
        <div className="flex justify-center mb-6">
          <Image
            src="/logo1.webp"
            alt="Optima Connect"
            width={180}
            height={50}
            className="h-10 w-auto object-contain"
            priority
          />
        </div>

        {/* Title & Subtitle */}
        <div className="text-center mb-6">
          <h2 className="text-xl font-bold text-gray-900">
            Welcome to Optima Connect
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Enter your mobile number to view wholesale prices and continue
          </p>
        </div>

        {/* Verification Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Mobile Number <span className="text-[#F85606]">*</span>
            </label>
            <div className="flex rounded-lg border border-gray-300 focus-within:border-[#F85606] focus-within:ring-1 focus-within:ring-[#F85606] overflow-hidden bg-white">
              <span className="bg-gray-50 px-3.5 py-2.5 text-gray-700 font-medium text-sm flex items-center border-r border-gray-300 select-none">
                +91
              </span>
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                pattern="[0-9]*"
                maxLength={10}
                required
                autoFocus
                placeholder="Enter 10-digit mobile number"
                value={phone}
                onChange={handlePhoneChange}
                className="w-full px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none bg-transparent"
              />
            </div>
            {errorMsg && (
              <p className="text-xs text-red-600 mt-1.5 font-medium">
                {errorMsg}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Full Name <span className="text-gray-400 font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              autoComplete="name"
              placeholder="Enter your name"
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#F85606] focus:ring-1 focus:ring-[#F85606]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || phone.length !== 10}
            className="w-full py-3 px-4 bg-[#F85606] hover:bg-[#e04805] text-white font-semibold rounded-lg text-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed mt-2 shadow-sm"
          >
            {submitting ? "Continuing..." : "Continue"}
          </button>

          <p className="text-[11px] text-gray-500 text-center leading-relaxed pt-2">
            By continuing, you agree to Optima Connect&apos;s{" "}
            <Link
              href="/terms-of-use"
              target="_blank"
              className="text-[#F85606] hover:underline"
            >
              Terms of Use
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy-policy"
              target="_blank"
              className="text-[#F85606] hover:underline"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </form>
      </div>
    </div>
  );
}
