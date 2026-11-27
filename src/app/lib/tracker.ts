/**
 * Universal Storefront Telemetry Tracker for Optima Connect
 * Tracks user journey, page navigations, product detail views, and cart interactions.
 * Ingests events asynchronously into the backend /api/v1/marketing/events/track.
 */

import { TEventType } from "@/app/types/marketing.types";
import { getStoredCustomerContact } from "@/lib/utils/inquiryHelper";

const SESSION_STORAGE_KEY = "ig_session_id";

/**
 * Generates a collision-resistant unique identifier for visitor sessions.
 */
function generateUUID(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "ig_s_" + Date.now().toString(36) + "_" + Math.random().toString(36).substring(2, 9);
}

/**
 * Retrieves existing client telemetry session ID or creates a new one in localStorage.
 * SECURITY NOTE (Fix 1):
 * The sensitive HTTP session cookie `ig_sid` is strictly managed server-side with
 * `HttpOnly; Secure; SameSite=Lax` to prevent XSS hijacking.
 * Frontend JavaScript NEVER reads or sets `ig_sid` via `document.cookie`.
 */
export function getOrCreateSessionId(): string {
  if (typeof window === "undefined") return "";

  try {
    // 1. Check localStorage first
    const storedSession = localStorage.getItem(SESSION_STORAGE_KEY);
    if (storedSession && storedSession.length > 5) {
      return storedSession;
    }

    // 2. Generate new client-side telemetry ID (stored in localStorage only, not document.cookie)
    const newSessionId = generateUUID();
    localStorage.setItem(SESSION_STORAGE_KEY, newSessionId);

    return newSessionId;
  } catch {
    return "guest_fallback_" + Date.now();
  }
}

/**
 * Attempts to retrieve the currently logged in user ID from Redux store, localStorage, or auth token.
 */
export function getStoredUserId(): string | undefined {
  if (typeof window === "undefined") return undefined;

  try {
    // 1. Check Redux store if available
    try {
      const { store } = require("@/app/lib/redux/store");
      const reduxUser = store?.getState?.()?.auth?.user;
      if (reduxUser?._id) return String(reduxUser._id);
      if (reduxUser?.id) return String(reduxUser.id);
    } catch {}

    // 2. Check localStorage 'user'
    const rawUser = localStorage.getItem("user");
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      if (parsed?._id) return String(parsed._id);
      if (parsed?.id) return String(parsed.id);
      if (parsed?.userId) return String(parsed.userId);
      if (parsed?.user?._id) return String(parsed.user._id);
      if (parsed?.user?.id) return String(parsed.user.id);
      if (parsed?.data?._id) return String(parsed.data._id);
      if (parsed?.data?.id) return String(parsed.data.id);
    }
  } catch {
    // ignore parse errors
  }
  return undefined;
}

/**
 * Triggers an immediate telemetry event upon successful login.
 * This links any anonymous guest actions in the current session to the identified user.
 */
export function identifyUserOnLogin(userId: string): void {
  if (typeof window === "undefined" || !userId) return;
  // Reset dedupe guard so identification is never dropped
  lastDispatchedKey = "";
  lastDispatchedAt = 0;
  dispatchTelemetryEvent({
    eventType: "pageView",
    userId,
    metadata: {
      action: "user_identified_login",
      timestamp: new Date().toISOString(),
    },
  });
}

/**
 * Immediately dispatches an identification event when a customer provides phone, email, or name.
 */
export function identifyContact(contact: { phone?: string; email?: string; name?: string }): void {
  if (typeof window === "undefined") return;
  lastDispatchedKey = "";
  lastDispatchedAt = 0;
  dispatchTelemetryEvent({
    eventType: "inquiry",
    metadata: {
      action: "contact_identified",
      phone: contact.phone,
      userPhone: contact.phone,
      email: contact.email,
      userEmail: contact.email,
      name: contact.name,
      userName: contact.name,
      timestamp: new Date().toISOString(),
    },
  });
}

export interface TelemetryEventPayload {
  eventType: TEventType;
  pageUrl?: string;
  sessionId?: string;
  userId?: string;
  metadata?: Record<string, unknown>;
}

// Memory cache to prevent rapid duplicate events (e.g., duplicate page view within 1.2s)
let lastDispatchedKey = "";
let lastDispatchedAt = 0;

