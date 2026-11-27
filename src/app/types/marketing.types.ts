export type TSeoTaskStatus = "NotStarted" | "InProgress" | "Blocked" | "Done";
export type TSeoTaskPriority = "Critical" | "High" | "Medium" | "Low";
export type TSeoTaskChangeField =
  | "status"
  | "priority"
  | "dependsOnTaskIds"
  | "blockedByTaskIds"
  | "relatedTaskIds";

export const STARTER_LABELS = [
  "Technical SEO",
  "Content",
  "Local SEO",
  "Marketplace",
  "AI SEO",
  "Backlinks",
] as const;

export interface SeoTask {
  _id: string;
  phaseNumber: number;
  taskNumber: number;
  title: string;
  requirementToExecute: string;
  toolNeeded: string;
  ownerRole: string;
  status: TSeoTaskStatus;
  priority: TSeoTaskPriority;
  completionPercentage: number;
  deliverable: string;
  dueDate?: string;
  completedAt?: string;
  notes?: string;
  estimatedHours?: number;
  actualHours?: number;
  timeLog?: TimeLogEntry[];
  estimatedCost?: number;
  actualCost?: number;
  sprint?: string;
  epic?: string;
  milestone?: string;
  labels: string[];
  dependsOnTaskIds: string[];
  blockedByTaskIds: string[];
  relatedTaskIds: string[];
  commentsCount: number;
  subtasksCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface TimeLogEntry {
  date: string;
  hours: number;
  note?: string;
  loggedByName?: string;
}

export interface SeoTaskComment {
  _id: string;
  taskId: string;
  authorId?: string;
  authorName: string;
  body: string;
  createdAt: string;
  editedAt?: string;
}

export interface SeoTaskSubtask {
  _id: string;
  taskId: string;
  title: string;
  isDone: boolean;
  order: number;
}

export interface SeoTaskChangeLogEntry {
  _id: string;
  taskId: string;
  field: TSeoTaskChangeField;
  previousValue?: unknown;
  newValue?: unknown;
  changedByName?: string;
  note?: string;
  createdAt: string;
}

export interface SeoTaskDetail {
  task: SeoTask;
  subtasks: SeoTaskSubtask[];
  comments: SeoTaskComment[];
  changeLog: SeoTaskChangeLogEntry[];
}

export interface SeoPhase {
  _id: string;
  number: number;
  name: string;
  timingLabel: string;
  description?: string;
}

export interface PhaseProgress {
  phaseNumber: number;
  name: string;
  timingLabel: string;
  total: number;
  notStarted: number;
  inProgress: number;
  blocked: number;
  done: number;
}

export interface OverdueOrBlockedTask {
  _id: string;
  phaseNumber: number;
  taskNumber: number;
  title: string;
  status: TSeoTaskStatus;
  priority: TSeoTaskPriority;
  dueDate?: string;
}

export interface CriticalFixesSummary {
  tasks: Array<{ _id: string; taskNumber: number; title: string; status: TSeoTaskStatus }>;
  doneCount: number;
  total: number;
  allDone: boolean;
}

export interface RecentActivityEntry {
  _id: string;
  field: TSeoTaskChangeField;
  previousValue?: unknown;
  newValue?: unknown;
  changedByName?: string;
  createdAt: string;
  task?: { _id: string; phaseNumber: number; taskNumber: number; title: string } | null;
}

export interface MarketingOverview {
  kpis: {
    totalTasks: number;
    tasksCompletedPercent: number;
    overdueCount: number;
    blockedCount: number;
  };
  phaseProgress: PhaseProgress[];
  overdueAndBlocked: OverdueOrBlockedTask[];
  criticalFixes: CriticalFixesSummary;
  recentActivity: RecentActivityEntry[];
}

export interface ImportRow {
  phaseNumber: number;
  taskNumber?: number;
  title: string;
  requirementToExecute?: string;
  toolNeeded?: string;
  ownerRole?: string;
  deliverable?: string;
  priority?: string;
  status?: string;
}

export interface ImportPreviewResult {
  toCreate: ImportRow[];
  toUpdate: Array<{ row: ImportRow; existingId: string }>;
  duplicates: Array<{ row: ImportRow; matchedId: string; reason: string }>;
}

export type TKeywordDevice = "desktop" | "mobile" | "both";
export type TKeywordIntent = "informational" | "transactional" | "navigational" | "commercial";
export type TKeywordSource = "manual" | "gsc";

export interface Keyword {
  _id: string;
  term: string;
  searchVolume?: number;
  estimatedDifficulty?: number;
  currentRank?: number;
  previousRank?: number;
  clicks?: number;
  impressions?: number;
  ctr?: number;
  country?: string;
  device: TKeywordDevice;
  targetUrl?: string;
  searchIntent?: TKeywordIntent;
  phaseTag?: string;
  source: TKeywordSource;
  isWatchlisted: boolean;
  notes?: string;
  featuredSnippet?: boolean;
  featuredSnippetOwner?: string;
  peopleAlsoAsk?: boolean;
  aiOverviewPresence?: boolean;
  localPackPresence?: boolean;
  competitorDomain?: string;
  competitorRank?: number;
  isSeasonal?: boolean;
  seasonalNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface KeywordSummary {
  total: number;
  page1: number;
  avgPosition: number | null;
  watchlistCount: number;
}

export interface KeywordCannibalizationEntry {
  term: string;
  targets: Array<{ id: string; targetUrl: string; currentRank?: number }>;
}

export interface KeywordLostAndNew {
  lost: Keyword[];
  new: Keyword[];
}

export type TKpiMetricKey =
  | "sessions"
  | "organicSessions"
  | "directSessions"
  | "referralSessions"
  | "paidSessions"
  | "aiReferralSessions"
  | "users"
  | "conversionRate"
  | "productViews"
  | "addToCart"
  | "checkout"
  | "purchases"
  | "impressions"
  | "clicks";

export type TKpiSource = "manual" | "ga4" | "gsc";

export interface KpiMetric {
  _id: string;
  metricKey: TKpiMetricKey;
  date: string;
  value: number;
  unit?: string;
  source: TKpiSource;
  manualToolUsed?: string;
  createdAt: string;
}

export type TPageRole = "entry" | "exit" | "both";

export interface LandingPageMetric {
  _id: string;
  url: string;
  sessions: number;
  users?: number;
  bounceRate?: number;
  avgEngagementTime?: number;
  conversions?: number;
  device?: "desktop" | "mobile" | "tablet";
  pageRole?: TPageRole;
  exits?: number;
  date: string;
  source: TKpiSource;
  createdAt: string;
}

export interface PageSpeedSnapshot {
  _id: string;
  pageUrl: string;
  mobileScore?: number;
  desktopScore?: number;
  checkedAt: string;
  source: "manual" | "pageSpeedInsightsApi";
}

export interface ClarityLink {
  _id: string;
  pageUrl: string;
  clarityProjectId?: string;
  clarityViewUrl: string;
  lastCheckedAt?: string;
}

export interface FunnelStep {
  stage: string;
  value: number;
  dropOffPercent: number;
}

export interface TrafficSummary {
  organicSessions30d: number;
  zeroClickGap: number;
  avgConversionRate: number | null;
  landingPageCount: number;
}

export type TBacklinkStatus = "live" | "lost" | "toxic" | "disavowed";
export type TBacklinkType = "dofollow" | "nofollow";

export interface Backlink {
  _id: string;
  referringDomain: string;
  targetUrl: string;
  anchorText?: string;
  domainRating?: number;
  checkedVia?: string;
  checkedAt?: string;
  firstSeen?: string;
  lastSeen?: string;
  status: TBacklinkStatus;
  linkType: TBacklinkType;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BacklinkSummary {
  referringDomains: number;
  latestDomainRating: number | null;
  latestCheckedAt: string | null;
  toxicCount: number;
  lostCount: number;
}

export type TReportModule = "tasks" | "keywords" | "traffic" | "backlinks";

export interface MarketingReportTemplate {
  _id: string;
  name: string;
  moduleSelection: TReportModule[];
  createdAt: string;
}

export interface MarketingReportSnapshot {
  _id: string;
  name: string;
  periodStart: string;
  periodEnd: string;
  templateId?: string;
  templateName?: string;
  moduleSelection: TReportModule[];
  sections: Record<string, Record<string, unknown>>;
  generatedByName?: string;
  generatedAt: string;
  shareToken?: string | null;
}

export interface MarketingActivityLogEntry {
  _id: string;
  module: string;
  action: string;
  entityType: string;
  entityId?: string;
  summary: string;
  previousValue?: unknown;
  newValue?: unknown;
  actorName?: string;
  createdAt: string;
}

export interface MarketingTrashRecord {
  _id: string;
  entityType: "keyword" | "backlink" | "reportTemplate" | "localListing" | "competitor" | "contentItem";
  entityLabel: string;
  snapshotJson: Record<string, unknown>;
  deletedByName?: string;
  deletedAt: string;
  purgeAt: string;
  restoredAt?: string | null;
}

export type TCwvStatus = "pass" | "fail" | "unknown";
export type TOnPageIssueType =
  | "brokenLink"
  | "brokenImage"
  | "orphanPage"
  | "redirectChain"
  | "duplicateTitle"
  | "duplicateMetaDescription"
  | "missingAltText"
  | "thinContent"
  | "badSlug"
  | "missingCanonical"
  | "conflictingCanonical";
export type TIssueStatus = "open" | "fixed";
export type TSchemaType =
  | "Product"
  | "Organization"
  | "Breadcrumb"
  | "FAQ"
  | "LocalBusiness"
  | "Speakable"
  | "QAPage"
  | "Dataset"
  | "Article"
  | "Review"
  | "Website"
  | "ItemList"
  | "HowTo"
  | "Person"
  | "DefinedTerm";
export type TSchemaStatus = "implemented" | "partial" | "missing";

export interface JsErrorEntry {
  message: string;
  pageUrl?: string;
  detectedAt: string;
}

export interface TechnicalSnapshot {
  _id: string;
  cwvMobileStatus: TCwvStatus;
  cwvDesktopStatus: TCwvStatus;
  clsMobile?: number;
  lcpMobile?: number;
  inpMobile?: number;
  clsDesktop?: number;
  lcpDesktop?: number;
  inpDesktop?: number;
  indexedPages?: number;
  excludedPages?: number;
  sitemapStatus?: string;
  sitemapLastSubmitted?: string;
  robotsStatus?: string;
  sslExpiryDate?: string;
  jsErrors?: JsErrorEntry[];
  notes?: string;
  checkedByName?: string;
  checkedAt: string;
}

export interface StructuredDataTest {
  _id: string;
  pageUrl: string;
  schemaType: TSchemaType;
  passed: boolean;
  notes?: string;
  testedAt: string;
}

export interface ValidatorResult {
  url: string;
  passed: boolean;
  issues: string[];
  checkedAt: string;
}

export interface OnPageIssue {
  _id: string;
  type: TOnPageIssueType;
  pageUrl: string;
  targetUrl?: string;
  detail?: string;
  taskRef?: string;
  detectedAt: string;
  status: TIssueStatus;
}

export interface RedirectRule {
  _id: string;
  fromPath: string;
  toPath: string;
  statusCode: 301 | 302;
  isActive: boolean;
  notes?: string;
  createdAt: string;
}

export interface SchemaCoverageItem {
  _id: string;
  schemaType: TSchemaType;
  status: TSchemaStatus;
  notes?: string;
  lastCheckedAt?: string;
}

export interface TechnicalSeoBanner {
  total: number;
  doneCount: number;
  allDone: boolean;
}

export interface TechnicalSeoSummary {
  latest: TechnicalSnapshot | null;
  openIssues: number;
  activeRedirects: number;
  schemaCoveragePercent: number;
}

export type TNapStatus = "consistent" | "inconsistent" | "pending";

export interface LocalListing {
  _id: string;
  platform: string;
  name: string;
  address?: string;
  phone?: string;
  napStatus: TNapStatus;
  napIssueDetail?: string;
  reviewCount?: number;
  avgRating?: number;
  postingCadence?: string;
  isGbpVerified?: boolean;
  lastCheckedAt?: string;
  notes?: string;
  createdAt: string;
}

export interface LocalSeoSummary {
  gbpVerified: boolean;
  napIssues: number;
  totalReviews: number;
  citationCoverage: number;
}

export type TSurfaceType = "category" | "productTemplate" | "sellerProfile";
export type TIndexingStatus = "indexed" | "noindex" | "pending";
export type TMarketplaceSchemaStatus = "implemented" | "partial" | "missing";

export interface MarketplaceSurface {
  _id: string;
  surfaceType: TSurfaceType;
  label: string;
  url?: string;
  indexingStatus: TIndexingStatus;
  schemaStatus: TMarketplaceSchemaStatus;
  owner?: string;
  priority?: "Critical" | "High" | "Medium" | "Low";
  taskRef?: string;
  notes?: string;
  createdAt: string;
}

export interface ProductDataQuality {
  totalLiveProducts: number;
  missingBrand: number;
  missingImages: number;
  missingDescription: number;
  outOfStock: number;
  schemaCoveragePercent: number;
  note: string;
}

export interface RfqStats {
  total: number;
  byStatus: { pending: number; contacted: number; resolved: number };
  topProducts: Array<{ productId: string; productName: string; submissions: number }>;
}

export interface MarketplaceSeoSummary {
  indexedCategories: number;
  totalCategories: number;
  schemaCoveragePercent: number;
  rfqSubmissions: number;
}

export type TAiEngine = "chatgpt" | "gemini" | "perplexity" | "aiOverview";
export type TRecommendationStatus = "open" | "actioned";

export interface AiVisibilityCheck {
  _id: string;
  queryText: string;
  engine: TAiEngine;
  brandMentioned: boolean;
  citedUrl?: string;
  screenshotUrl?: string;
  verificationNotes?: string;
  checkedAt: string;
  checkedByName: string;
}

export interface AiPromptLibraryItem {
  _id: string;
  promptText: string;
  engine: TAiEngine;
  category?: string;
  createdAt: string;
}

export interface AiRecommendationLogEntry {
  _id: string;
  aiVisibilityCheckId: string | AiVisibilityCheck;
  recommendation: string;
  status: TRecommendationStatus;
  createdAt: string;
}

export interface GeoAiSummary {
  visibilityScore: number;
  citationCount: number;
  aiReferralSessions30d: number;
  checksLast30d: number;
  byEngine: Record<string, { total: number; mentioned: number }>;
}

export interface CompetitorKeywordGap {
  keyword: string;
  competitorRank?: number;
  ourRank?: number;
}

export interface CompetitorTrafficSnapshot {
  date: string;
  estMonthlyTraffic: number;
}

export type TPageSpotCheckType = "new" | "reindexed" | "removed";

export interface CompetitorPageSpotCheck {
  url: string;
  type: TPageSpotCheckType;
  note?: string;
  checkedAt: string;
}

export interface Competitor {
  _id: string;
  domain: string;
  domainRating?: number;
  estMonthlyTraffic?: number;
  trafficHistory?: CompetitorTrafficSnapshot[];
  categories?: string[];
  brands?: string[];
  productCount?: number;
  blogCount?: number;
  strengths?: string;
  weaknesses?: string;
  notes?: string;
  screenshotUrls?: string[];
  keywordGaps?: CompetitorKeywordGap[];
  pageSpotChecks?: CompetitorPageSpotCheck[];
  pricingNotes?: string;
  schemaMarkupPresence?: string;
  technologyStack?: string[];
  lastReviewedAt?: string;
  lastCheckedBy?: string;
  isStale: boolean;
  createdAt: string;
}

export interface CompetitorSummary {
  total: number;
  staleCount: number;
  keywordGapCount: number;
}

export type TContentType = "blog" | "buyingGuide" | "faq" | "comparison";
export type TEditorialStatus = "draft" | "review" | "approved" | "published" | "archived";

export interface ContentItem {
  _id: string;
  title: string;
  type: TContentType;
  targetKeyword?: string;
  editorialStatus: TEditorialStatus;
  effectiveStatus: TEditorialStatus;
  blogPostId?: string;
  ownerLabel?: string;
  reviewerLabel?: string;
  wordCount?: number;
  reviewDueDate?: string;
  isNicheAligned?: boolean;
  grammarChecked?: boolean;
  linkedPost: {
    _id: string;
    title: string;
    slug: string;
    status: "draft" | "published";
    views: number;
    publishedAt?: string;
  } | null;
  createdAt: string;
}

export interface ContentScores {
  wordCount: number;
  headingCount: number;
  keywordDensityPercent: number | null;
  internalLinkCount: number;
  externalLinkCount: number;
  readabilityScore: number;
  seoScore: number;
  freshnessScore: number;
  freshnessNote: string;
}

export interface ContentRevision {
  _id: string;
  contentItemId: string;
  changedByName?: string;
  changedAt: string;
  fieldChanged: string;
  previousValue?: unknown;
  newValue?: unknown;
}

export interface ContentSummary {
  totalPlanned: number;
  totalLinked: number;
  nicheRework: number;
}

export interface BuyingGuideCoverage {
  total: number;
  published: number;
}

export type TLeadSourceType = "contactForm" | "inquiry" | "manual";
export type TPipelineStage = "New" | "Contacted" | "Qualified" | "Quoted" | "Won" | "Lost";
export type TLeadActivityType = "callNote" | "emailNote" | "whatsappNote" | "stageChange" | "reminderSet";

export interface Lead {
  _id: string;
  sourceType: TLeadSourceType;
  sourceContactId?: string;
  sourceInquiryId?: string;
  name: string;
  email?: string;
  phone?: string;
  companyName?: string;
  productName?: string;
  message?: string;
  pipelineStage: TPipelineStage;
  assigneeLabel?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LeadActivity {
  _id: string;
  leadId: string;
  type: TLeadActivityType;
  body?: string;
  previousStage?: TPipelineStage;
  newStage?: TPipelineStage;
  remindAt?: string;
  actorName?: string;
  createdAt: string;
}

export interface LeadDetail {
  lead: Lead;
  activities: LeadActivity[];
}

export interface LeadSummary {
  total: number;
  byStage: Record<TPipelineStage, number>;
  newThisWeek: number;
}

export type TEventType =
  | "pageView"
  | "search"
  | "categoryClick"
  | "productClick"
  | "inquiry"
  | "whatsappClick"
  | "callClick"
  | "addToCart"
  | "removeFromCart"
  | "checkout"
  | "purchase"
  | "downloadBrochure"
  | "catalogDownload"
  | "vendorRegistration";

export interface EventLogEntry {
  _id: string;
  sessionId?: string;
  userId?: string;
  eventType: TEventType;
  pageUrl?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface EventLogSummary {
  total30d: number;
  byType: Record<string, number>;
  uniqueSessions: number;
}

export type TCampaignChannel =
  | "google"
  | "meta"
  | "linkedin"
  | "whatsapp"
  | "email"
  | "sms"
  | "marketplacePromotion";

export interface Campaign {
  _id: string;
  channel: TCampaignChannel;
  name: string;
  budget?: number;
  spend: number;
  clicks?: number;
  impressions?: number;
  cpc?: number;
  cpm?: number;
  leads?: number;
  sales: number;
  roi?: number;
  roas?: number;
  dateStart: string;
  dateEnd: string;
  linkedKeywordId?: string;
  linkedLandingPage?: string;
  source: "manual";
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignChannelStat {
  channel: TCampaignChannel;
  spend: number;
  sales: number;
  count: number;
}

export interface CampaignSummary {
  totalSpend: number;
  totalSales: number;
  avgRoas: number | null;
  activeCampaigns: number;
  byChannel: CampaignChannelStat[];
}

export interface JourneyFunnelStep {
  stage: string;
  value: number;
  dropOffPercent: number;
}

export interface JourneyFunnel {
  steps: JourneyFunnelStep[];
  hasData: boolean;
  trackedStages: string[];
  untrackedNote: string;
}

export interface JourneyEntryOverview {
  channelBreakdownAvailable: boolean;
  deviceBreakdownAvailable: boolean;
  note: string;
}

export interface AttributionBySource {
  revenue: number;
  orders: number;
}

export interface AttributionDataQuality {
  totalOrders: number;
  leadMatchedOrders: number;
  utmMatchedOrders: number;
  utmCoveragePercent: number;
}

export interface AttributionRevenue {
  model: string;
  modelNote: string;
  dataQuality: AttributionDataQuality;
  totalRevenue: number;
  totalOrders: number;
  leadMatchedRevenue: number;
  leadMatchedOrders: number;
  bySource: Record<string, AttributionBySource>;
}

export interface VendorScoreWeights {
  _id: string;
  sales: number;
  productViews: number;
  inquiries: number;
  conversionRate: number;
}

export interface VendorMetric {
  sellerEmail: string;
  sellerName: string;
  productCount: number;
  productsViewed: number;
  inquiries: number;
  revenue: number;
  orderCount: number;
  conversionRate: number;
  vendorGrowthScore: number;
}

export interface VendorAnalyticsSummary {
  totalVendors: number;
  avgScore: number;
  topVendor: VendorMetric | null;
}

export interface ProductRankItem {
  _id: string;
  name: string;
  viewCount: number;
  wishlistCount: number;
  stockQuantity: number;
  lowStockThreshold?: number;
  revenue: number;
  seoScore: number;
}

export interface ProductRankings {
  mostViewed: ProductRankItem[];
  mostWishlisted: ProductRankItem[];
  highestRevenue: ProductRankItem[];
  lowPerforming: ProductRankItem[];
  inventoryRisk: { lowStock: ProductRankItem[]; deadStock: ProductRankItem[] };
  untrackedMetrics: { mostShared: null; mostCompared: null; note: string };
}

export interface ProductPerformanceSummary {
  totalProducts: number;
  totalRevenue: number;
  lowStockCount: number;
  totalViews: number;
}

export interface VendorLifecycle {
  pending: number;
  approved: number;
  rejected: number;
  recent: Array<{ _id: string; email: string; productType: string; status: string; createdAt: string }>;
}

export interface VendorActivity {
  totalVendors: number;
  active: number;
  inactive: number;
  note: string;
}

export interface VendorRating {
  sellerEmail: string;
  name?: string;
  rating: number | null;
  totalReviews: number;
  verified: boolean;
}

export interface VendorLeadCount {
  sellerEmail: string;
  sellerName?: string;
  leadCount: number;
}

export interface MarketplaceAnalyticsSummary {
  pendingApprovals: number;
  totalVendors: number;
  activeVendors: number;
}

export interface RevenueMetrics {
  revenue: number;
  profit: null;
  profitNote: string;
  orderCount: number;
  avgOrderValue: number;
  repeatPurchaseRate: number;
  clv: number;
  cac: number | null;
  ltvToCacRatio: number | null;
  marketingRoi: number | null;
  campaignSpend: number;
  newCustomerCount: number;
}

export type TNotificationType =
  | "taskOverdue"
  | "taskBlocked"
  | "rankDrop"
  | "sslExpiring"
  | "contentReviewDue"
  | "automationTriggered"
  | "leadFollowUp";
export type TNotificationSeverity = "critical" | "high" | "medium" | "low";

export interface MarketingNotification {
  _id: string;
  type: TNotificationType;
  severity: TNotificationSeverity;
  title: string;
  message: string;
  entityType?: string;
  entityId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationPreference {
  _id: string;
  type: TNotificationType;
  isEnabled: boolean;
}

export type TAiRecommendationStatus = "open" | "actioned";

export interface AiRecommendation {
  _id: string;
  triggerMetric: string;
  triggerValue: string;
  title: string;
  suggestedActions: string[];
  relatedModule: string;
  relatedEntityId?: string;
  status: TAiRecommendationStatus;
  createdAt: string;
}

export interface AiAssistantSummary {
  open: number;
  actioned: number;
}

export type TAutomationTriggerType = "trafficDrop" | "rankDrop" | "taskOverdue" | "sslExpiring";
export type TAutomationActionType = "notify" | "createTask";

export interface AutomationAction {
  type: TAutomationActionType;
  priority?: "Critical" | "High" | "Medium" | "Low";
}

export interface AutomationRule {
  _id: string;
  name: string;
  triggerType: TAutomationTriggerType;
  thresholdPercent?: number;
  thresholdPositions?: number;
  thresholdDays?: number;
  actions: AutomationAction[];
  isActive: boolean;
  lastTriggeredAt?: string;
  createdAt: string;
}

export type TBusinessTypeSegment =
  | "retail"
  | "dealer"
  | "distributor"
  | "wholesaler"
  | "manufacturer"
  | "exporter"
  | "governmentBuyer";
export type TBehavioralSegment = "repeatCustomer" | "inactiveCustomer" | "vipCustomer";
export type TSegment = TBusinessTypeSegment | TBehavioralSegment;

export interface CustomerSegmentTag {
  _id: string;
  userId: string | { _id: string; name?: string; email?: string };
  segment: TSegment;
  isComputed: boolean;
  computedAt?: string;
  createdAt: string;
}

export interface SegmentationSummary {
  totalTagged: number;
  bySegment: Record<string, number>;
}

export interface RevenueForecast {
  projectedNext30d: number | null;
  growthRate: number | null;
  method: string;
  note: string;
}

export interface ExecutiveSummary {
  revenue: RevenueMetrics;
  traffic: TrafficSummary;
  leads: LeadSummary;
  vendors: VendorAnalyticsSummary;
  aiVisibility: GeoAiSummary;
  forecast: RevenueForecast;
  seoTasksCompletedPercent: number;
}

export interface SystemHealth {
  server: {
    uptimeSeconds: number;
    nodeVersion: string;
    memoryUsedMb: number;
    memoryTotalMb: number;
  };
  database: {
    status: string;
    isHealthy: boolean;
  };
  cronJobs: {
    configured: string[];
    note: string;
  };
  notInstrumented: string[];
  notInstrumentedNote: string;
}

export type TIntegrationProvider =
  | "ga4"
  | "gsc"
  | "bingWebmaster"
  | "gbp"
  | "merchantCenter"
  | "googleAds"
  | "metaMarketing"
  | "linkedinMarketing"
  | "gtm";
export type TIntegrationStatus = "notConnected" | "connected" | "error";

export interface IntegrationConnection {
  _id: string;
  provider: TIntegrationProvider;
  label: string;
  status: TIntegrationStatus;
  authType: string;
  cadence: string;
  lastSyncedAt?: string;
  notes?: string;
}

export interface FreeToolReference {
  category: string;
  name: string;
  url: string;
  note: string;
}

export type TBackupStatus = "completed" | "failed";

export interface BackupRecord {
  _id: string;
  status: TBackupStatus;
  fileUrl?: string;
  sizeBytes?: number;
  collectionCounts?: Record<string, number>;
  errorMessage?: string;
  createdByName?: string;
  createdAt: string;
}

export interface MarketingSearchResult {
  module: string;
  label: string;
  sublabel?: string;
  href: string;
}
