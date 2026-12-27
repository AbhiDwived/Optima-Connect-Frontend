"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Activity,
  Footprints,
  Store,
  UserCheck,
  ShieldCheck,
  Package,
  Archive,
  Link2,
  ClipboardList,
  Boxes,
  Tags,
  Layers,
  Award,
  Share2,
  ShoppingBag,
  Receipt,
  RotateCcw,
  Truck,
  MessageSquareQuote,
  Mail,
  IndianRupee,
  TrendingUp,
  CreditCard,
  Percent,
  BadgeCheck,
  TicketPercent,
  Image,
  FileText,
  ReceiptText,
  Newspaper,
  Clock,
  Star,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";

interface AdminSidebarProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: {
    text: string;
    variant: "pulse" | "solid";
  };
  aliases?: string[];
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: "Overview",
    items: [
      {
        label: "Dashboard",
        href: "/dashboard/admin",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "User Management",
    items: [
      {
        label: "Users",
        href: "/dashboard/admin/users",
        icon: Users,
      },
      {
        label: "Active IDs (Live)",
        href: "/dashboard/admin/active-users",
        icon: Activity,
        badge: { text: "Live", variant: "pulse" },
      },
      {
        label: "Customer Journeys",
        href: "/dashboard/admin/customer-journey",
        icon: Footprints,
        badge: { text: "Live", variant: "solid" },
      },
    ],
  },
  {
    title: "Seller Management",
    items: [
      {
        label: "Sellers",
        href: "/dashboard/admin/sellers",
        icon: Store,
        aliases: ["/dashboard/admin/seller-management"],
      },
      {
        label: "Seller Requests",
        href: "/dashboard/admin/sellerrequest",
        icon: UserCheck,
      },
      {
        label: "Seller Validity",
        href: "/dashboard/admin/seller-validtill",
        icon: ShieldCheck,
      },
    ],
  },
  {
    title: "Product Catalog",
    items: [
      {
        label: "Products",
        href: "/dashboard/admin/products",
        icon: Package,
      },
      {
        label: "Inactive & Draft",
        href: "/dashboard/admin/inactive-draft",
        icon: Archive,
      },
      {
        label: "Deleted Products",
        href: "/dashboard/admin/deleted-products",
        icon: Trash2,
      },
      {
        label: "Product Requests",
        href: "/dashboard/admin/products-request",
        icon: ClipboardList,
      },
      {
        label: "Inventory",
        href: "/dashboard/admin/inventory",
        icon: Boxes,
      },
      {
        label: "Categories",
        href: "/dashboard/admin/categories",
        icon: Tags,
      },
      {
        label: "Sub-Categories",
        href: "/dashboard/admin/sub-categories",
        icon: Layers,
      },
      {
        label: "Brands",
        href: "/dashboard/admin/brands",
        icon: Award,
      },
      {
        label: "Product Slugs",
        href: "/dashboard/admin/slugs",
        icon: Link2,
      },
      {
        label: "Sub Slugs",
        href: "/dashboard/admin/subslugs",
        icon: Link2,
      },
      {
        label: "Affiliate Products",
        href: "/dashboard/admin/affiliate-products",
        icon: Share2,
      },
    ],
  },
  {
    title: "Orders & Fulfillment",
    items: [
      {
        label: "Orders",
        href: "/dashboard/admin/orders",
        icon: ShoppingBag,
      },
      {
        label: "Return & Refund",
        href: "/dashboard/admin/return",
        icon: RotateCcw,
      },
      {
        label: "Shiprocket Logistics",
        href: "/dashboard/admin/shiprocket",
        icon: Truck,
      },
    ],
  },
  {
    title: "Inquiries & Leads",
    items: [
      {
        label: "Quotations",
        href: "/dashboard/admin/quotations",
        icon: ReceiptText,
        aliases: [
          "/dashboard/admin/quotations/create",
          "/dashboard/admin/bulk-quotations",
          "/dashboard/admin/bulk-quotations/create",
        ],
      },
      {
        label: "Bulk Order Inquiries",
        href: "/dashboard/admin/inquiries",
        icon: MessageSquareQuote,
      },
      {
        label: "Contact Messages",
        href: "/dashboard/admin/contacts",
        icon: Mail,
      },
      {
        label: "Reviews",
        href: "/dashboard/admin/reviews",
        icon: Star,
      },
    ],
  },
  {
    title: "Sales Management",
    items: [
      {
        label: "Platform Revenue",
        href: "/dashboard/admin/revenue",
        icon: IndianRupee,
      },
      {
        label: "Sales Analytics",
        href: "/dashboard/admin/sales",
        icon: TrendingUp,
      },
      {
        label: "Not Dispatched",
        href: "/dashboard/admin/sales?tab=items",
        icon: Clock,
      },
      {
        label: "Purchase Orders",
        href: "/dashboard/admin/purchase",
        icon: Receipt,
      },
      {
        label: "Seller Withdrawals",
        href: "/dashboard/admin/withdrawals",
        icon: CreditCard,
      },
      {
        label: "Commission Management",
        href: "/dashboard/admin/commission",
        icon: Percent,
      },
      {
        label: "Subscription Requests",
        href: "/dashboard/admin/subscription-requests",
        icon: BadgeCheck,
      },
    ],
  },
  {
    title: "Marketing & Promotions",
    items: [
      {
        label: "Discount Coupons",
        href: "/dashboard/admin/coupons",
        icon: TicketPercent,
      },
      {
        label: "Banner Management",
        href: "/dashboard/admin/banner",
        icon: Image,
      },
    ],
  },
  {
    title: "Content & CMS",
    items: [
      {
        label: "Page Content",
        href: "/dashboard/admin/content",
        icon: FileText,
        aliases: ["/dashboard/marketing/content"],
      },
      {
        label: "Blog Management",
        href: "/dashboard/admin/blog",
        icon: Newspaper,
      },
    ],
  },
  {
    title: "Store Settings",
    items: [
      {
        label: "Store Profile",
        href: "/dashboard/admin/store-profile",
        icon: Store,
      },
    ],
  },
];