function detectDevice(): { deviceType: "mobile" | "tablet" | "desktop"; browser: string } {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return { deviceType: "desktop", browser: "Web" };
  }
  const ua = navigator.userAgent;
  let deviceType: "mobile" | "tablet" | "desktop" = "desktop";
  if (/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(ua)) {
    deviceType = "tablet";
  } else if (/Mobile|Android|iP(hone|od)|IEMobile|BlackBerry|Kindle|Silk-Accelerated|(hpw|web)OS|Opera M(obi|ini)/i.test(ua)) {
    deviceType = "mobile";
  }

  let browser = "Web";
  if (/Edg/i.test(ua)) browser = "Edge";
  else if (/Chrome/i.test(ua)) browser = "Chrome";
  else if (/Safari/i.test(ua)) browser = "Safari";
  else if (/Firefox/i.test(ua)) browser = "Firefox";

  return { deviceType, browser };
}

const eventQueue: Array<any> = [];
let flushScheduled = false;
let listenersAttached = false;

function flushEventQueue() {
  flushScheduled = false;
  if (eventQueue.length === 0) return;

  const eventsToFlush = [...eventQueue];
  eventQueue.length = 0;

  const apiBase = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api").replace(/\/$/, "");
  const targetUrl = `${apiBase}/marketing/events/track`;

  const isHidden = typeof document !== "undefined" && document.visibilityState === "hidden";

  for (const item of eventsToFlush) {
    const payloadString = JSON.stringify(item);

    // If page is hiding / closing, use sendBeacon for reliable background transmission
    let beaconSent = false;
    if (isHidden && typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      try {
        const blob = new Blob([payloadString], { type: "application/json" });
        beaconSent = navigator.sendBeacon(targetUrl, blob);
      } catch {
        beaconSent = false;
      }
    }

    if (!beaconSent) {
      // Fallback or active browsing: use standard fetch with keepalive: true
      try {
        fetch(targetUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payloadString,
          keepalive: true,
          credentials: "include",
        }).catch(() => {});
      } catch {}
    }
  }
}

function scheduleQueueFlush(immediate = false) {
  if (typeof window === "undefined") return;

  if (!listenersAttached) {
    listenersAttached = true;
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        flushEventQueue();
      }
    });
    window.addEventListener("pagehide", () => {
      flushEventQueue();
    });
  }

  if (immediate) {
    flushEventQueue();
    return;
  }

  if (flushScheduled) return;
  flushScheduled = true;

  // Short debounce (1.2s) so rapid navigation batches together, but events flush quickly before visitors bounce
  setTimeout(() => {
    flushEventQueue();
  }, 1200);
}

/**
 * Core event dispatcher sending telemetry to backend /api/v1/marketing/events/track.
 * Transmits authentication credentials and session tokens to associate telemetry with users.
 */
export function dispatchTelemetryEvent(payload: TelemetryEventPayload): void {
  if (typeof window === "undefined") return;

  const currentPath = payload.pageUrl || window.location.pathname + window.location.search;
  const dedupeKey = `${payload.eventType}:${currentPath}`;
  const now = Date.now();
  const isIdentify = payload.metadata?.action === "user_identified_login";

  // Deduplicate identical events sent within 1200ms (never drop login identification events)
  if (!isIdentify && dedupeKey === lastDispatchedKey && now - lastDispatchedAt < 1200) {
    return;
  }
  lastDispatchedKey = dedupeKey;
  lastDispatchedAt = now;

  const sessionId = payload.sessionId || getOrCreateSessionId();
  const userId = payload.userId || getStoredUserId();
  const { deviceType, browser } = detectDevice();

  // Read any stored customer contact info (from cookie consent, WhatsApp, checkout, etc.)
  let storedContact: { phone?: string; email?: string; name?: string } | null = null;
  try {
    storedContact = getStoredCustomerContact();
  } catch {}

  const finalPayload = {
    eventType: payload.eventType,
    sessionId,
    userId,
    pageUrl: currentPath,
    metadata: {
      ...payload.metadata,
      ...(storedContact?.phone && {
        phone: payload.metadata?.phone || storedContact.phone,
        userPhone: payload.metadata?.userPhone || storedContact.phone,
      }),
      ...(storedContact?.email && {
        email: payload.metadata?.email || storedContact.email,
        userEmail: payload.metadata?.userEmail || storedContact.email,
      }),
      ...(storedContact?.name && {
        name: payload.metadata?.name || storedContact.name,
        userName: payload.metadata?.userName || storedContact.name,
      }),
      deviceType,
      browser,
      referrer: document.referrer || undefined,
      screenResolution: `${window.screen?.width || 0}x${window.screen?.height || 0}`,
      timestamp: new Date().toISOString(),
    },
  };

  const isHighPriority =
    isIdentify ||
    [
      "addToCart",
      "removeFromCart",
      "checkout",
      "purchase",
      "inquiry",
      "whatsappClick",
      "callClick",
      "vendorRegistration",
    ].includes(payload.eventType);

  eventQueue.push(finalPayload);
  scheduleQueueFlush(isHighPriority);
}

