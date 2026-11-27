"use client";

import { useEffect } from "react";
import { trackLeadEvent } from "@/app/lib/analyticsEcommerce";

/**
 * Global document-level listener that reports:
 * 1. Every tap on `tel:` links as `call_click`
 * 2. Every tap on WhatsApp links/buttons as `whatsapp_click`
 * 3. Every tap on RFQ / quote links/buttons as `quote_submit`
 * Mounted in root layout so no lead clicks are missed.
 */
export default function LeadClickTracker() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (!target) return;

      // 1. Phone Call Clicks
      const telLink = target.closest?.('a[href^="tel:"]') as HTMLAnchorElement | null;
      if (telLink) {
        trackLeadEvent("call_click", {
          source: telLink.closest("#floating-contact-buttons") ? "floating_button" : "page_link",
          link_text: (telLink.textContent || "").trim().slice(0, 60),
        });
        return;
      }

      // 2. WhatsApp Clicks
      const waLink = target.closest?.('a[href*="wa.me"], a[href*="whatsapp.com"], [data-action="whatsapp"]') as HTMLElement | null;
      if (waLink) {
        trackLeadEvent("whatsapp_click", {
          source: waLink.closest("#floating-contact-buttons") ? "floating_button" : "page_link",
          link_text: (waLink.textContent || "").trim().slice(0, 60),
        });
        return;
      }

      // 3. Quote / Bulk Order Request Clicks
      const quoteLink = target.closest?.('a[href*="request-quote"], a[href*="bulk-order"], [data-action="quote"]') as HTMLElement | null;
      if (quoteLink) {
        trackLeadEvent("quote_submit", {
          source: quoteLink.closest("nav") ? "nav_link" : "quote_button",
          link_text: (quoteLink.textContent || "").trim().slice(0, 60),
        });
        return;
      }
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return null;
}