const isItemActive = (
  pathname: string,
  searchParams: ReturnType<typeof useSearchParams>,
  item: NavItem
): boolean => {
  if (item.href.includes("?")) {
    const [itemPath, itemQuery] = item.href.split("?");
    if (pathname !== itemPath) return false;
    const expectedParams = new URLSearchParams(itemQuery);
    for (const [k, v] of expectedParams.entries()) {
      if (searchParams.get(k) !== v) return false;
    }
    return true;
  }

  if (item.href === "/dashboard/admin/sales") {
    if (pathname === "/dashboard/admin/sales" && searchParams.get("tab") === "items") {
      return false;
    }
  }

  if (pathname === item.href) return true;
  if (item.aliases?.some((alias) => pathname.startsWith(alias))) return true;
  if (item.href !== "/dashboard/admin" && pathname.startsWith(item.href + "/")) {
    return true;
  }
  return false;
};

const AdminSidebar = ({ isOpen, setIsOpen }: AdminSidebarProps) => {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pendingReviewsCount, setPendingReviewsCount] = React.useState<number>(0);

  React.useEffect(() => {
    const apiBase = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
    if (!apiBase) return;
    let cancelled = false;
    fetch(`${apiBase}/reviews/admin/pending-count`, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!cancelled && typeof json?.data?.count === "number") {
          setPendingReviewsCount(json.data.count);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return (
    <>
      {/* Mobile backdrop */}
      <div
        className={`fixed inset-0 top-[62px] bg-black/40 z-20 transition-opacity duration-300 md:hidden ${
          isOpen ? "opacity-100 visible" : "opacity-0 invisible pointer-events-none"
        }`}
        onClick={() => setIsOpen(false)}
      />

      {/* Sidebar container */}
      <aside
        className={`fixed top-[62px] left-0 h-[calc(100vh-62px)] w-64 z-30 bg-white border-r border-gray-200/80 shadow-sm flex flex-col transform transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0`}
      >
        {/* Mobile Header */}
        <div className="flex md:hidden items-center justify-between px-4 py-3 border-b border-gray-200 bg-gray-50 flex-shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#F6550C]" />
            <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider">
              Admin Navigation
            </span>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-200/60 transition"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 p-3 space-y-5 text-sm overflow-y-auto">
          {NAV_SECTIONS.map((section) => (
            <div key={section.title}>
                <p className="text-[11px] font-bold text-gray-600 uppercase tracking-wider px-2.5 mb-1.5">
                  {section.title}
                </p>
                <div className="space-y-0.5">
                  {section.items.map((item) => {
                    const active = isItemActive(pathname, searchParams, item);
                    const Icon = item.icon;

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setIsOpen(false)}
                        className={`group flex items-center justify-between px-2.5 py-2 rounded-lg font-medium text-xs transition-all duration-150 ${
                          active
                            ? "bg-[#F6550C]/10 text-[#F6550C] font-semibold"
                            : "text-gray-600 hover:text-gray-900 hover:bg-gray-100/80"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            size={16}
                            className={`shrink-0 transition-colors ${
                              active
                                ? "text-[#F6550C]"
                                : "text-gray-400 group-hover:text-gray-600"
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </span>

                        {item.href === "/dashboard/admin/reviews" && pendingReviewsCount > 0 && (
                          <span className="ml-2 shrink-0 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                            {pendingReviewsCount}
                          </span>
                        )}

                        {item.badge && item.badge.variant === "pulse" && (
                          <span className="flex items-center gap-1 shrink-0 ml-2">
                            <span className="relative flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                            </span>
                            <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded-full border border-emerald-200">
                              {item.badge.text}
                            </span>
                          </span>
                        )}

                        {item.badge && item.badge.variant === "solid" && (
                          <span className="ml-2 shrink-0 text-[9px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-full border border-emerald-200">
                            {item.badge.text}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))
          }
        </nav>
      </aside>
    </>
  );
};

export default AdminSidebar;