/**
 * Tracks a page navigation / view.
 */
export function trackPageView(pageUrl?: string, metadata?: Record<string, unknown>): void {
  dispatchTelemetryEvent({
    eventType: "pageView",
    pageUrl,
    metadata: {
      title: typeof document !== "undefined" ? document.title : undefined,
      ...metadata,
    },
  });
}

/**
 * Tracks when a user views a specific product detail page.
 */
export function trackProductView(product: {
  id: string;
  name: string;
  slug?: string;
  price?: number;
  originalPrice?: number;
  category?: string;
  brand?: string;
  sku?: string;
  stock?: number;
  sellerId?: string;
  image?: string;
}): void {
  dispatchTelemetryEvent({
    eventType: "productClick",
    metadata: {
      productId: product.id,
      productName: product.name,
      slug: product.slug,
      price: product.price,
      originalPrice: product.originalPrice,
      category: product.category,
      brand: product.brand,
      sku: product.sku,
      image: product.image,
      inStock: product.stock !== undefined ? product.stock > 0 : undefined,
      sellerId: product.sellerId,
    },
  });
}

/**
 * Tracks when an item is added to cart.
 */
export function trackAddToCart(item: {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  color?: string;
  size?: string;
  category?: string;
  brand?: string;
  image?: string;
  totalCartItems?: number;
}): void {
  dispatchTelemetryEvent({
    eventType: "addToCart",
    metadata: {
      productId: item.productId,
      productName: item.name,
      price: item.price,
      quantity: item.quantity,
      color: item.color,
      size: item.size,
      category: item.category,
      brand: item.brand,
      image: item.image,
      totalCartItems: item.totalCartItems,
    },
  });
}

/**
 * Tracks when an item is removed from cart.
 */
export function trackRemoveFromCart(item: {
  productId: string;
  name?: string;
  price?: number;
  quantity?: number;
  remainingCartItems?: number;
}): void {
  dispatchTelemetryEvent({
    eventType: "removeFromCart",
    metadata: {
      productId: item.productId,
      productName: item.name,
      price: item.price,
      quantity: item.quantity,
      remainingCartItems: item.remainingCartItems,
    },
  });
}

/**
 * Tracks when checkout is initiated from cart.
 */
export function trackCheckoutInitiated(
  cartItems: Array<{ productId: string; name?: string; price?: number; quantity?: number }>,
  totalAmount: number
): void {
  dispatchTelemetryEvent({
    eventType: "checkout",
    metadata: {
      itemCount: cartItems.length,
      totalAmount,
      items: cartItems.map((i) => ({
        id: i.productId,
        name: i.name,
        price: i.price,
        quantity: i.quantity,
      })),
    },
  });
}

/**
 * Tracks search queries made by the user.
 */
export function trackSearchQuery(query: string, resultCount?: number): void {
  if (!query || query.trim().length === 0) return;
  dispatchTelemetryEvent({
    eventType: "search",
    metadata: {
      searchTerm: query.trim(),
      resultCount,
    },
  });
}

/**
 * Tracks a completed purchase transaction with order details.
 */
export function trackPurchase(order: {
  orderId: string;
  orderNumber?: string;
  grandTotal: number;
  paymentMethod?: string;
  itemCount?: number;
  items?: Array<{ productId?: string; name?: string; price?: number; quantity?: number; image?: string }>;
}): void {
  dispatchTelemetryEvent({
    eventType: "purchase",
    metadata: {
      orderId: order.orderId,
      orderNumber: order.orderNumber,
      grandTotal: order.grandTotal,
      paymentMethod: order.paymentMethod,
      itemCount: order.itemCount,
      items: order.items,
      timestamp: new Date().toISOString(),
    },
  });
}
