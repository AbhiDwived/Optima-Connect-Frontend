import {
  FaTasks,
  FaSearch,
  FaChartArea,
  FaTools,
  FaLink,
  FaMapMarkerAlt,
  FaStore,
  FaRobot,
  FaUserFriends,
  FaPenNib,
  FaFileAlt,
  FaBell,
  FaHistory,
  FaCog,
  FaImage,
  FaBlog,
  FaAddressBook,
  FaChartLine,
  FaBullhorn,
  FaRoute,
  FaChartPie,
  FaStoreAlt,
  FaBoxes,
  FaProjectDiagram,
  FaCoins,
  FaMagic,
  FaUserTag,
  FaTachometerAlt,
  FaHeartbeat,
} from "react-icons/fa";

export interface NavLink {
  href: string;
  label: string;
  icon: React.ElementType;
  soon?: boolean;
}

export interface NavGroup {
  label: string;
  links: NavLink[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Task Management",
    links: [{ href: "/dashboard/marketing/seo-tasks", label: "SEO Task Tracker", icon: FaTasks }],
  },
  {
    label: "Performance & Rankings",
    links: [
      { href: "/dashboard/marketing/keywords", label: "Keyword Rank Tracking", icon: FaSearch },
      { href: "/dashboard/marketing/traffic", label: "Traffic & Conversions", icon: FaChartArea },
      { href: "/dashboard/marketing/technical-seo", label: "Technical SEO Health", icon: FaTools },
      { href: "/dashboard/marketing/backlinks", label: "Backlinks / Off-Page", icon: FaLink },
    ],
  },
  {
    label: "Local & Marketplace",
    links: [
      { href: "/dashboard/marketing/local-seo", label: "Local SEO", icon: FaMapMarkerAlt },
      { href: "/dashboard/marketing/marketplace-seo", label: "Marketplace SEO", icon: FaStore },
    ],
  },
  {
    label: "AI & Competitive",
    links: [
      { href: "/dashboard/marketing/geo-ai", label: "GEO / AI Visibility", icon: FaRobot },
      { href: "/dashboard/marketing/competitors", label: "Competitor Analysis", icon: FaUserFriends },
    ],
  },
  {
    label: "Content & Reporting",
    links: [
      { href: "/dashboard/marketing/content", label: "Content Pipeline", icon: FaPenNib },
      { href: "/dashboard/marketing/reports", label: "Reporting & Export", icon: FaFileAlt },
    ],
  },
  {
    label: "Content",
    links: [
      { href: "/dashboard/marketing/banner", label: "Banner Management", icon: FaImage },
      { href: "/dashboard/marketing/blog", label: "Blog Management", icon: FaBlog },
    ],
  },
  {
    label: "Growth & Campaigns",
    links: [
      { href: "/dashboard/marketing/campaigns", label: "Campaign Manager", icon: FaBullhorn },
      { href: "/dashboard/marketing/automation", label: "Marketing Automation", icon: FaMagic },
    ],
  },
  {
    label: "CRM & Customers",
    links: [
      { href: "/dashboard/marketing/leads", label: "Lead CRM", icon: FaAddressBook },
      { href: "/dashboard/marketing/customer-journey", label: "Customer Journey", icon: FaRoute },
      { href: "/dashboard/marketing/events", label: "Event Tracking", icon: FaChartLine },
      { href: "/dashboard/marketing/segments", label: "Customer Segmentation", icon: FaUserTag },
    ],
  },
  {
    label: "Marketplace Growth",
    links: [
      { href: "/dashboard/marketing/vendor-analytics", label: "Vendor Analytics", icon: FaStoreAlt },
      { href: "/dashboard/marketing/product-performance", label: "Product Performance", icon: FaBoxes },
      { href: "/dashboard/marketing/marketplace-analytics", label: "Marketplace Analytics", icon: FaProjectDiagram },
    ],
  },
  {
    label: "Intelligence & Automation",
    links: [
      { href: "/dashboard/marketing/attribution", label: "Sales Attribution", icon: FaChartPie },
      { href: "/dashboard/marketing/ai-assistant", label: "AI Marketing Assistant", icon: FaRobot },
    ],
  },
  {
    label: "Executive & Revenue",
    links: [
      { href: "/dashboard/marketing/revenue", label: "Revenue Analytics", icon: FaCoins },
      { href: "/dashboard/marketing/executive", label: "Executive Dashboard", icon: FaTachometerAlt },
    ],
  },
  {
    label: "Operations",
    links: [
      { href: "/dashboard/marketing/notifications", label: "Notifications & Alerts", icon: FaBell },
      { href: "/dashboard/marketing/activity", label: "Activity Log & Audit Trail", icon: FaHistory },
      { href: "/dashboard/marketing/settings", label: "Integrations & Settings", icon: FaCog },
      { href: "/dashboard/marketing/system-health", label: "System Health", icon: FaHeartbeat },
    ],
  },
];

export const ALL_NAV_LINKS: NavLink[] = NAV_GROUPS.flatMap((g) => g.links);
