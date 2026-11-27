/**
 * GA4 Standard E-Commerce Analytics Helper
 * Provides type-safe event tracking adhering to Google Analytics 4 Ecommerce specification.
 */

export interface GaItem {
  item_id: string;
  item_name: string;
  item_category?: string;
  item_brand?: string;
  price?: number;
  quantity?: number;
  discount?: number;
  index?: number;
}

export interface GaEcommerceEventMap {
  view_item_list: {
    item_list_id?: string;
    item_list_name?: string;
    items: GaItem[];
  };
  select_item: {
    item_list_id?: string;
    item_list_name?: string;
    items: GaItem[];
  };
  view_item: {
    currency?: string;
    value?: number;
    items: GaItem[];
  };
  add_to_cart: {
    currency?: string;
    value?: number;
    items: GaItem[];
  };
  remove_from_cart: {
    currency?: string;
    value?: number;
    items: GaItem[];
  };
  view_cart: {
    currency?: string;
    value?: number;
    items: GaItem[];
  };
  begin_checkout: {
    currency?: string;
    value?: number;
    coupon?: string;
    items: GaItem[];
  };
  purchase: {
    transaction_id: string;
    value: number;
    currency?: string;
    tax?: number;
    shipping?: number;
    coupon?: string;
    items: GaItem[];
  };
  search: {
    search_term: string;
  };
  generate_lead: {
    lead_type?: string;
    value?: number;
    currency?: string;
  };
}

export function trackEcommerceEvent<E extends keyof GaEcommerceEventMap>(
  eventName: E,
  params: GaEcommerceEventMap[E]
): void {
  if (typeof window === "undefined") return;

  const win = window as any;
  if (typeof win.gtag === "function") {
    win.gtag("event", eventName, {
      currency: "INR",
      ...params,
    });
  } else if (Array.isArray(win.dataLayer)) {
    win.dataLayer.push({
      event: eventName,
      ecommerce: {
        currency: "INR",
        ...params,
      },
    });
  }
}

/**
 * Sends a GA4 event even if gtag.js has not been bootstrapped yet.
 *
 * The root layout defines `window.gtag` lazily (after idle/first interaction), so a plain
 * `window.gtag?.()` guard silently drops early clicks. Queueing on `dataLayer` with an
 * `arguments` object (what gtag.js expects) keeps them until gtag.js loads.
 */
type GtagWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };

export function sendGtagEvent(eventName: string, params: Record<string, unknown> = {}): void {
  if (typeof window === "undefined") return;
  const win = window as GtagWindow;
  const dataLayer = (win.dataLayer = win.dataLayer || []);
  if (typeof win.gtag === "function") {
    win.gtag("event", eventName, params);
    return;
  }
  (function queue(..._args: unknown[]) {
    // eslint-disable-next-line prefer-rest-params
    dataLayer.push(arguments);
  })("event", eventName, params);
}

/** Lead-intent events. Mark these as Key Events in GA4 (Admin > Events). */
export type LeadEventName = "whatsapp_click" | "call_click" | "quote_submit";

export interface LeadEventParams {
  /** Which UI element produced the lead, e.g. "floating_button", "product_card", "request_quote_form". */
  source: string;
  item_name?: string;
  item_category?: string;
  [key: string]: unknown;
}

export function trackLeadEvent(eventName: LeadEventName, params: LeadEventParams): void {
  if (typeof window === "undefined") return;
  sendGtagEvent(eventName, {
    page_path: window.location.pathname,
    ...params,
  });
}
