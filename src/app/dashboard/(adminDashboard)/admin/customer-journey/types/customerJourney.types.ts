export interface SessionProduct {
  name?: string;
  price?: number;
  id?: string;
  image?: string;
}

export interface SessionCartItem {
  name: string;
  price: number;
  quantity: number;
  image?: string;
}

export type TrafficChannelType =
  | "all"
  | "google"
  | "direct"
  | "ai"
  | "otherSearch"
  | "referral"
  | "social";

export interface TrafficSourceInfo {
  channel: "google" | "direct" | "ai" | "otherSearch" | "referral" | "social";
  label: string;
  referrer?: string;
  landingPage?: string;
}

export interface TrafficSourcesSummary {
  google: number;
  direct: number;
  ai: number;
  otherSearch: number;
  referral: number;
  social: number;
}

export interface SessionItem {
  sessionId: string;
  userId: string | null;
  userName?: string;
  userEmail: string | null;
  userPhone: string | number | null;
  userRole: string;
  deviceType?: "mobile" | "tablet" | "desktop";
  browser?: string;
  lastActiveAt?: string;
  firstSeenAt?: string;
  lastEventType?: string;
  lastPageUrl?: string;
  landingPageUrl?: string;
  trafficSource?: TrafficSourceInfo;
  totalEvents?: number;
  productsViewed?: SessionProduct[];
  cartEventsCount?: number;
  hasCart?: boolean;
  hasCheckout?: boolean;
  isAbandoned?: boolean;
}

export interface TimelineEvent {
  _id: string;
  eventType: string;
  pageUrl?: string;
  metadata?: Record<string, any>;
  createdAt?: string;
}

export interface TimelineSummary {
  totalEvents?: number;
  pagesVisitedCount?: number;
  productsViewedCount?: number;
  searchesCount?: number;
  cartAdditionsCount?: number;
  hasCheckout?: boolean;
  isCartAbandoned?: boolean;
  activeCartItems?: SessionCartItem[];
  cartTotalValue?: number;
  firstSeenAt?: string;
  lastSeenAt?: string;
  trafficSource?: TrafficSourceInfo;
  landingPage?: string;
}

export interface TimelineResponse {
  events: TimelineEvent[];
  userProfile: {
    name: string;
    email: string;
    phone?: string | number;
    role?: string;
    lastActiveAt?: string;
  } | null;
  summary: TimelineSummary | null;
}

export interface DailySummaryItem {
  date: string; // YYYY-MM-DD
  totalSessions: number;
  leadsCount: number;
  cartCount: number;
  abandonedCount: number;
  totalEvents: number;
  googleCount?: number;
  directCount?: number;
  aiCount?: number;
}

export interface JourneyOverallStats {
  totalSessions: number;
  activeCarts: number;
  abandonedCarts: number;
  totalProductViews: number;
  trafficSources?: TrafficSourcesSummary;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPage: number;
  dailySummary?: DailySummaryItem[];
  stats?: JourneyOverallStats;
}

export type StatusFilterType = "all" | "leads" | "cart" | "abandoned" | "users" | "guests";

export type LeadStatus = "new" | "contacted" | "quoted" | "converted" | "lost";

export interface LeadCrmRecord {
  status: LeadStatus;
  note: string;
  updatedAt: string;
}
