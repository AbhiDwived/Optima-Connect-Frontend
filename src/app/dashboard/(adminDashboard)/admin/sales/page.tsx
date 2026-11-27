"use client";

import React, { useEffect, useState, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getUrlParam, getUrlNumberParam, updateUrlParams } from "@/lib/utils/urlParams";
import Axios from "axios";
import Loading from "@/app/components/ui/Loading";
import toast from "@/app/lib/toast";
import { RootState } from "@/app/lib/redux/store";
import { useSelector } from "react-redux";
import WithAuth from "@/lib/utils/withAuth";
import ExcelJS from "exceljs";
import { getOrderFinancialSummary } from "../orders/orderFinancials";
import {
  Copy,
  Search,
  RotateCcw,
  IndianRupee,
  Truck,
  Layers,
  CreditCard,
  Building2,
  SlidersHorizontal,
  X,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  PackageCheck,
  FileText,
  Eye,
  Mail,
  Phone,
  ArrowUpDown,
  FileSpreadsheet,
  Store,
  Tag,
  Percent,
  Calendar,
  CalendarDays,
  Download,
  CalendarCheck,
  Package,
  CheckSquare,
  ExternalLink,
} from "lucide-react";
import TrackingStatus from "../../../(sellerDashboard)/seller/components/TrackingStatus";
import OrderTrackingModal from "../../../(sellerDashboard)/seller/components/OrderTrackingModal";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const formatToDDMMYYYY = (dateStr: string | undefined): string => {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const [y, m, d] = parts;
    return `${d.padStart(2, "0")}/${m.padStart(2, "0")}/${y}`;
  }
  return dateStr;
};

const formatOrderDateParts = (date: string | Date | undefined) => {
  if (!date) return { dateStr: "N/A", timeStr: "" };
  const d = new Date(date);
  if (isNaN(d.getTime())) return { dateStr: "N/A", timeStr: "" };
  const day = String(d.getDate()).padStart(2, "0");
  const month = d.toLocaleDateString("en-GB", { month: "short" });
  const year = String(d.getFullYear()).slice(-2);
  const time = d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  return { dateStr: `${day}-${month}-${year}`, timeStr: time };
};

const formatCurrency = (amount: number | undefined | null): string => {
  if (amount === undefined || amount === null || isNaN(amount)) return "₹0.00";
  return `₹${Number(amount).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const getOrderItemImage = (item: any): string | null => {
  if (!item) return null;
  if (Array.isArray(item.productImage) && item.productImage.length > 0 && typeof item.productImage[0] === "string") {
    return item.productImage[0];
  }
  if (typeof item.productImage === "string" && item.productImage.trim() !== "") {
    return item.productImage;
  }
  if (Array.isArray(item.productImages) && item.productImages.length > 0 && typeof item.productImages[0] === "string") {
    return item.productImages[0];
  }
  if (typeof item.image === "string" && item.image.trim() !== "") {
    return item.image;
  }
  if (item.productDetails) {
    if (Array.isArray(item.productDetails.productImages) && item.productDetails.productImages.length > 0 && typeof item.productDetails.productImages[0] === "string") {
      return item.productDetails.productImages[0];
    }
    if (Array.isArray(item.productDetails.productImage) && item.productDetails.productImage.length > 0 && typeof item.productDetails.productImage[0] === "string") {
      return item.productDetails.productImage[0];
    }
    if (typeof item.productDetails.image === "string" && item.productDetails.image.trim() !== "") {
      return item.productDetails.image;
    }
  }
  return null;
};

/**
 * Fetches an image URL and converts it to a base64 string for Excel embedding.
 * Prioritizes server-side proxy route with Sharp resizing to eliminate CORS and tainted canvas issues.
 */
const fetchImageAsBase64 = async (
  url: string
): Promise<{ base64: string; extension: "jpeg" | "png" | "gif" } | null> => {
  if (!url || typeof url !== "string" || !url.trim()) return null;
  const cleanUrl = url.trim();

  // 1. Primary: Server-side proxy route with Sharp optimization (bypasses S3 CORS and resizes cleanly)
  try {
    const res = await Axios.get(`/api/proxy-image?url=${encodeURIComponent(cleanUrl)}`);
    if (res.data?.success && res.data?.data?.base64) {
      return {
        base64: res.data.data.base64,
        extension: res.data.data.extension || "png",
      };
    }
  } catch (proxyErr) {
    // Proceed to fallback if proxy request failed
  }

  // 2. Direct fetch fallback
  try {
    const res = await fetch(cleanUrl, { mode: "cors" });
    if (res.ok) {
      const blob = await res.blob();
      const mime = blob.type.toLowerCase();
      const extension = mime.includes("png") ? "png" : mime.includes("gif") ? "gif" : "jpeg";

      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = reader.result as string;
          if (result && result.includes(",")) {
            const base64 = result.split(",")[1];
            resolve({ base64, extension });
          } else {
            resolve(null);
          }
        };
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(blob);
      });
    }
  } catch (err) {
    // Proceed to canvas fallback
  }

  // 3. Canvas fallback
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || img.width || 60;
        canvas.height = img.naturalHeight || img.height || 60;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0);
        const dataUrl = canvas.toDataURL("image/png");
        if (dataUrl && dataUrl.includes(",")) {
          const base64 = dataUrl.split(",")[1];
          resolve({ base64, extension: "png" });
        } else {
          resolve(null);
        }
      } catch (e) {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = cleanUrl;
  });
};

interface ShippingDetails {
  fullName: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  state?: string;
  country?: string;
  gstin?: string;
  pan?: string;
  companyName?: string;
  district?: string;
  deliveryNote?: string;
  pincode?: string;
}

interface OrderItem {
  productId?: string;
  sellerEmail?: string;
  sellerName?: string;
  name?: string;
  productName?: string;
  price?: number;
  finalPrice?: number;
  quantity?: number;
  hsnCode?: string;
  gstRate?: number;
  taxAmount?: number;
  total?: number;
  productImage?: string | string[];
  productImages?: string[];
  image?: string;
}

interface FlatOrderItemRecord {
  orderId: string;
  orderDate: string | Date | undefined;
  createdAt?: string;
  orderStatus: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  itemIndex: number;
  totalItemsInOrder: number;
  productId?: string;
  name: string;
  image?: string | null;
  quantity: number;
  price: number;
  total: number;
  sellerName?: string;
  sellerEmail?: string;
  order: Order;
}

interface Order {
  _id: string;
  id?: string;
  userId?: string;
  userEmail?: string;
  userName?: string;
  userPhone?: string;
  shippingDetails: ShippingDetails;
  orderDate: string;
  createdAt?: string;
  totalAmount?: number;
  totalPrice?: number;
  grandTotal: number;
  shippingCost?: number;
  shiprocketCharges?: number;
  deliveryCharges?: number;
  taxAmount?: number;
  taxType?: "INTRASTATE" | "INTERSTATE";
  cgst?: number;
  sgst?: number;
  igst?: number;
  discountApplied?: number;
  discount?: number;
  status:
    | "Pending"
    | "Processing"
    | "Confirmed"
    | "Shipped"
    | "Picked Up"
    | "Delivered"
    | "Canceled"
    | "Return Requested"
    | "Partially Fulfilled"
    | "Partially Delivered";
  paymentMethod: string;
  transactionId?: string;
  invoiceNumber?: string;
  adminPaymentStatus?:
    | "pending"
    | "received"
    | "paidToSeller"
    | "refund_pending_seller"
    | "refund_pending"
    | "refund_rejected_by_seller"
    | "refunded"
    | "failed"
    | "payment_failed";
  items: OrderItem[];
  awbNumber?: string;
  courierName?: string;
  shiprocketOrderId?: number;
  shiprocketShipmentId?: number;
  dispatchDate?: string | Date;
  shippedAt?: string | Date;
  pickedUpAt?: string | Date;
  deliveredAt?: string | Date;
  manualShippingDetails?: {
    courierName?: string;
    awbNumber?: string;
    trackingLink?: string;
    trackingNumber?: string;
    shippedDate?: string | Date;
    deliveryCharge?: number;
  };
  trackingUrl?: string;
  refundDetails?: any;
  refundAmount?: number;
  netFinalAmount?: number;
}

const getNormalizedPaymentMethod = (
  method: string | undefined
): { type: "COD" | "ONLINE"; label: "COD" | "ONLINE"; bg: string } => {
  const pm = (method || "").toLowerCase().trim();
  if (pm === "cod" || pm.includes("cash")) {
    return {
      type: "COD",
      label: "COD",
      bg: "bg-blue-50 text-blue-700 border-blue-200",
    };
  }
  return {
    type: "ONLINE",
    label: "ONLINE",
    bg: "bg-emerald-50 text-emerald-700 border-emerald-200",
  };
};

const getStatusBadgeStyle = (status: string) => {
  switch (status) {
    case "Delivered":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "Shipped":
      return "bg-purple-50 text-purple-700 border-purple-200";
    case "Picked Up":
      return "bg-indigo-50 text-indigo-700 border-indigo-200";
    case "Processing":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "Confirmed":
      return "bg-sky-50 text-sky-700 border-sky-200";
    case "Pending":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "Canceled":
      return "bg-rose-50 text-rose-700 border-rose-200";
    case "Return Requested":
      return "bg-orange-50 text-orange-700 border-orange-200";
    case "Partially Fulfilled":
    case "Partially Delivered":
      return "bg-teal-50 text-teal-700 border-teal-200";
    default:
      return "bg-gray-50 text-gray-700 border-gray-200";
  }
};

const getPaymentStatusBadge = (order: Order) => {
  const adminStatus = (order.adminPaymentStatus || "").toLowerCase();
  const pm = (order.paymentMethod || "").toLowerCase();

  if (adminStatus === "paidtoseller") {
    return { label: "Paid to Seller", bg: "bg-purple-50 text-purple-700 border-purple-200" };
  }
  if (adminStatus === "received" || adminStatus === "paid") {
    return { label: "Paid / Received", bg: "bg-emerald-50 text-emerald-700 border-emerald-200" };
  }
  if (adminStatus === "refunded") {
    return { label: "Refunded", bg: "bg-teal-50 text-teal-700 border-teal-200" };
  }
  if (adminStatus === "refund_pending" || adminStatus === "refund_pending_seller") {
    return { label: "Refund Pending", bg: "bg-amber-50 text-amber-700 border-amber-200" };
  }
  if (adminStatus === "refund_rejected_by_seller") {
    return { label: "Refund Rejected", bg: "bg-rose-50 text-rose-700 border-rose-200" };
  }
  if (adminStatus === "failed" || adminStatus === "payment_failed") {
    return { label: "Failed", bg: "bg-red-50 text-red-700 border-red-200" };
  }
  if (pm === "cod" || pm.includes("cash")) {
    if (order.status === "Delivered") {
      return { label: "COD Collected", bg: "bg-emerald-50 text-emerald-700 border-emerald-200" };
    }
    return { label: "COD (Pending)", bg: "bg-blue-50 text-blue-700 border-blue-200" };
  }
  if (order.transactionId) {
    return { label: "Paid / Online", bg: "bg-emerald-50 text-emerald-700 border-emerald-200" };
  }
  return { label: "Pending", bg: "bg-amber-50 text-amber-700 border-amber-200" };
};

const getInvoiceNumber = (order: Order): string => {
  if (order.status?.toLowerCase() === 'canceled' || order.status?.toLowerCase() === 'cancelled') {
    return "—";
  }
  if (order.invoiceNumber) return order.invoiceNumber;
  return "—";
};

const getGstNumber = (order: Order): string => {
  const gstin =
    order.shippingDetails?.gstin ||
    (order.shippingDetails as any)?.gstNumber ||
    (order.shippingDetails as any)?.pan ||
    "";
  return gstin && gstin.trim() !== "" ? gstin.trim() : "—";
};

const isOrderPaymentReceived = (order: Order): boolean => {
  if (!order) return false;
  const status = (order.adminPaymentStatus || "").toLowerCase();
  const pm = (order.paymentMethod || "").toLowerCase();

  if (status === "failed" || status === "payment_failed" || status === "refunded") {
    return false;
  }
  if (order.status === "Canceled") {
    return false;
  }

  if (status === "received" || status === "paidtoseller" || status === "paid") {
    return true;
  }

  if (
    ["hdfc", "online", "online payment", "juspay", "cards", "upi", "card", "netbanking", "wallet"].some((m) =>
      pm.includes(m)
    ) &&
    (!!order.transactionId || status === "received" || status === "paidtoseller" || status === "paid")
  ) {
    return true;
  }

  if (
    (pm === "cod" || pm.includes("cash")) &&
    (order.status === "Delivered" || status === "received" || status === "paidtoseller" || status === "paid")
  ) {
    return true;
  }

  return false;
};

/**
 * Checks whether an order is already dispatched.
 * Dispatched orders include:
 * - Status: Shipped, Picked Up, Delivered, Partially Fulfilled, Partially Delivered, or matching ship/deliver/pickup keywords
 * - Physical shipment timestamps: shippedAt, pickedUpAt, deliveredAt, or manualShippingDetails.shippedDate
 * - Active courier tracking / AWB number (awbNumber or manualShippingDetails.awbNumber)
 * 
 * Note: dispatchDate is NOT used as a criteria because it is an invoice timestamp generated for tax PDF downloads,
 * even when an order has not physically been dispatched.
 */
const isOrderDispatched = (order: Order): boolean => {
  const status = (order.status || "").toLowerCase().trim();

  if (
    status === "shipped" ||
    status === "picked up" ||
    status === "delivered" ||
    status === "partially fulfilled" ||
    status === "partially delivered" ||
    status.includes("shipped") ||
    status.includes("delivered") ||
    status.includes("picked up")
  ) {
    return true;
  }

  const anyOrder = order as any;
  if (
    anyOrder.shippedAt ||
    anyOrder.pickedUpAt ||
    anyOrder.deliveredAt ||
    order.manualShippingDetails?.shippedDate
  ) {
    return true;
  }

  const awb = (order.awbNumber || order.manualShippingDetails?.awbNumber || "").trim();
  if (awb) {
    return true;
  }

  return false;
};

/**
 * Checks whether an order is NOT dispatched.
 * Excludes already dispatched orders as well as canceled / returned orders.
 */
const isOrderNotDispatched = (order: Order): boolean => {
  const status = (order.status || "").toLowerCase().trim();

  // Canceled and return requested orders do not need to be shown
  if (
    status === "canceled" ||
    status === "cancelled" ||
    status === "return requested" ||
    status.includes("cancel")
  ) {
    return false;
  }

  return !isOrderDispatched(order);
};

const getDeliveryCharge = (order: Order): number => {
  if (order.shippingCost !== undefined && order.shippingCost !== null && !isNaN(Number(order.shippingCost))) {
    return Number(order.shippingCost);
  }
  if (order.shiprocketCharges !== undefined && order.shiprocketCharges !== null && !isNaN(Number(order.shiprocketCharges))) {
    return Number(order.shiprocketCharges);
  }
  if (order.deliveryCharges !== undefined && order.deliveryCharges !== null && !isNaN(Number(order.deliveryCharges))) {
    return Number(order.deliveryCharges);
  }
  return 0;
};

const getGstAmount = (order: Order): number => {
  if (order.taxAmount !== undefined && order.taxAmount !== null && !isNaN(Number(order.taxAmount)) && Number(order.taxAmount) > 0) {
    return Number(order.taxAmount);
  }
  const components = (Number(order.cgst) || 0) + (Number(order.sgst) || 0) + (Number(order.igst) || 0);
  if (components > 0) return components;
  if (order.items && Array.isArray(order.items) && order.items.length > 0) {
    const itemTaxes = order.items.reduce((sum, it) => sum + (Number(it.taxAmount) || 0), 0);
    if (itemTaxes > 0) return itemTaxes;
  }
  return 0;
};

const getTotalAmount = (order: Order): number => {
  return getOrderFinancialSummary(order).netFinalAmount;
};

const getBaseAmount = (order: Order): number => {
  if (order.totalAmount !== undefined && order.totalAmount !== null && !isNaN(Number(order.totalAmount)) && Number(order.totalAmount) > 0) {
    return Number(order.totalAmount);
  }
  if (order.items && Array.isArray(order.items) && order.items.length > 0) {
    const itemsSum = order.items.reduce((sum, it) => sum + (Number(it.price) || 0) * (Number(it.quantity) || 1), 0);
    if (itemsSum > 0) return itemsSum;
  }
  const grand = Number(order.grandTotal) || Number(order.totalPrice) || 0;
  const tax = getGstAmount(order);
  const delivery = getDeliveryCharge(order);
  return Math.max(0, grand - tax - delivery);
};

const isWithinPeriod = (
  orderDateStr: string | Date | undefined,
  period: string,
  startDate?: string,
  endDate?: string
): boolean => {
  if (!orderDateStr) return false;
  const orderDate = new Date(orderDateStr);
  if (isNaN(orderDate.getTime())) return false;

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  if (period === "today" || period === "daily") {
    return orderDate >= startOfToday && orderDate <= endOfToday;
  }
  if (period === "yesterday") {
    const startOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 0, 0, 0, 0);
    const endOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59, 999);
    return orderDate >= startOfYesterday && orderDate <= endOfYesterday;
  }
  if (period === "thisWeek") {
    const day = now.getDay();
    const diff = (day === 0 ? -6 : 1) - day;
    const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff, 0, 0, 0, 0);
    return orderDate >= startOfWeek && orderDate <= endOfToday;
  }
  if (period === "lastWeek") {
    const day = now.getDay();
    const diff = (day === 0 ? -6 : 1) - day;
    const startOfThisWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff, 0, 0, 0, 0);
    const startOfLastWeek = new Date(startOfThisWeek);
    startOfLastWeek.setDate(startOfLastWeek.getDate() - 7);
    const endOfLastWeek = new Date(startOfThisWeek.getTime() - 1);
    return orderDate >= startOfLastWeek && orderDate <= endOfLastWeek;
  }
  if (period === "thisMonth") {
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    return orderDate >= startOfMonth && orderDate <= endOfToday;
  }
  if (period === "lastMonth") {
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
    return orderDate >= startOfLastMonth && orderDate <= endOfLastMonth;
  }
  if (period === "thisYear") {
    const startOfYear = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
    return orderDate >= startOfYear && orderDate <= endOfToday;
  }
  if (period === "lastYear") {
    const startOfLastYear = new Date(now.getFullYear() - 1, 0, 1, 0, 0, 0, 0);
    const endOfLastYear = new Date(now.getFullYear() - 1, 11, 31, 23, 59, 59, 999);
    return orderDate >= startOfLastYear && orderDate <= endOfLastYear;
  }
  if (period === "custom") {
    if (startDate) {
      const [sy, sm, sd] = startDate.split("-").map(Number);
      if (sy && sm && sd) {
        const s = new Date(sy, sm - 1, sd, 0, 0, 0, 0);
        if (orderDate < s) return false;
      }
    }
    if (endDate) {
      const [ey, em, ed] = endDate.split("-").map(Number);
      if (ey && em && ed) {
        const e = new Date(ey, em - 1, ed, 23, 59, 59, 999);
        if (orderDate > e) return false;
      }
    }
    return true;
  }
  return true; // 'all'
};

const AdminSalesPage: React.FC = () => {
  const router = useRouter();
  const auth = useSelector((state: RootState) => state.auth);

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>(() => getUrlParam("search", ""));
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Specified Filter States (Persisted across refresh)
  const [periodFilter, setPeriodFilter] = useState<string>(() => getUrlParam("period", "all"));
  const [startDate, setStartDate] = useState<string>(() => getUrlParam("startDate", ""));
  const [endDate, setEndDate] = useState<string>(() => getUrlParam("endDate", ""));
  const [sellerFilter, setSellerFilter] = useState<string>(() => getUrlParam("seller", "all"));
  const [discountFilter, setDiscountFilter] = useState<string>(() => getUrlParam("discount", "all"));
  const [minDiscount, setMinDiscount] = useState<string>(() => getUrlParam("minDiscount", ""));
  const [maxDiscount, setMaxDiscount] = useState<string>(() => getUrlParam("maxDiscount", ""));
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>(() => getUrlParam("orderStatus", "all"));
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<string>(() => getUrlParam("paymentStatus", "all"));

  // Tab Switcher: "overview" (Sales Overview) vs "items" (Order Details)
  const [activeTab, setActiveTab] = useState<"overview" | "items">(() => {
    const tab = getUrlParam("tab", "overview");
    return tab === "items" || tab === "details" ? "items" : "overview";
  });

  const searchParams = useSearchParams();
  const urlTab = searchParams.get("tab");

  useEffect(() => {
    if (urlTab === "items" || urlTab === "details") {
      setActiveTab("items");
    } else if (urlTab === "overview") {
      setActiveTab("overview");
    } else if (!urlTab) {
      setActiveTab((prev) => (prev === "items" ? "overview" : prev));
    }
  }, [urlTab]);

  // Calendar & Month Picker Modal States
  const [isCalendarModalOpen, setIsCalendarModalOpen] = useState<boolean>(false);
  const [calendarTab, setCalendarTab] = useState<"month" | "custom">("month");
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedMonthIndex, setSelectedMonthIndex] = useState<number | null>(null);
  const [selectedMonthLabel, setSelectedMonthLabel] = useState<string>("");
  const [tempStartDate, setTempStartDate] = useState<string>("");
  const [tempEndDate, setTempEndDate] = useState<string>("");

  // Pagination & Sorting (Persisted across refresh)
  const [currentPage, setCurrentPage] = useState<number>(() => getUrlNumberParam("page", 1));
  const [itemsPerPage, setItemsPerPage] = useState<number>(() => getUrlNumberParam("limit", 15));
  const [sortField, setSortField] = useState<"date" | "amount" | "gst" | "delivery" | "total">(() => {
    const val = getUrlParam("sortField", "date") as "date" | "amount" | "gst" | "delivery" | "total";
    return ["date", "amount", "gst", "delivery", "total"].includes(val) ? val : "date";
  });
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">(() => {
    const val = getUrlParam("sortOrder", "desc");
    return val === "asc" ? "asc" : "desc";
  });

  // Sorting for Order Details (Item-wise) tab
  const [itemSortField, setItemSortField] = useState<"date" | "name" | "quantity">(() => {
    const val = getUrlParam("itemSortField", "date") as "date" | "name" | "quantity";
    return ["date", "name", "quantity"].includes(val) ? val : "date";
  });
  const [itemSortOrder, setItemSortOrder] = useState<"asc" | "desc">(() => {
    const val = getUrlParam("itemSortOrder", "desc");
    return val === "asc" ? "asc" : "desc";
  });

  // Product Selection & Export Modal States for Not Dispatched Tab
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [selectedItemKeys, setSelectedItemKeys] = useState<Set<string>>(new Set());
  const [exportModalSearch, setExportModalSearch] = useState<string>("");
  const [exportColumns, setExportColumns] = useState<{
    sNo: boolean;
    date: boolean;
    image: boolean;
    itemName: boolean;
    quantity: boolean;
    orderId: boolean;
    time: boolean;
    price: boolean;
    totalPrice: boolean;
    seller: boolean;
    customer: boolean;
    phone: boolean;
  }>({
    sNo: true,
    date: true,
    image: true,
    itemName: true,
    quantity: true,
    orderId: false,
    time: false,
    price: false,
    totalPrice: false,
    seller: false,
    customer: false,
    phone: false,
  });

  // Sync filter states to URL search parameters so refresh retains all filters
  useEffect(() => {
    updateUrlParams(
      {
        tab: activeTab === "items" ? "items" : "overview",
        search: searchTerm,
        period: periodFilter,
        startDate,
        endDate,
        seller: sellerFilter,
        discount: discountFilter,
        minDiscount,
        maxDiscount,
        orderStatus: orderStatusFilter,
        paymentStatus: paymentStatusFilter,
        page: currentPage,
        limit: itemsPerPage,
        sortField,
        sortOrder,
        itemSortField,
        itemSortOrder,
      },
      {
        tab: "overview",
        search: "",
        period: "all",
        startDate: "",
        endDate: "",
        seller: "all",
        discount: "all",
        minDiscount: "",
        maxDiscount: "",
        orderStatus: "all",
        paymentStatus: "all",
        page: 1,
        limit: 15,
        sortField: "date",
        sortOrder: "desc",
        itemSortField: "date",
        itemSortOrder: "desc",
      }
    );
  }, [
    activeTab,
    searchTerm,
    periodFilter,
    startDate,
    endDate,
    sellerFilter,
    discountFilter,
    minDiscount,
    maxDiscount,
    orderStatusFilter,
    paymentStatusFilter,
    currentPage,
    itemsPerPage,
    sortField,
    sortOrder,
    itemSortField,
    itemSortOrder,
  ]);

  // Modals & Action States
  const [trackingOrder, setTrackingOrder] = useState<Order | null>(null);
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState<string | null>(null);

  // Open Calendar modal with desired tab
  const openCalendarModal = (tab: "month" | "custom" = "month") => {
    setCalendarTab(tab);
    setTempStartDate(startDate);
    setTempEndDate(endDate);
    setIsCalendarModalOpen(true);
  };

  // Select month handler (e.g. August 2026)
  const handleSelectMonth = (year: number, monthIdx: number) => {
    const end = new Date(year, monthIdx + 1, 0);
    const sStr = `${year}-${String(monthIdx + 1).padStart(2, "0")}-01`;
    const eStr = `${year}-${String(monthIdx + 1).padStart(2, "0")}-${String(end.getDate()).padStart(2, "0")}`;

    setPeriodFilter("custom");
    setStartDate(sStr);
    setEndDate(eStr);
    setSelectedMonthLabel(`${MONTH_NAMES[monthIdx]} ${year}`);
    setSelectedYear(year);
    setSelectedMonthIndex(monthIdx);
    setCurrentPage(1);
    setIsCalendarModalOpen(false);
    toast.success(`📅 Filtered sales for ${MONTH_NAMES[monthIdx]} ${year}`);
  };

  // Apply custom date range from modal (dd/mm/yyyy)
  const handleApplyCustomDateRange = (s: string, e: string) => {
    if (!s && !e) {
      toast.error("Please select at least a From Date or To Date");
      return;
    }
    if (s && e && new Date(s) > new Date(e)) {
      toast.error("From Date cannot be after To Date");
      return;
    }

    setPeriodFilter("custom");
    setStartDate(s);
    setEndDate(e);
    setSelectedMonthIndex(null);

    if (s && e) {
      setSelectedMonthLabel(`${formatToDDMMYYYY(s)} → ${formatToDDMMYYYY(e)}`);
    } else if (s) {
      setSelectedMonthLabel(`From ${formatToDDMMYYYY(s)}`);
    } else {
      setSelectedMonthLabel(`Until ${formatToDDMMYYYY(e)}`);
    }

    setCurrentPage(1);
    setIsCalendarModalOpen(false);
    toast.success("📅 Custom date range applied!");
  };

  // Quick Preset handler
  const handleApplyPreset = (preset: string) => {
    const now = new Date();
    if (preset === "all") {
      setPeriodFilter("all");
      setStartDate("");
      setEndDate("");
      setSelectedMonthLabel("");
      setSelectedMonthIndex(null);
    } else if (preset === "today") {
      setPeriodFilter("today");
      setStartDate("");
      setEndDate("");
      setSelectedMonthLabel("Today");
      setSelectedMonthIndex(null);
    } else if (preset === "yesterday") {
      setPeriodFilter("yesterday");
      setStartDate("");
      setEndDate("");
      setSelectedMonthLabel("Yesterday");
      setSelectedMonthIndex(null);
    } else if (preset === "thisWeek") {
      setPeriodFilter("thisWeek");
      setStartDate("");
      setEndDate("");
      setSelectedMonthLabel("This Week");
      setSelectedMonthIndex(null);
    } else if (preset === "lastWeek") {
      setPeriodFilter("lastWeek");
      setStartDate("");
      setEndDate("");
      setSelectedMonthLabel("Last Week");
      setSelectedMonthIndex(null);
    } else if (preset === "thisMonth") {
      setPeriodFilter("thisMonth");
      setStartDate("");
      setEndDate("");
      setSelectedMonthLabel(`${MONTH_NAMES[now.getMonth()]} ${now.getFullYear()}`);
      setSelectedMonthIndex(now.getMonth());
    } else if (preset === "lastMonth") {
      setPeriodFilter("lastMonth");
      setStartDate("");
      setEndDate("");
      const prevM = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      setSelectedMonthLabel(`${MONTH_NAMES[prevM.getMonth()]} ${prevM.getFullYear()}`);
      setSelectedMonthIndex(prevM.getMonth());
    } else if (preset === "thisYear") {
      setPeriodFilter("thisYear");
      setStartDate("");
      setEndDate("");
      setSelectedMonthLabel(`Year ${now.getFullYear()}`);
      setSelectedMonthIndex(null);
    } else if (preset === "lastYear") {
      setPeriodFilter("lastYear");
      setStartDate("");
      setEndDate("");
      setSelectedMonthLabel(`Year ${now.getFullYear() - 1}`);
      setSelectedMonthIndex(null);
    } else if (preset === "last7days") {
      const s = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
      const sStr = `${s.getFullYear()}-${String(s.getMonth() + 1).padStart(2, "0")}-${String(s.getDate()).padStart(2, "0")}`;
      const eStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      setPeriodFilter("custom");
      setStartDate(sStr);
      setEndDate(eStr);
      setSelectedMonthLabel("Last 7 Days");
      setSelectedMonthIndex(null);
    } else if (preset === "last30days") {
      const s = new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000);
      const sStr = `${s.getFullYear()}-${String(s.getMonth() + 1).padStart(2, "0")}-${String(s.getDate()).padStart(2, "0")}`;
      const eStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      setPeriodFilter("custom");
      setStartDate(sStr);
      setEndDate(eStr);
      setSelectedMonthLabel("Last 30 Days");
      setSelectedMonthIndex(null);
    }
    setCurrentPage(1);
    setIsCalendarModalOpen(false);
  };

  // Helper to format text on the Period trigger button
  const getPeriodButtonLabel = () => {
    if (selectedMonthLabel) return selectedMonthLabel;
    if (periodFilter === "custom") {
      if (startDate && endDate) return `${formatToDDMMYYYY(startDate)} → ${formatToDDMMYYYY(endDate)}`;
      if (startDate) return `From ${formatToDDMMYYYY(startDate)}`;
      if (endDate) return `Until ${formatToDDMMYYYY(endDate)}`;
      return "Custom Date Range";
    }
    switch (periodFilter) {
      case "today":
      case "daily":
        return "Today";
      case "yesterday":
        return "Yesterday";
      case "thisWeek":
        return "This Week";
      case "lastWeek":
        return "Last Week";
      case "thisMonth":
        return "This Month";
      case "lastMonth":
        return "Last Month";
      case "thisYear":
        return "This Year";
      case "lastYear":
        return "Last Year";
      default:
        return "Period: All Time";
    }
  };

  // Fetch all orders
  const fetchOrders = async () => {
    setLoading(true);
    try {
      const response = await Axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout`,
        {
          withCredentials: true,
        }
      );
      if (response.data?.success || response.data?.data) {
        setOrders(response.data.data || []);
      } else if (Array.isArray(response.data)) {
        setOrders(response.data);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to load sales data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  // Extract unique sellers dynamically for dropdown
  const sellerOptions = useMemo(() => {
    const map = new Map<string, string>();
    orders.forEach((o) => {
      o.items?.forEach((it) => {
        const email = (it.sellerEmail || "").toLowerCase().trim();
        if (email) {
          const name = it.sellerName || email;
          map.set(email, name);
        }
      });
    });
    return Array.from(map.entries()).map(([email, name]) => ({
      email,
      label: name !== email ? `${name} (${email})` : email,
    }));
  }, [orders]);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    toast.success(`${label} copied!`);
    setTimeout(() => setCopiedText(null), 2000);
  };

  // Tax Invoice Download / View handler
  const handleDownloadInvoice = async (order: Order) => {
    const orderId = order._id || order.id;
    if (!orderId) return;

    if (order.status?.toLowerCase() === 'canceled' || order.status?.toLowerCase() === 'cancelled') {
      toast.error("Tax invoice is not available for canceled orders.");
      return;
    }

    setDownloadingInvoiceId(orderId);
    let loadingToastId: string | number | undefined;

    try {
      loadingToastId = toast.loading("Generating Tax Invoice PDF...");

      const response = await Axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout/invoice-pdf/${orderId}`,
        {
          responseType: "blob",
          withCredentials: true,
        }
      );

      if (response.data.type === "application/json") {
        const text = await response.data.text();
        const json = JSON.parse(text);
        throw new Error(json.message || "Failed to generate tax invoice PDF");
      }

      const contentDisposition = response.headers["content-disposition"];
      let filename = `Tax-Invoice-${orderId.slice(-8)}.pdf`;
      if (contentDisposition) {
        const match = contentDisposition.match(/filename="?([^";]+)"?/);
        if (match) filename = match[1];
      }

      const url = window.URL.createObjectURL(
        new Blob([response.data], { type: "application/pdf" })
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      if (loadingToastId) {
        toast.update(loadingToastId, {
          render: "✅ Tax Invoice PDF downloaded successfully!",
          type: "success",
          isLoading: false,
          autoClose: 3000,
        });
      } else {
        toast.success("✅ Tax Invoice PDF downloaded successfully!");
      }
    } catch (err: any) {
      try {
        const htmlRes = await Axios.get(
          `${process.env.NEXT_PUBLIC_API_URL}/checkout/invoice-html/${orderId}`,
          {
            withCredentials: true,
          }
        );

        if (
          htmlRes.data &&
          typeof htmlRes.data === "string" &&
          (htmlRes.data.includes("Tax Invoice") ||
            htmlRes.data.includes("TAX INVOICE") ||
            htmlRes.data.includes("invoice-content") ||
            htmlRes.data.includes("Optima Connect"))
        ) {
          const blob = new Blob([htmlRes.data], { type: "text/html;charset=utf-8" });
          const blobUrl = window.URL.createObjectURL(blob);
          const printWindow = window.open(blobUrl, "_blank");
          if (!printWindow) {
            const a = document.createElement("a");
            a.href = blobUrl;
            a.target = "_blank";
            a.rel = "noopener noreferrer";
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
          }

          if (loadingToastId) {
            toast.update(loadingToastId, {
              render: "✅ Tax Invoice opened in A4 view!",
              type: "success",
              isLoading: false,
              autoClose: 3000,
            });
          } else {
            toast.success("✅ Tax Invoice opened in A4 view!");
          }
          return;
        }
      } catch (fallbackErr) {
        // Continue to error
      }

      if (loadingToastId) {
        toast.update(loadingToastId, {
          render: err?.message || "❌ Failed to generate tax invoice.",
          type: "error",
          isLoading: false,
          autoClose: 4000,
        });
      } else {
        toast.error(err?.message || "❌ Failed to generate tax invoice.");
      }
    } finally {
      setDownloadingInvoiceId(null);
    }
  };

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      // 1. Search Query
      if (searchTerm.trim() !== "") {
        const q = searchTerm.toLowerCase().trim();
        const orderId = String(order._id || order.id || "").toLowerCase();
        const customer = (order.shippingDetails?.fullName || order.userName || "").toLowerCase();
        const email = (order.shippingDetails?.email || order.userEmail || "").toLowerCase();
        const phone = (order.shippingDetails?.phone || order.userPhone || "").toLowerCase();
        const invoiceNum = getInvoiceNumber(order).toLowerCase();
        const gstNo = getGstNumber(order).toLowerCase();
        const awb = (order.awbNumber || order.manualShippingDetails?.awbNumber || "").toLowerCase();

        const hasMatchingItem = order.items?.some((it: any) =>
          (it.name || it.productName || "").toLowerCase().includes(q)
        );

        const match =
          orderId.includes(q) ||
          customer.includes(q) ||
          email.includes(q) ||
          phone.includes(q) ||
          invoiceNum.includes(q) ||
          gstNo.includes(q) ||
          awb.includes(q) ||
          hasMatchingItem;

        if (!match) return false;
      }

      // 2. Period & Custom Date Filter
      if (!isWithinPeriod(order.orderDate || order.createdAt, periodFilter, startDate, endDate)) {
        return false;
      }

      // 3. Seller Filter
      if (sellerFilter !== "all" && sellerFilter !== "") {
        const hasSeller = order.items?.some(
          (it) => (it.sellerEmail || "").toLowerCase().trim() === sellerFilter.toLowerCase().trim()
        );
        if (!hasSeller) return false;
      }

      // 4. Discount Filter
      const discount = order.discount || order.discountApplied || 0;
      if (discountFilter === "noDiscount" && discount > 0) {
        return false;
      }
      if (discountFilter === "discountApplied" && discount <= 0) {
        return false;
      }
      if (discountFilter === "customRange") {
        if (minDiscount && discount < Number(minDiscount)) return false;
        if (maxDiscount && discount > Number(maxDiscount)) return false;
      }

      // 5. Order Status Filter
      if (orderStatusFilter !== "all" && orderStatusFilter !== "") {
        if (orderStatusFilter === "Confirmed" && order.status !== "Confirmed") return false;
        if (orderStatusFilter === "Delivered" && order.status !== "Delivered") return false;
        if (orderStatusFilter === "Cancelled" && order.status !== "Canceled") return false;
        if (orderStatusFilter === "Returned" && order.status !== "Return Requested") return false;
        if (
          !["Confirmed", "Delivered", "Cancelled", "Returned"].includes(orderStatusFilter) &&
          order.status !== orderStatusFilter
        ) {
          return false;
        }
      }

      // 6. Payment Status Filter
      if (paymentStatusFilter !== "all" && paymentStatusFilter !== "") {
        const adminStatus = (order.adminPaymentStatus || "").toLowerCase();
        const pm = (order.paymentMethod || "").toLowerCase();
        const isCod = pm === "cod" || pm.includes("cash");
        const isPaid = isOrderPaymentReceived(order);

        if (paymentStatusFilter === "paid") {
          if (!isPaid) return false;
        } else if (paymentStatusFilter === "cod") {
          if (!isCod) return false;
        } else if (paymentStatusFilter === "pending") {
          if (isPaid || adminStatus === "failed" || adminStatus === "payment_failed") return false;
        } else if (paymentStatusFilter === "failed") {
          if (adminStatus !== "failed" && adminStatus !== "payment_failed") return false;
        }
      }

      return true;
    });
  }, [
    orders,
    searchTerm,
    periodFilter,
    startDate,
    endDate,
    sellerFilter,
    discountFilter,
    minDiscount,
    maxDiscount,
    orderStatusFilter,
    paymentStatusFilter,
  ]);

  // Sorted Orders
  const sortedOrders = useMemo(() => {
    return [...filteredOrders].sort((a, b) => {
      let comparison = 0;
      if (sortField === "date") {
        const dateA = new Date(a.orderDate || a.createdAt || 0).getTime();
        const dateB = new Date(b.orderDate || b.createdAt || 0).getTime();
        comparison = dateA - dateB;
      } else if (sortField === "amount") {
        comparison = getBaseAmount(a) - getBaseAmount(b);
      } else if (sortField === "gst") {
        comparison = getGstAmount(a) - getGstAmount(b);
      } else if (sortField === "delivery") {
        comparison = getDeliveryCharge(a) - getDeliveryCharge(b);
      } else if (sortField === "total") {
        comparison = getTotalAmount(a) - getTotalAmount(b);
      }
      return sortOrder === "asc" ? comparison : -comparison;
    });
  }, [filteredOrders, sortField, sortOrder]);

  // Aggregate Metrics (Calculates amounts from Received Payment Orders: Online & Delivered/Collected COD)
  const summaryMetrics = useMemo(() => {
    let receivedTotalSales = 0;
    let receivedBase = 0;
    let receivedGst = 0;
    let receivedDelivery = 0;
    let receivedPaidCount = 0;
    let codReceivedCount = 0;
    let onlineReceivedCount = 0;

    filteredOrders.forEach((order) => {
      const isPaid = isOrderPaymentReceived(order);
      if (isPaid) {
        const base = getBaseAmount(order);
        const gst = getGstAmount(order);
        const delivery = getDeliveryCharge(order);
        const total = getTotalAmount(order);

        receivedTotalSales += total;
        receivedBase += base;
        receivedGst += gst;
        receivedDelivery += delivery;
        receivedPaidCount++;

        const norm = getNormalizedPaymentMethod(order.paymentMethod);
        if (norm.type === "COD") {
          codReceivedCount++;
        } else {
          onlineReceivedCount++;
        }
      }
    });

    return {
      totalSales: receivedTotalSales,
      totalBase: receivedBase,
      totalGst: receivedGst,
      totalDelivery: receivedDelivery,
      totalOrders: filteredOrders.length,
      receivedPaidCount,
      codReceivedCount,
      onlineReceivedCount,
    };
  }, [filteredOrders]);

  // Flattened Order Items for "Order Details" tab (Only non-dispatched orders)
  const filteredOrderItems = useMemo<FlatOrderItemRecord[]>(() => {
    const list: FlatOrderItemRecord[] = [];
    filteredOrders.forEach((order) => {
      // Exclude orders that are already dispatched or canceled
      if (!isOrderNotDispatched(order)) {
        return;
      }

      const orderId = String(order._id || order.id || "");
      const customerName = order.shippingDetails?.fullName || order.userName || "Customer";
      const customerEmail = order.shippingDetails?.email || order.userEmail || "";
      const customerPhone =
        order.shippingDetails?.phone ||
        order.userPhone ||
        (order.shippingDetails as any)?.mobile ||
        "";
      const orderDate = order.orderDate || order.createdAt;
      const orderStatus = order.status || "Pending";
      const items = order.items || [];

      if (items.length === 0) {
        list.push({
          orderId,
          orderDate,
          orderStatus,
          customerName,
          customerEmail,
          customerPhone,
          itemIndex: 0,
          totalItemsInOrder: 0,
          name: "Standard Order",
          image: null,
          quantity: 1,
          price: getBaseAmount(order),
          total: getTotalAmount(order),
          sellerName: undefined,
          sellerEmail: undefined,
          order,
        });
      } else {
        items.forEach((it, idx) => {
          const itemName = it.name || it.productName || "Unnamed Item";
          const qty = it.quantity && it.quantity > 0 ? it.quantity : 1;
          const unitPrice =
            typeof it.finalPrice === "number"
              ? it.finalPrice
              : typeof it.price === "number"
              ? it.price
              : 0;
          const itemTotal = typeof it.total === "number" ? it.total : unitPrice * qty;

          // If seller filter is active, only show items from that seller
          if (sellerFilter !== "all" && sellerFilter !== "") {
            const email = (it.sellerEmail || "").toLowerCase().trim();
            if (email !== sellerFilter.toLowerCase().trim()) return;
          }

          list.push({
            orderId,
            orderDate,
            orderStatus,
            customerName,
            customerEmail,
            customerPhone,
            itemIndex: idx,
            totalItemsInOrder: items.length,
            productId: it.productId,
            name: itemName,
            image: getOrderItemImage(it),
            quantity: qty,
            price: unitPrice,
            total: itemTotal,
            sellerName: it.sellerName,
            sellerEmail: it.sellerEmail,
            order,
          });
        });
      }
    });

    return list;
  }, [filteredOrders, sellerFilter]);

  // Dedicated Summary Metrics for Not Dispatched (items) tab
  const notDispatchedMetrics = useMemo(() => {
    let totalUnits = 0;
    let totalValue = 0;
    const orderSet = new Set<string>();
    const sellerSet = new Set<string>();

    filteredOrderItems.forEach((it) => {
      totalUnits += it.quantity || 1;
      totalValue += it.total || 0;
      if (it.orderId) orderSet.add(it.orderId);
      if (it.sellerEmail) sellerSet.add(it.sellerEmail.toLowerCase());
    });

    return {
      totalItems: filteredOrderItems.length,
      totalOrders: orderSet.size,
      totalUnits,
      totalValue,
      totalSellers: sellerSet.size,
    };
  }, [filteredOrderItems]);

  // Sorted Order Items
  const sortedOrderItems = useMemo(() => {
    return [...filteredOrderItems].sort((a, b) => {
      let comparison = 0;
      if (itemSortField === "date") {
        const dateA = new Date(a.orderDate || a.createdAt || 0).getTime();
        const dateB = new Date(b.orderDate || b.createdAt || 0).getTime();
        comparison = dateA - dateB;
      } else if (itemSortField === "name") {
        comparison = a.name.localeCompare(b.name);
      } else if (itemSortField === "quantity") {
        comparison = a.quantity - b.quantity;
      }
      return itemSortOrder === "asc" ? comparison : -comparison;
    });
  }, [filteredOrderItems, itemSortField, itemSortOrder]);

  const handleItemSort = (field: "date" | "name" | "quantity") => {
    if (itemSortField === field) {
      setItemSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setItemSortField(field);
      setItemSortOrder(field === "name" ? "asc" : "desc");
    }
  };

  // Pagination Slice
  const totalEntries = activeTab === "items" ? sortedOrderItems.length : sortedOrders.length;
  const totalPages = Math.ceil(totalEntries / itemsPerPage) || 1;
  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedOrders.slice(start, start + itemsPerPage);
  }, [sortedOrders, currentPage, itemsPerPage]);

  const paginatedOrderItems = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedOrderItems.slice(start, start + itemsPerPage);
  }, [sortedOrderItems, currentPage, itemsPerPage]);

  // Product Selection Handlers
  const toggleSelectItem = (key: string) => {
    setSelectedItemKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const isAllItemsSelected =
    filteredOrderItems.length > 0 && selectedItemKeys.size === filteredOrderItems.length;

  const toggleSelectAllItems = () => {
    if (isAllItemsSelected) {
      setSelectedItemKeys(new Set());
    } else {
      setSelectedItemKeys(
        new Set(filteredOrderItems.map((it) => `${it.orderId}_${it.itemIndex}`))
      );
    }
  };

  const openProductExportModal = () => {
    if (filteredOrderItems.length === 0) {
      toast.error("No not-dispatched products available to export.");
      return;
    }
    // Pre-select all items by default if none selected so user can refine
    if (selectedItemKeys.size === 0) {
      setSelectedItemKeys(
        new Set(filteredOrderItems.map((it) => `${it.orderId}_${it.itemIndex}`))
      );
    }
    setExportModalSearch("");
    setIsExportModalOpen(true);
  };

  const handleDownloadExportExcel = async (itemsToUse?: FlatOrderItemRecord[]) => {
    const targetItems =
      itemsToUse ||
      filteredOrderItems.filter((it) =>
        selectedItemKeys.has(`${it.orderId}_${it.itemIndex}`)
      );

    if (targetItems.length === 0) {
      toast.error("Please select at least 1 product to export.");
      return;
    }

    let loadingToastId: string | number | undefined;

    try {
      loadingToastId = toast.loading(
        `Preparing Excel with product images (${targetItems.length} items)...`
      );

      const workbook = new ExcelJS.Workbook();
      workbook.creator = "Optima Connect";
      workbook.created = new Date();

      const worksheet = workbook.addWorksheet("Not Dispatched Products", {
        views: [{ showGridLines: true }],
      });

      // Define columns dynamically based on selected checkboxes
      // Default: S.No, Date, Product Image, Item Name, Quantity (NO order id, NO time)
      const columns: Array<{ header: string; key: string; width: number }> = [];

      if (exportColumns.sNo) {
        columns.push({ header: "#", key: "sNo", width: 6 });
      }
      if (exportColumns.date) {
        columns.push({ header: "Date", key: "date", width: 15 });
      }
      if (exportColumns.image) {
        columns.push({ header: "Product Image", key: "image", width: 14 });
      }
      if (exportColumns.itemName) {
        columns.push({ header: "Item Name", key: "itemName", width: 42 });
      }
      if (exportColumns.quantity) {
        columns.push({ header: "Quantity", key: "quantity", width: 11 });
      }
      if (exportColumns.orderId) {
        columns.push({ header: "Order ID", key: "orderId", width: 24 });
      }
      if (exportColumns.time) {
        columns.push({ header: "Time", key: "time", width: 12 });
      }
      if (exportColumns.price) {
        columns.push({ header: "Unit Price (₹)", key: "price", width: 14 });
      }
      if (exportColumns.totalPrice) {
        columns.push({ header: "Item Total (₹)", key: "totalPrice", width: 14 });
      }
      if (exportColumns.seller) {
        columns.push({ header: "Seller", key: "seller", width: 26 });
      }
      if (exportColumns.customer) {
        columns.push({ header: "Customer Name", key: "customer", width: 20 });
      }
      if (exportColumns.phone) {
        columns.push({ header: "Customer Phone", key: "phone", width: 16 });
      }

      worksheet.columns = columns;

      // Style Header Row
      const headerRow = worksheet.getRow(1);
      headerRow.height = 28;
      headerRow.font = { name: "Arial", size: 10, bold: true, color: { argb: "FF111827" } };
      headerRow.alignment = { vertical: "middle", horizontal: "center" };
      headerRow.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFF3F4F6" },
      };

      // Find the zero-based index of the 'image' column (if included)
      const imageColIndex = columns.findIndex((col) => col.key === "image");

      // Pre-fetch all images concurrently via server-side proxy route if image column is selected
      let fetchedImages: Array<{ base64: string; extension: "png" | "jpeg" | "gif" } | null> = [];

      if (exportColumns.image) {
        const uniqueUrls = Array.from(
          new Set(
            targetItems
              .map((it) => it.image)
              .filter((u): u is string => typeof u === "string" && u.trim().length > 0)
          )
        );

        let imageMap: Record<string, { base64: string; extension: "png" } | null> = {};

        if (uniqueUrls.length > 0) {
          try {
            const proxyRes = await Axios.post("/api/proxy-image", { urls: uniqueUrls });
            if (proxyRes.data?.success && proxyRes.data?.data) {
              imageMap = proxyRes.data.data;
            }
          } catch (e) {
            console.warn("Batch proxy-image failed, falling back to individual fetching", e);
          }
        }

        fetchedImages = await Promise.all(
          targetItems.map(async (item) => {
            if (!item.image) return null;
            if (imageMap[item.image]) {
              return imageMap[item.image];
            }
            return await fetchImageAsBase64(item.image);
          })
        );
      }

      // Add Data Rows with images
      targetItems.forEach((item, index) => {
        const dateParts = formatOrderDateParts(item.orderDate || item.createdAt);
        const rowData: Record<string, any> = {};

        if (exportColumns.sNo) rowData.sNo = index + 1;
        if (exportColumns.date) rowData.date = dateParts.dateStr;
        if (exportColumns.image) rowData.image = "";
        if (exportColumns.itemName) rowData.itemName = item.name;
        if (exportColumns.quantity) rowData.quantity = item.quantity;
        if (exportColumns.orderId) rowData.orderId = String(item.orderId);
        if (exportColumns.time) rowData.time = dateParts.timeStr;
        if (exportColumns.price) rowData.price = item.price || 0;
        if (exportColumns.totalPrice) rowData.totalPrice = item.total || 0;
        if (exportColumns.seller) rowData.seller = item.sellerName || item.sellerEmail || "—";
        if (exportColumns.customer) rowData.customer = item.customerName || "—";
        if (exportColumns.phone) rowData.phone = item.customerPhone || "—";

        const row = worksheet.addRow(rowData);
        const rowIndex = index + 2; // Row 1 is header

        if (exportColumns.image) {
          row.height = 65; // Height for product image
        } else {
          row.height = 24;
        }

        row.alignment = { vertical: "middle", wrapText: true };
        row.font = { name: "Arial", size: 9 };

        // Center align S.No, Quantity, and Date
        if (exportColumns.sNo) row.getCell("sNo").alignment = { vertical: "middle", horizontal: "center" };
        if (exportColumns.quantity) row.getCell("quantity").alignment = { vertical: "middle", horizontal: "center" };
        if (exportColumns.date) row.getCell("date").alignment = { vertical: "middle", horizontal: "center" };

        // Embed product image directly into cell
        if (exportColumns.image && imageColIndex !== -1) {
          const imgData = fetchedImages[index];
          if (imgData) {
            const imageId = workbook.addImage({
              base64: imgData.base64,
              extension: imgData.extension,
            });

            worksheet.addImage(imageId, {
              tl: { col: imageColIndex + 0.15, row: rowIndex - 1 + 0.08 },
              ext: { width: 55, height: 55 },
              editAs: "oneCell",
            });
          }
        }
      });

      // Write to buffer and trigger download in browser
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const todayStr = new Date().toISOString().slice(0, 10);
      anchor.href = url;
      anchor.download = `OptimaConnect_Not_Dispatched_Products_${todayStr}.xlsx`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.URL.revokeObjectURL(url);

      if (loadingToastId) {
        toast.update(loadingToastId, {
          render: `✅ Downloaded Excel with ${targetItems.length} products & images!`,
          type: "success",
          isLoading: false,
          autoClose: 3500,
        });
      } else {
        toast.success(`✅ Downloaded Excel with ${targetItems.length} products & images!`);
      }
      setIsExportModalOpen(false);
    } catch (err: any) {
      console.error("Export Excel error:", err);
      if (loadingToastId) {
        toast.update(loadingToastId, {
          render: "Failed to generate Excel file.",
          type: "error",
          isLoading: false,
          autoClose: 4000,
        });
      } else {
        toast.error("Failed to generate Excel file.");
      }
    }
  };

  // Export to Excel (.xlsx) using ExcelJS
  const exportToExcel = async () => {
    if (activeTab === "items") {
      openProductExportModal();
      return;
    }

    if (!filteredOrders || filteredOrders.length === 0) {
      toast.error("No orders found matching the active filters to export.");
      return;
    }

    try {
      const workbook = new ExcelJS.Workbook();
      workbook.creator = "Optima Connect";
      workbook.created = new Date();

      const worksheet = workbook.addWorksheet("Sales Report", {
        views: [{ showGridLines: true }],
      });

      worksheet.columns = [
        { header: "S.No", key: "sNo", width: 8 },
        { header: "Order ID", key: "orderId", width: 28 },
        { header: "Customer Name", key: "customerName", width: 22 },
        { header: "Customer Email", key: "customerEmail", width: 26 },
        { header: "Customer Phone", key: "customerPhone", width: 16 },
        { header: "Order Date (DD/MM/YYYY)", key: "orderDate", width: 16 },
        { header: "Order Time", key: "orderTime", width: 12 },
        { header: "Base Subtotal (₹)", key: "baseSubtotal", width: 16 },
        { header: "GST Amount (₹)", key: "gstAmount", width: 14 },
        { header: "Delivery Charge (₹)", key: "deliveryCharge", width: 16 },
        { header: "Discount (₹)", key: "discount", width: 14 },
        { header: "Total Amount (₹)", key: "totalAmount", width: 16 },
        { header: "Order Status", key: "orderStatus", width: 16 },
        { header: "Tracking / AWB", key: "trackingAwb", width: 20 },
        { header: "Courier Name", key: "courierName", width: 16 },
        { header: "Payment Method", key: "paymentMethod", width: 15 },
        { header: "Payment Status", key: "paymentStatus", width: 18 },
        { header: "Invoice Number", key: "invoiceNumber", width: 20 },
        { header: "GSTIN / PAN", key: "gstinPan", width: 18 },
      ];

      filteredOrders.forEach((order, index) => {
        const d = order.orderDate || order.createdAt;
        let formattedDate = "N/A";
        let formattedTime = "";
        if (d) {
          const dt = new Date(d);
          if (!isNaN(dt.getTime())) {
            const day = String(dt.getDate()).padStart(2, "0");
            const month = String(dt.getMonth() + 1).padStart(2, "0");
            const year = dt.getFullYear();
            formattedDate = `${day}/${month}/${year}`;
            formattedTime = dt.toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
              hour12: true,
            });
          }
        }

        const baseAmount = getBaseAmount(order);
        const gstAmount = getGstAmount(order);
        const deliveryCharge = getDeliveryCharge(order);
        const discount = order.discount || order.discountApplied || 0;
        const totalAmount = getTotalAmount(order);

        worksheet.addRow({
          sNo: index + 1,
          orderId: String(order._id || order.id || ""),
          customerName: order.shippingDetails?.fullName || order.userName || "N/A",
          customerEmail: order.shippingDetails?.email || order.userEmail || "N/A",
          customerPhone: order.shippingDetails?.phone || order.userPhone || "N/A",
          orderDate: formattedDate,
          orderTime: formattedTime,
          baseSubtotal: Number(baseAmount.toFixed(2)),
          gstAmount: Number(gstAmount.toFixed(2)),
          deliveryCharge: Number(deliveryCharge.toFixed(2)),
          discount: Number(discount.toFixed(2)),
          totalAmount: Number(totalAmount.toFixed(2)),
          orderStatus: order.status || "Pending",
          trackingAwb: order.awbNumber || order.manualShippingDetails?.awbNumber || "—",
          courierName: order.courierName || order.manualShippingDetails?.courierName || "—",
          paymentMethod: getNormalizedPaymentMethod(order.paymentMethod).label,
          paymentStatus: getPaymentStatusBadge(order).label,
          invoiceNumber: getInvoiceNumber(order),
          gstinPan: getGstNumber(order),
        });
      });

      // Calculate totals for summary row
      const totalBase = filteredOrders.reduce((sum, o) => sum + getBaseAmount(o), 0);
      const totalGst = filteredOrders.reduce((sum, o) => sum + getGstAmount(o), 0);
      const totalDelivery = filteredOrders.reduce((sum, o) => sum + getDeliveryCharge(o), 0);
      const totalDiscount = filteredOrders.reduce((sum, o) => sum + (o.discount || o.discountApplied || 0), 0);
      const grandTotal = filteredOrders.reduce((sum, o) => sum + getTotalAmount(o), 0);

      // Add summary row
      const summaryRow = worksheet.addRow({
        sNo: "",
        orderId: "TOTAL SUMMARY",
        customerName: `Total Orders: ${filteredOrders.length}`,
        customerEmail: "",
        customerPhone: "",
        orderDate: "",
        orderTime: "",
        baseSubtotal: Number(totalBase.toFixed(2)),
        gstAmount: Number(totalGst.toFixed(2)),
        deliveryCharge: Number(totalDelivery.toFixed(2)),
        discount: Number(totalDiscount.toFixed(2)),
        totalAmount: Number(grandTotal.toFixed(2)),
        orderStatus: "",
        trackingAwb: "",
        courierName: "",
        paymentMethod: "",
        paymentStatus: "",
        invoiceNumber: "",
        gstinPan: "",
      });
      summaryRow.font = { bold: true };

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const todayStr = new Date().toISOString().slice(0, 10);
      anchor.href = url;
      anchor.download = `OptimaConnect_Sales_Report_${todayStr}.xlsx`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.URL.revokeObjectURL(url);

      toast.success(`✅ Downloaded Excel sheet with ${filteredOrders.length} orders!`);
    } catch (err: any) {
      console.error("Export Excel error:", err);
      toast.error("Failed to generate Excel file. Downloading CSV fallback...");
      exportToCSV();
    }
  };

  // Export to CSV fallback
  const exportToCSV = () => {
    if (activeTab === "items") {
      if (filteredOrderItems.length === 0) {
        toast.error("No order items to export");
        return;
      }

      const headers = [
        "#",
        "Date",
        "Image URL",
        "Item Name",
        "Quantity",
      ];

      const rows = filteredOrderItems.map((item, index) => {
        const dateParts = formatOrderDateParts(item.orderDate || item.createdAt);
        return [
          index + 1,
          `"${dateParts.dateStr}"`,
          `"${(item.image || "").replace(/"/g, '""')}"`,
          `"${item.name.replace(/"/g, '""')}"`,
          item.quantity,
        ];
      });

      const csvContent =
        "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute(
        "download",
        `OptimaConnect_Not_Dispatched_Items_${new Date().toISOString().slice(0, 10)}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Non-dispatched order items CSV exported successfully!");
      return;
    }

    if (filteredOrders.length === 0) {
      toast.error("No orders to export");
      return;
    }

    const headers = [
      "Order ID",
      "Customer",
      "Email",
      "Phone",
      "Date & Time",
      "Amount (Base)",
      "GST Amount",
      "Delivery Charge",
      "Discount",
      "Total Amount",
      "Status",
      "Tracking Number",
      "Courier",
      "Payment Method",
      "Payment Status",
      "Invoice Number",
      "GST No",
    ];

    const rows = filteredOrders.map((order) => {
      const dateParts = formatOrderDateParts(order.orderDate || order.createdAt);
      return [
        `"${order._id || order.id}"`,
        `"${(order.shippingDetails?.fullName || order.userName || "").replace(/"/g, '""')}"`,
        `"${(order.shippingDetails?.email || order.userEmail || "").replace(/"/g, '""')}"`,
        `"${order.shippingDetails?.phone || order.userPhone || ""}"`,
        `"${dateParts.dateStr} ${dateParts.timeStr}"`,
        getBaseAmount(order).toFixed(2),
        getGstAmount(order).toFixed(2),
        getDeliveryCharge(order).toFixed(2),
        (order.discount || order.discountApplied || 0).toFixed(2),
        getTotalAmount(order).toFixed(2),
        `"${order.status}"`,
        `"${order.awbNumber || order.manualShippingDetails?.awbNumber || ""}"`,
        `"${order.courierName || order.manualShippingDetails?.courierName || ""}"`,
        `"${getNormalizedPaymentMethod(order.paymentMethod).label}"`,
        `"${getPaymentStatusBadge(order).label}"`,
        `"${getInvoiceNumber(order)}"`,
        `"${getGstNumber(order)}"`,
      ];
    });

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `OptimaConnect_Sales_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Sales report CSV exported successfully!");
  };

  const resetFilters = () => {
    setSearchTerm("");
    setPeriodFilter("all");
    setStartDate("");
    setEndDate("");
    setSelectedMonthLabel("");
    setSelectedMonthIndex(null);
    setSellerFilter("all");
    setDiscountFilter("all");
    setMinDiscount("");
    setMaxDiscount("");
    setOrderStatusFilter("all");
    setPaymentStatusFilter("all");
    setCurrentPage(1);
    toast.success("Filters reset to default.");
  };

  const handleSort = (field: "date" | "amount" | "gst" | "delivery" | "total") => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
  };

  return (
    <WithAuth requiredRoles={["admin"]}>
      <div className="w-full my-6 px-3 sm:px-6 space-y-6 max-w-[1700px] mx-auto">
        {/* Page Header */}
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight flex items-center gap-2.5">
              {activeTab === "items" ? "Not Dispatched Orders" : "Sales Management"}
              <span className="text-xs font-semibold px-2.5 py-0.5 bg-gray-100 text-gray-700 rounded-full border border-gray-200">
                {activeTab === "items"
                  ? `${filteredOrderItems.length} Items`
                  : `${filteredOrders.length} Orders`}
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              {activeTab === "items"
                ? "Review, manage, and export order items awaiting packaging, shipping, and courier dispatch."
                : "Track sales revenue, GST collections, delivery charges, payment statuses, and tax invoices."}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            <button
              onClick={exportToExcel}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium bg-[#EA580C] hover:bg-[#c24500] text-white rounded-lg shadow-xs transition"
              title={
                activeTab === "items"
                  ? "Download Filtered Order Items as Excel (.xlsx)"
                  : "Download Filtered Sales Report as Excel (.xlsx)"
              }
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Excel</span>
              <span className="px-1.5 py-0.2 text-[11px] bg-white/20 rounded font-semibold">
                {activeTab === "items" ? filteredOrderItems.length : filteredOrders.length}
              </span>
            </button>

            <button
              onClick={exportToCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 shadow-xs transition"
              title="Export as CSV"
            >
              <Download className="w-4 h-4 text-gray-500" />
              <span>CSV</span>
            </button>

            <button
              onClick={fetchOrders}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 shadow-xs transition"
              title="Refresh Data"
            >
              <RotateCcw className={`w-4 h-4 text-gray-500 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Analytics Summary Cards for Sales Overview */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                  Total Sales (Gross)
                </span>
                <div className="w-8 h-8 rounded-lg bg-orange-50 text-[#EA580C] flex items-center justify-center">
                  <IndianRupee className="w-4 h-4" />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-2">
                {formatCurrency(summaryMetrics.totalSales)}
              </p>
              <p className="text-[11px] text-emerald-600 font-medium mt-1">
                From {summaryMetrics.receivedPaidCount} Paid Orders
              </p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                  Base Subtotal
                </span>
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Layers className="w-4 h-4" />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-2">
                {formatCurrency(summaryMetrics.totalBase)}
              </p>
              <p className="text-[11px] text-gray-400 mt-1">Excluding taxes & shipping</p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                  GST Collected
                </span>
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Building2 className="w-4 h-4" />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-2">
                {formatCurrency(summaryMetrics.totalGst)}
              </p>
              <p className="text-[11px] text-gray-400 mt-1">CGST + SGST + IGST</p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                  Delivery Charges
                </span>
                <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                  <Truck className="w-4 h-4" />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-2">
                {formatCurrency(summaryMetrics.totalDelivery)}
              </p>
              <p className="text-[11px] text-gray-400 mt-1">Shipping charges collected</p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs col-span-2 sm:col-span-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                  Total Orders
                </span>
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                  <PackageCheck className="w-4 h-4" />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-2">
                {summaryMetrics.totalOrders}
              </p>
              <p className="text-[11px] text-gray-500 mt-1">
                <span className="text-emerald-600 font-semibold">{summaryMetrics.receivedPaidCount} Paid</span> ({summaryMetrics.onlineReceivedCount} Online, {summaryMetrics.codReceivedCount} COD)
              </p>
            </div>
          </div>
        )}

        {/* Operational Summary Cards for Not Dispatched */}
        {activeTab === "items" && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                  Pending Items
                </span>
                <div className="w-8 h-8 rounded-lg bg-orange-50 text-[#EA580C] flex items-center justify-center">
                  <Package className="w-4 h-4" />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-2">
                {notDispatchedMetrics.totalItems}
              </p>
              <p className="text-[11px] text-gray-400 mt-1">Product items to dispatch</p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                  Orders Pending
                </span>
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Layers className="w-4 h-4" />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-2">
                {notDispatchedMetrics.totalOrders}
              </p>
              <p className="text-[11px] text-gray-400 mt-1">Distinct customer orders</p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                  Total Units
                </span>
                <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                  <PackageCheck className="w-4 h-4" />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-2">
                {notDispatchedMetrics.totalUnits}
              </p>
              <p className="text-[11px] text-gray-400 mt-1">Total quantity required</p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                  Pending Value
                </span>
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <IndianRupee className="w-4 h-4" />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-2">
                {formatCurrency(notDispatchedMetrics.totalValue)}
              </p>
              <p className="text-[11px] text-gray-400 mt-1">Pending order fulfillment</p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs col-span-2 sm:col-span-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                  Sellers Involved
                </span>
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Store className="w-4 h-4" />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-2">
                {notDispatchedMetrics.totalSellers}
              </p>
              <p className="text-[11px] text-gray-400 mt-1">Vendors with pending items</p>
            </div>
          </div>
        )}

        {/* Filter Controls Panel (Arranged in a single row) */}
        <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-gray-200 shadow-xs space-y-3">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-end gap-2.5 xl:gap-3 w-full">
            {/* 1. Search */}
            <div className="flex-1 min-w-[200px] xl:min-w-[240px]">
              <label className="block text-[11px] font-medium text-gray-500 uppercase tracking-wider mb-1">
                Search
              </label>
              <div className="relative">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Order ID, Customer, Phone, Invoice, GSTIN..."
                  className="w-full h-9 pl-9 pr-8 py-1.5 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#EA580C] focus:border-[#EA580C] transition placeholder:text-gray-400 text-gray-800"
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* 2. Period (Direct Popup Modal Trigger) */}
            <div className="w-full sm:w-auto lg:w-[170px] xl:w-[195px] shrink-0">
              <label className="block text-[11px] font-medium text-gray-500 uppercase tracking-wider mb-1">
                Period
              </label>
              <button
                type="button"
                onClick={() => openCalendarModal("month")}
                className="w-full h-9 px-3 bg-white hover:bg-gray-50 border border-gray-300 hover:border-gray-400 rounded-lg flex items-center justify-between text-xs text-gray-800 font-medium transition cursor-pointer"
                title="Click to select Month, Presets, or Custom Date Range"
              >
                <div className="flex items-center gap-1.5 truncate">
                  <Calendar size={14} className="text-gray-500 shrink-0" />
                  <span className="truncate">
                    {getPeriodButtonLabel()}
                  </span>
                </div>
                <CalendarDays
                  size={14}
                  className="text-gray-400 shrink-0 ml-1"
                />
              </button>
            </div>

            {/* 3. Seller */}
            <div className="w-full sm:w-auto lg:w-[135px] xl:w-[145px] shrink-0">
              <label className="block text-[11px] font-medium text-gray-500 uppercase tracking-wider mb-1">
                Seller
              </label>
              <select
                value={sellerFilter}
                onChange={(e) => {
                  setSellerFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full h-9 px-2.5 py-1.5 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#EA580C] focus:border-[#EA580C] text-gray-800 font-medium truncate"
              >
                <option value="all">All Sellers</option>
                {sellerOptions.map((seller) => (
                  <option key={seller.email} value={seller.email}>
                    {seller.label}
                  </option>
                ))}
              </select>
            </div>

            {/* 4. Discount (Only for Sales Overview) */}
            {activeTab === "overview" && (
              <div className="w-full sm:w-auto lg:w-[125px] xl:w-[140px] shrink-0">
                <label className="block text-[11px] font-medium text-gray-500 uppercase tracking-wider mb-1">
                  Discount
                </label>
                <select
                  value={discountFilter}
                  onChange={(e) => {
                    setDiscountFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full h-9 px-2.5 py-1.5 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#EA580C] focus:border-[#EA580C] text-gray-800 font-medium truncate"
                >
                  <option value="all">All Discounts</option>
                  <option value="noDiscount">No Discount</option>
                  <option value="discountApplied">Discount Applied</option>
                  <option value="customRange">Custom Range</option>
                </select>
              </div>
            )}

            {/* 5. Order Status (Only for Sales Overview) */}
            {activeTab === "overview" && (
              <div className="w-full sm:w-auto lg:w-[135px] xl:w-[150px] shrink-0">
                <label className="block text-[11px] font-medium text-gray-500 uppercase tracking-wider mb-1">
                  Order Status
                </label>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => {
                    setOrderStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full h-9 px-2.5 py-1.5 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#EA580C] focus:border-[#EA580C] text-gray-800 font-medium truncate"
                >
                  <option value="all">All Statuses</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Cancelled">Cancelled</option>
                  <option value="Returned">Returned</option>
                  <option value="Processing">Processing</option>
                  <option value="Shipped">Shipped</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>
            )}

            {/* 6. Payment Status */}
            <div className="w-full sm:w-auto lg:w-[135px] xl:w-[150px] shrink-0">
              <label className="block text-[11px] font-medium text-gray-500 uppercase tracking-wider mb-1">
                Payment Status
              </label>
              <select
                value={paymentStatusFilter}
                onChange={(e) => {
                  setPaymentStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full h-9 px-2.5 py-1.5 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#EA580C] focus:border-[#EA580C] text-gray-800 font-medium truncate"
              >
                <option value="all">All Payment Statuses</option>
                <option value="paid">Paid</option>
                <option value="cod">COD</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
              </select>
            </div>

            {/* 7. Reset Button */}
            <div className="w-full sm:w-auto shrink-0 flex items-end">
              <button
                onClick={resetFilters}
                className="w-full sm:w-auto h-9 px-3 bg-white hover:bg-gray-50 border border-gray-300 text-gray-700 rounded-lg transition flex items-center justify-center gap-1.5 text-xs font-medium"
                title="Reset all filters"
              >
                <RotateCcw size={13} className="text-gray-500" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Active Custom Date / Month Badge */}
          {periodFilter === "custom" && (startDate || endDate || selectedMonthLabel) && (
            <div className="flex items-center gap-2 pt-2 border-t border-gray-100 flex-wrap">
              <span className="text-[11px] font-medium text-gray-500 uppercase tracking-wider">
                Active Range:
              </span>
              <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-gray-100 text-gray-800 border border-gray-200 rounded-md text-xs font-medium">
                <Calendar size={13} className="text-gray-600" />
                <span>
                  {selectedMonthLabel ||
                    (startDate && endDate
                      ? `${formatToDDMMYYYY(startDate)} – ${formatToDDMMYYYY(endDate)}`
                      : startDate
                      ? `From ${formatToDDMMYYYY(startDate)}`
                      : `Until ${formatToDDMMYYYY(endDate)}`)}
                </span>
                <span className="text-[11px] text-gray-600 bg-white px-1.5 py-0.2 rounded border border-gray-200 font-medium">
                  {filteredOrders.length} orders
                </span>
                <button
                  onClick={() => openCalendarModal("custom")}
                  className="text-gray-700 hover:text-gray-900 underline text-[11px] font-medium ml-0.5"
                >
                  Edit
                </button>
                <button
                  onClick={() => {
                    setPeriodFilter("all");
                    setStartDate("");
                    setEndDate("");
                    setSelectedMonthLabel("");
                    setSelectedMonthIndex(null);
                    setCurrentPage(1);
                  }}
                  className="text-gray-400 hover:text-gray-600 ml-0.5"
                  title="Clear Date Filter"
                >
                  <X size={13} />
                </button>
              </div>
            </div>
          )}

          {/* Conditional Sub-panel: Custom Discount Range */}
          {discountFilter === "customRange" && (
            <div className="flex flex-wrap items-center gap-4 pt-2.5 border-t border-gray-100">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-medium text-gray-600">Discount Range (₹):</span>
                <input
                  type="number"
                  value={minDiscount}
                  onChange={(e) => {
                    setMinDiscount(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Min ₹"
                  className="w-20 px-2 py-1 text-xs bg-white border border-gray-300 rounded-md text-gray-800 focus:outline-none focus:border-gray-400"
                />
                <span className="text-gray-400 text-xs">to</span>
                <input
                  type="number"
                  value={maxDiscount}
                  onChange={(e) => {
                    setMaxDiscount(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Max ₹"
                  className="w-20 px-2 py-1 text-xs bg-white border border-gray-300 rounded-md text-gray-800 focus:outline-none focus:border-gray-400"
                />
              </div>
            </div>
          )}
        </div>

        {/* Table Container */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
          {/* Table Header & Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 border-b border-gray-200 bg-gray-50/60">
            {activeTab === "overview" ? (
              <div className="flex items-center gap-2">
                <Layers size={16} className="text-[#EA580C]" />
                <span className="text-sm font-semibold text-gray-800">Sales Orders Overview</span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-orange-100 text-[#EA580C]">
                  {filteredOrders.length} orders
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Package size={16} className="text-[#EA580C]" />
                <span className="text-sm font-semibold text-gray-800">Not Dispatched Order Items</span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-orange-100 text-[#EA580C]">
                  {filteredOrderItems.length} items
                </span>
              </div>
            )}

            {/* Export in Excel Button for Not Dispatched Tab */}
            {activeTab === "items" && (
              <div className="flex items-center gap-2 pb-2 sm:pb-0 shrink-0">
                <button
                  type="button"
                  onClick={openProductExportModal}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#EA580C] hover:bg-[#c24500] text-white rounded-lg shadow-xs transition cursor-pointer"
                  title="Select product data to export in Excel"
                >
                  <FileSpreadsheet size={14} />
                  <span>Export in Excel</span>
                  {selectedItemKeys.size > 0 && (
                    <span className="px-1.5 py-0.2 text-[10px] bg-white/20 rounded font-semibold">
                      {selectedItemKeys.size}
                    </span>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Quick Selection Toolbar for Not Dispatched Tab */}
          {activeTab === "items" && selectedItemKeys.size > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5 bg-orange-50/90 border-b border-orange-200 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-orange-900">
                  {selectedItemKeys.size} of {filteredOrderItems.length} products selected
                </span>
                <button
                  type="button"
                  onClick={toggleSelectAllItems}
                  className="text-[#EA580C] hover:underline font-medium cursor-pointer"
                >
                  {isAllItemsSelected ? "Deselect All" : "Select All"}
                </button>
                <span className="text-gray-300">•</span>
                <button
                  type="button"
                  onClick={() => setSelectedItemKeys(new Set())}
                  className="text-gray-500 hover:text-gray-700 font-medium cursor-pointer"
                >
                  Clear Selection
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadExportExcel()}
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#EA580C] hover:bg-[#c24500] text-white font-semibold rounded-md shadow-xs transition cursor-pointer"
                >
                  <FileSpreadsheet size={13} />
                  <span>Download Excel ({selectedItemKeys.size})</span>
                </button>
                <button
                  type="button"
                  onClick={openProductExportModal}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 font-medium rounded-md transition cursor-pointer"
                >
                  <SlidersHorizontal size={12} />
                  <span>Choose Columns...</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === "items" ? (
            /* Order Details (Item-wise, Non-Dispatched) Table */
            <div className="overflow-x-auto min-h-[400px]">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-gray-50/80 text-gray-500 uppercase font-semibold text-[11px] border-b border-gray-200 tracking-wider">
                  <tr>
                    <th className="py-3 px-3.5 whitespace-nowrap w-10 text-center">
                      <input
                        type="checkbox"
                        checked={isAllItemsSelected}
                        onChange={toggleSelectAllItems}
                        className="w-4 h-4 text-[#EA580C] rounded border-gray-300 focus:ring-[#EA580C] cursor-pointer"
                        title={isAllItemsSelected ? "Deselect All" : "Select All Products"}
                      />
                    </th>
                    <th className="py-3 px-3.5 whitespace-nowrap w-12 text-center">#</th>
                    <th className="py-3 px-3.5 whitespace-nowrap">Order ID</th>
                    <th
                      className="py-3 px-3.5 whitespace-nowrap cursor-pointer hover:bg-gray-100/70 transition"
                      onClick={() => handleItemSort("date")}
                    >
                      <div className="flex items-center gap-1">
                        <span>Date & Time</span>
                        <ArrowUpDown size={12} className="text-gray-400" />
                      </div>
                    </th>
                    <th
                      className="py-3 px-3.5 whitespace-nowrap cursor-pointer hover:bg-gray-100/70 transition"
                      onClick={() => handleItemSort("name")}
                    >
                      <div className="flex items-center gap-1">
                        <span>Item Name</span>
                        <ArrowUpDown size={12} className="text-gray-400" />
                      </div>
                    </th>
                    <th
                      className="py-3 px-3.5 whitespace-nowrap text-center cursor-pointer hover:bg-gray-100/70 transition"
                      onClick={() => handleItemSort("quantity")}
                    >
                      <div className="flex items-center justify-center gap-1">
                        <span>Quantity</span>
                        <ArrowUpDown size={12} className="text-gray-400" />
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-800">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="py-20 text-center text-gray-500">
                        <div className="flex flex-col items-center justify-center gap-2.5">
                          <div className="w-6 h-6 border-2 border-[#EA580C] border-t-transparent rounded-full animate-spin" />
                          <span className="text-xs font-medium text-gray-500">Loading not dispatched orders...</span>
                        </div>
                      </td>
                    </tr>
                  ) : paginatedOrderItems.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-16 text-center text-gray-500">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <PackageCheck size={32} className="text-gray-300" />
                          <p className="text-sm font-medium text-gray-700">No non-dispatched order items found</p>
                          <p className="text-xs text-gray-400">
                            All matching orders have already been dispatched or no pending orders match the filter
                          </p>
                          <button
                            onClick={resetFilters}
                            className="mt-1 text-xs font-semibold text-[#EA580C] hover:underline cursor-pointer"
                          >
                            Clear all filters
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    paginatedOrderItems.map((item, idx) => {
                      const itemKey = `${item.orderId}_${item.itemIndex}`;
                      const isSelected = selectedItemKeys.has(itemKey);
                      const rowNumber = (currentPage - 1) * itemsPerPage + idx + 1;
                      const dateParts = formatOrderDateParts(item.orderDate || item.createdAt);
                      const shortId = item.orderId?.slice(-6) || "N/A";

                      return (
                        <tr
                          key={`${item.orderId}-${item.itemIndex}-${idx}`}
                          className={`transition-colors group ${
                            isSelected ? "bg-orange-50/50" : "hover:bg-orange-50/30"
                          }`}
                        >
                          {/* 0. Selection Checkbox */}
                          <td className="py-3 px-3.5 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectItem(itemKey)}
                              className="w-4 h-4 text-[#EA580C] rounded border-gray-300 focus:ring-[#EA580C] cursor-pointer"
                              title="Select product for export"
                            />
                          </td>

                          {/* 1. S.No */}
                          <td className="py-3 px-3.5 text-center text-gray-400 text-[11px] font-mono">
                            {rowNumber}
                          </td>

                          {/* 2. Order ID */}
                          <td className="py-3 px-3.5 whitespace-nowrap font-mono text-xs">
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => router.push(`/dashboard/admin/orders/${item.orderId}`)}
                                className="font-bold text-gray-900 hover:text-[#EA580C] hover:underline cursor-pointer"
                                title="View Full Order"
                              >
                                #{shortId}
                              </button>
                              <button
                                onClick={() => handleCopy(item.orderId, "Order ID")}
                                className="text-gray-400 hover:text-gray-600 opacity-0 group-hover:opacity-100 transition p-0.5 cursor-pointer"
                                title="Copy Full Order ID"
                              >
                                <Copy size={11} />
                              </button>
                            </div>
                          </td>

                          {/* 3. Date & Time */}
                          <td className="py-3 px-3.5 whitespace-nowrap">
                            <div className="font-semibold text-gray-800">{dateParts.dateStr}</div>
                            <div className="text-[10px] text-gray-400 font-mono">{dateParts.timeStr}</div>
                          </td>

                          {/* 4. Item Name */}
                          <td className="py-3 px-3.5">
                            <div className="flex items-center gap-2.5 max-w-[340px]">
                              {item.image ? (
                                <img
                                  src={item.image}
                                  alt={item.name}
                                  className="w-10 h-10 rounded-lg object-cover border border-gray-200 shrink-0 bg-gray-50"
                                  onError={(e) => {
                                    (e.target as HTMLElement).style.display = "none";
                                  }}
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center text-gray-400 shrink-0">
                                  <Package className="w-5 h-5 text-gray-400" />
                                </div>
                              )}
                              <div className="flex flex-col min-w-0">
                                <span
                                  className="font-semibold text-gray-900 text-xs truncate max-w-[300px]"
                                  title={item.name}
                                >
                                  {item.name}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* 5. Quantity */}
                          <td className="py-3 px-3.5 whitespace-nowrap text-center">
                            <span className="inline-flex items-center justify-center min-w-[36px] px-2.5 py-1 rounded-md text-xs font-bold bg-orange-50 text-[#EA580C] border border-orange-200">
                              {item.quantity}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto min-h-[400px]">
              <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-gray-50/80 text-gray-500 uppercase font-semibold text-[11px] border-b border-gray-200 tracking-wider">
                <tr>
                  <th className="py-3 px-3.5 whitespace-nowrap">Order ID</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Customer</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Email</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Phone</th>
                  <th
                    className="py-3 px-3.5 whitespace-nowrap cursor-pointer hover:bg-gray-100/70 transition"
                    onClick={() => handleSort("date")}
                  >
                    <div className="flex items-center gap-1">
                      <span>Date & Time</span>
                      <ArrowUpDown size={12} className="text-gray-400" />
                    </div>
                  </th>
                  <th
                    className="py-3 px-3.5 whitespace-nowrap text-right cursor-pointer hover:bg-gray-100/70 transition"
                    onClick={() => handleSort("amount")}
                  >
                    <div className="flex items-center justify-end gap-1">
                      <span>Amount</span>
                      <ArrowUpDown size={12} className="text-gray-400" />
                    </div>
                  </th>
                  <th
                    className="py-3 px-3.5 whitespace-nowrap text-right cursor-pointer hover:bg-gray-100/70 transition"
                    onClick={() => handleSort("gst")}
                  >
                    <div className="flex items-center justify-end gap-1">
                      <span>GST Amount</span>
                      <ArrowUpDown size={12} className="text-gray-400" />
                    </div>
                  </th>
                  <th
                    className="py-3 px-3.5 whitespace-nowrap text-right cursor-pointer hover:bg-gray-100/70 transition"
                    onClick={() => handleSort("delivery")}
                  >
                    <div className="flex items-center justify-end gap-1">
                      <span>Delivery</span>
                      <ArrowUpDown size={12} className="text-gray-400" />
                    </div>
                  </th>
                  <th
                    className="py-3 px-3.5 whitespace-nowrap text-right cursor-pointer hover:bg-gray-100/70 transition"
                    onClick={() => handleSort("total")}
                  >
                    <div className="flex items-center justify-end gap-1">
                      <span>Total Amount</span>
                      <ArrowUpDown size={12} className="text-gray-400" />
                    </div>
                  </th>
                  <th className="py-3 px-3.5 whitespace-nowrap text-center">Status</th>
                  <th className="py-3 px-3.5 whitespace-nowrap text-center">Tracking</th>
                  <th className="py-3 px-3.5 whitespace-nowrap text-center">Payment</th>
                  <th className="py-3 px-3.5 whitespace-nowrap text-center">Payment Status</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Invoice</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">GST No</th>
                  <th className="py-3 px-3.5 whitespace-nowrap text-center">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 text-gray-800">
                {loading ? (
                  <tr>
                    <td colSpan={16} className="py-20 text-center text-gray-500">
                      <div className="flex flex-col items-center justify-center gap-2.5">
                        <div className="w-6 h-6 border-2 border-[#EA580C] border-t-transparent rounded-full animate-spin" />
                        <span className="text-xs font-medium text-gray-500">Loading sales records...</span>
                      </div>
                    </td>
                  </tr>
                ) : paginatedOrders.length === 0 ? (
                  <tr>
                    <td colSpan={16} className="py-16 text-center text-gray-500">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <PackageCheck size={32} className="text-gray-300" />
                        <p className="text-sm font-medium text-gray-700">No matching sales records found</p>
                        <p className="text-xs text-gray-400">
                          Try adjusting filter criteria or clearing active filters
                        </p>
                        <button
                          onClick={resetFilters}
                          className="mt-1 text-xs font-semibold text-[#EA580C] hover:underline"
                        >
                          Clear all filters
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedOrders.map((order) => {
                    const orderId = order._id || order.id || "";
                    const customerName = order.shippingDetails?.fullName || order.userName || "Customer";
                    const customerEmail = order.shippingDetails?.email || order.userEmail || "—";
                    const customerPhone = order.shippingDetails?.phone || order.userPhone || (order.shippingDetails as any)?.mobile || "—";
                    const dateParts = formatOrderDateParts(order.orderDate || order.createdAt);
                    const baseAmount = getBaseAmount(order);
                    const gstAmount = getGstAmount(order);
                    const deliveryCharge = getDeliveryCharge(order);
                    const invoiceNum = getInvoiceNumber(order);
                    const gstNo = getGstNumber(order);
                    const paymentBadge = getPaymentStatusBadge(order);

                    return (
                      <tr
                        key={orderId}
                        className="hover:bg-gray-50/60 transition-colors group"
                      >
                        {/* 1. Order ID */}
                        <td className="py-3 px-3.5 whitespace-nowrap font-medium text-gray-900">
                          <div className="flex items-center gap-1">
                            <span
                              onClick={() => router.push(`/dashboard/admin/orders/${orderId}`)}
                              className="font-mono text-xs text-blue-600 hover:text-blue-800 hover:underline cursor-pointer font-semibold"
                              title={`View Order ${orderId}`}
                            >
                              #{orderId.slice(-8).toUpperCase()}
                            </span>
                            <button
                              onClick={() => handleCopy(orderId, "Order ID")}
                              className="text-gray-400 hover:text-gray-600 opacity-0 group-hover:opacity-100 transition p-0.5"
                              title="Copy Order ID"
                            >
                              <Copy size={11} />
                            </button>
                          </div>
                        </td>

                        {/* 2. Customer */}
                        <td className="py-3 px-3.5 whitespace-nowrap">
                          <span className="font-medium text-gray-900 max-w-[140px] truncate block" title={customerName}>
                            {customerName}
                          </span>
                        </td>

                        {/* 3. Email */}
                        <td className="py-3 px-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-1 max-w-[150px]">
                            <span className="text-gray-600 truncate text-xs" title={customerEmail}>
                              {customerEmail}
                            </span>
                            {customerEmail !== "—" && (
                              <button
                                onClick={() => handleCopy(customerEmail, "Email")}
                                className="text-gray-400 hover:text-gray-600 opacity-0 group-hover:opacity-100 transition p-0.5 shrink-0"
                                title="Copy Email"
                              >
                                <Copy size={11} />
                              </button>
                            )}
                          </div>
                        </td>

                        {/* 4. Phone No */}
                        <td className="py-3 px-3.5 whitespace-nowrap text-xs">
                          <div className="flex items-center gap-1 max-w-[120px]">
                            <span className="text-gray-600 truncate font-mono" title={customerPhone}>
                              {customerPhone}
                            </span>
                            {customerPhone !== "—" && (
                              <button
                                onClick={() => handleCopy(customerPhone, "Phone Number")}
                                className="text-gray-400 hover:text-gray-600 opacity-0 group-hover:opacity-100 transition p-0.5 shrink-0"
                                title="Copy Phone"
                              >
                                <Copy size={11} />
                              </button>
                            )}
                          </div>
                        </td>

                        {/* 5. Date & Time */}
                        <td className="py-3 px-3.5 whitespace-nowrap">
                          <div>
                            <div className="font-medium text-gray-800">{dateParts.dateStr}</div>
                            <div className="text-[11px] text-gray-400">{dateParts.timeStr}</div>
                          </div>
                        </td>

                        {/* 6. Amount (Base) */}
                        <td className="py-3 px-3.5 whitespace-nowrap text-right font-medium text-gray-800">
                          {formatCurrency(baseAmount)}
                        </td>

                        {/* 7. GST Amount */}
                        <td className="py-3 px-3.5 whitespace-nowrap text-right">
                          <span
                            className={`font-medium ${
                              gstAmount > 0 ? "text-gray-800" : "text-gray-400"
                            }`}
                          >
                            {formatCurrency(gstAmount)}
                          </span>
                        </td>

                        {/* 8. Delivery Charge */}
                        <td className="py-3 px-3.5 whitespace-nowrap text-right font-medium text-gray-600">
                          {deliveryCharge > 0 ? formatCurrency(deliveryCharge) : (
                            <span className="text-[11px] text-emerald-600 font-medium">Free</span>
                          )}
                        </td>

                        {/* 9. Total Amount */}
                        <td className="py-3 px-3.5 whitespace-nowrap text-right font-semibold text-gray-900">
                          {formatCurrency(getTotalAmount(order))}
                        </td>

                        {/* 10. Status */}
                        <td className="py-3 px-3.5 whitespace-nowrap text-center">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border ${getStatusBadgeStyle(
                              order.status
                            )}`}
                          >
                            {order.status}
                          </span>
                        </td>

                        {/* 11. Tracking */}
                        <td className="py-3 px-3.5 whitespace-nowrap text-center">
                          {order.awbNumber || order.manualShippingDetails?.awbNumber ? (
                            <div className="inline-flex items-center gap-1.5 justify-center">
                              <button
                                onClick={() => setTrackingOrder(order)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-200 rounded text-[11px] font-medium transition"
                                title="Track Order"
                              >
                                <Truck size={11} className="text-gray-500" />
                                <span>{order.awbNumber || order.manualShippingDetails?.awbNumber}</span>
                              </button>
                              {(order.manualShippingDetails?.trackingLink || order.trackingUrl) && (
                                <a
                                  href={order.manualShippingDetails?.trackingLink || order.trackingUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-500 hover:text-blue-700 p-0.5 rounded hover:bg-blue-50 transition"
                                  title={`Open live tracking on ${order.courierName || order.manualShippingDetails?.courierName || "courier"} portal`}
                                >
                                  <ExternalLink size={12} />
                                </a>
                              )}
                            </div>
                          ) : (
                            <span className="text-gray-400 text-[11px]">—</span>
                          )}
                        </td>

                        {/* 12. Payment Method */}
                        <td className="py-3 px-3.5 whitespace-nowrap text-center">
                          {(() => {
                            const pmInfo = getNormalizedPaymentMethod(order.paymentMethod);
                            return (
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border ${
                                  pmInfo.type === "COD"
                                    ? "bg-blue-50 text-blue-700 border-blue-200"
                                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                                }`}
                              >
                                {pmInfo.label}
                              </span>
                            );
                          })()}
                        </td>

                        {/* 13. Payment Status */}
                        <td className="py-3 px-3.5 whitespace-nowrap text-center">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${paymentBadge.bg}`}
                          >
                            {paymentBadge.label}
                          </span>
                        </td>

                        {/* 14. Invoice Number */}
                        <td className="py-3 px-3.5 whitespace-nowrap font-mono text-xs text-gray-700">
                          {invoiceNum !== "—" && order.status?.toLowerCase() !== 'canceled' && order.status?.toLowerCase() !== 'cancelled' ? (
                            <div className="flex items-center gap-1.5">
                              <span
                                onClick={() => handleDownloadInvoice(order)}
                                className="text-blue-600 hover:text-blue-700 hover:underline cursor-pointer font-medium flex items-center gap-1"
                                title="Click to Download Tax Invoice PDF"
                              >
                                <span>{invoiceNum}</span>
                              </span>
                              <button
                                onClick={() => handleCopy(invoiceNum, "Invoice Number")}
                                className="text-gray-400 hover:text-gray-600 opacity-0 group-hover:opacity-100 transition p-0.5"
                                title="Copy Invoice Number"
                              >
                                <Copy size={11} />
                              </button>
                            </div>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>

                        {/* 15. GST No */}
                        <td className="py-3 px-3.5 whitespace-nowrap font-mono text-xs text-gray-700">
                          {gstNo !== "—" ? (
                            <div className="flex items-center gap-1">
                              <span title={gstNo}>{gstNo}</span>
                              <button
                                onClick={() => handleCopy(gstNo, "GSTIN")}
                                className="text-gray-400 hover:text-gray-600 opacity-0 group-hover:opacity-100 transition p-0.5"
                                title="Copy GSTIN"
                              >
                                <Copy size={11} />
                              </button>
                            </div>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>

                        {/* 16. Actions */}
                        <td className="py-3 px-3.5 whitespace-nowrap text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {/* PDF Invoice Download Button (Icon Only) */}
                            {order.status?.toLowerCase() !== 'canceled' && order.status?.toLowerCase() !== 'cancelled' && (
                              <button
                                onClick={() => handleDownloadInvoice(order)}
                                disabled={downloadingInvoiceId === orderId}
                                className="p-1.5 text-red-600 hover:text-red-700 hover:bg-red-50 rounded transition disabled:opacity-40"
                                title="Download Tax Invoice (PDF)"
                              >
                                {downloadingInvoiceId === orderId ? (
                                  <div className="w-3.5 h-3.5 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
                                ) : (
                                  <FileText size={15} className="text-red-600" />
                                )}
                              </button>
                            )}

                            <button
                              onClick={() => router.push(`/dashboard/admin/orders/${orderId}`)}
                              className="p-1.5 text-gray-500 hover:text-[#EA580C] hover:bg-gray-100 rounded transition"
                              title="View Order Details"
                            >
                              <Eye size={14} />
                            </button>

                            {(order.awbNumber || order.manualShippingDetails?.awbNumber) && (
                              <button
                                onClick={() => setTrackingOrder(order)}
                                className="p-1.5 text-gray-500 hover:text-purple-600 hover:bg-gray-100 rounded transition"
                                title="Track Shipment"
                              >
                                <Truck size={14} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

          {/* Pagination Bar */}
          <div className="px-4 py-3 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3 bg-gray-50/50">
            <div className="flex items-center gap-1.5 text-xs text-gray-500">
              <span>Showing</span>
              <span className="font-semibold text-gray-800">
                {totalEntries === 0
                  ? 0
                  : (currentPage - 1) * itemsPerPage + 1}
              </span>
              <span>to</span>
              <span className="font-semibold text-gray-800">
                {Math.min(currentPage * itemsPerPage, totalEntries)}
              </span>
              <span>of</span>
              <span className="font-semibold text-gray-800">{totalEntries}</span>
              <span>{activeTab === "items" ? "items" : "entries"}</span>
            </div>

            <div className="flex items-center gap-3">
              {/* Rows Per Page */}
              <div className="flex items-center gap-1.5 text-xs text-gray-500">
                <span>Rows:</span>
                <select
                  value={itemsPerPage}
                  onChange={(e) => {
                    setItemsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="px-2 py-1 bg-white border border-gray-300 rounded text-xs text-gray-700 focus:outline-none focus:border-gray-400"
                >
                  <option value={10}>10</option>
                  <option value={15}>15</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>

              {/* Page Navigation */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="p-1 text-gray-600 hover:bg-white border border-gray-300 rounded disabled:opacity-30 disabled:cursor-not-allowed transition"
                  title="Previous Page"
                >
                  <ChevronLeft size={14} />
                </button>
                <span className="px-2.5 py-0.5 bg-white border border-gray-300 rounded text-xs font-semibold text-gray-700">
                  {currentPage} / {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                  disabled={currentPage >= totalPages}
                  className="p-1 text-gray-600 hover:bg-white border border-gray-300 rounded disabled:opacity-30 disabled:cursor-not-allowed transition"
                  title="Next Page"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Tracking Modal */}
        {trackingOrder && (
          <OrderTrackingModal
            isOpen={!!trackingOrder}
            onClose={() => setTrackingOrder(null)}
            orderId={trackingOrder._id || trackingOrder.id || ""}
            awbNumber={trackingOrder.awbNumber || trackingOrder.manualShippingDetails?.awbNumber}
            courierName={trackingOrder.courierName || trackingOrder.manualShippingDetails?.courierName}
            trackingLink={trackingOrder.manualShippingDetails?.trackingLink || trackingOrder.trackingUrl}
          />
        )}

        {/* Product Data Export to Excel Modal */}
        {isExportModalOpen && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4">
            <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col max-h-[90vh]">
              {/* Modal Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 bg-gray-50/70">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-orange-100 text-[#EA580C] flex items-center justify-center shrink-0">
                    <FileSpreadsheet size={20} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-gray-900 tracking-tight">
                      Export Products in Excel
                    </h3>
                    <p className="text-xs text-gray-500">
                      Select which products and data fields to include in your Excel export
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsExportModalOpen(false)}
                  className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-5 overflow-y-auto space-y-5">
                {/* Step 1: Select Products */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                      <span>1. Select Products to Export</span>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-orange-100 text-[#EA580C]">
                        {selectedItemKeys.size} of {filteredOrderItems.length} selected
                      </span>
                    </label>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedItemKeys(
                            new Set(filteredOrderItems.map((it) => `${it.orderId}_${it.itemIndex}`))
                          )
                        }
                        className="text-xs text-[#EA580C] hover:underline font-semibold cursor-pointer"
                      >
                        Select All
                      </button>
                      <span className="text-gray-300">|</span>
                      <button
                        type="button"
                        onClick={() => setSelectedItemKeys(new Set())}
                        className="text-xs text-gray-500 hover:text-gray-700 font-medium cursor-pointer"
                      >
                        Deselect All
                      </button>
                    </div>
                  </div>

                  {/* Search box for products in modal */}
                  <div className="relative mb-2.5">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search product name or order ID..."
                      value={exportModalSearch}
                      onChange={(e) => setExportModalSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#EA580C] focus:bg-white"
                    />
                  </div>

                  {/* Products Checkbox List */}
                  <div className="max-h-56 overflow-y-auto border border-gray-200 rounded-xl divide-y divide-gray-100 bg-white">
                    {filteredOrderItems
                      .filter((it) => {
                        if (!exportModalSearch.trim()) return true;
                        const q = exportModalSearch.toLowerCase().trim();
                        return (
                          it.name.toLowerCase().includes(q) ||
                          it.orderId.toLowerCase().includes(q)
                        );
                      })
                      .map((item) => {
                        const key = `${item.orderId}_${item.itemIndex}`;
                        const checked = selectedItemKeys.has(key);
                        const shortId = item.orderId?.slice(-6) || "N/A";
                        const dateParts = formatOrderDateParts(item.orderDate || item.createdAt);

                        return (
                          <label
                            key={key}
                            className={`flex items-center gap-3 p-2.5 hover:bg-orange-50/40 transition cursor-pointer select-none ${
                              checked ? "bg-orange-50/20" : ""
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSelectItem(key)}
                              className="w-4 h-4 text-[#EA580C] rounded border-gray-300 focus:ring-[#EA580C] cursor-pointer"
                            />

                            {item.image ? (
                              <img
                                src={item.image}
                                alt={item.name}
                                className="w-8 h-8 rounded-md object-cover border border-gray-200 shrink-0 bg-gray-50"
                                onError={(e) => {
                                  (e.target as HTMLElement).style.display = "none";
                                }}
                              />
                            ) : (
                              <div className="w-8 h-8 rounded-md bg-gray-100 border border-gray-200 flex items-center justify-center text-gray-400 shrink-0">
                                <Package size={14} />
                              </div>
                            )}

                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-semibold text-gray-900 truncate" title={item.name}>
                                {item.name}
                              </div>
                              <div className="text-[10px] text-gray-500 flex items-center gap-2 mt-0.5">
                                <span className="font-mono font-medium text-gray-700">#{shortId}</span>
                                <span>•</span>
                                <span>{dateParts.dateStr}</span>
                              </div>
                            </div>

                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-orange-100 text-[#EA580C] shrink-0">
                              Qty: {item.quantity}
                            </span>
                          </label>
                        );
                      })}
                  </div>
                </div>

                {/* Step 2: Select Product Data Columns */}
                <div>
                  <label className="block text-xs font-bold text-gray-800 uppercase tracking-wider mb-2">
                    2. Select Data Columns to Export
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-3 bg-gray-50/70 border border-gray-200 rounded-xl">
                    <label className="flex items-center gap-2 text-xs font-semibold text-gray-900 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={exportColumns.sNo}
                        onChange={(e) => setExportColumns((p) => ({ ...p, sNo: e.target.checked }))}
                        className="w-3.5 h-3.5 text-[#EA580C] rounded border-gray-300 focus:ring-[#EA580C]"
                      />
                      <span>S.No (#)</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs font-semibold text-gray-900 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={exportColumns.date}
                        onChange={(e) => setExportColumns((p) => ({ ...p, date: e.target.checked }))}
                        className="w-3.5 h-3.5 text-[#EA580C] rounded border-gray-300 focus:ring-[#EA580C]"
                      />
                      <span>Order Date</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs font-semibold text-gray-900 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={exportColumns.image}
                        onChange={(e) => setExportColumns((p) => ({ ...p, image: e.target.checked }))}
                        className="w-3.5 h-3.5 text-[#EA580C] rounded border-gray-300 focus:ring-[#EA580C]"
                      />
                      <span className="text-[#EA580C] font-bold">Product Image (Photo)</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs font-semibold text-gray-900 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={exportColumns.itemName}
                        onChange={(e) => setExportColumns((p) => ({ ...p, itemName: e.target.checked }))}
                        className="w-3.5 h-3.5 text-[#EA580C] rounded border-gray-300 focus:ring-[#EA580C]"
                      />
                      <span>Item Name</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs font-semibold text-gray-900 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={exportColumns.quantity}
                        onChange={(e) => setExportColumns((p) => ({ ...p, quantity: e.target.checked }))}
                        className="w-3.5 h-3.5 text-[#EA580C] rounded border-gray-300 focus:ring-[#EA580C]"
                      />
                      <span>Quantity</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={exportColumns.orderId}
                        onChange={(e) => setExportColumns((p) => ({ ...p, orderId: e.target.checked }))}
                        className="w-3.5 h-3.5 text-[#EA580C] rounded border-gray-300 focus:ring-[#EA580C]"
                      />
                      <span>Order ID (Optional)</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={exportColumns.time}
                        onChange={(e) => setExportColumns((p) => ({ ...p, time: e.target.checked }))}
                        className="w-3.5 h-3.5 text-[#EA580C] rounded border-gray-300 focus:ring-[#EA580C]"
                      />
                      <span>Time (Optional)</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={exportColumns.price}
                        onChange={(e) => setExportColumns((p) => ({ ...p, price: e.target.checked }))}
                        className="w-3.5 h-3.5 text-[#EA580C] rounded border-gray-300 focus:ring-[#EA580C]"
                      />
                      <span>Unit Price</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={exportColumns.totalPrice}
                        onChange={(e) => setExportColumns((p) => ({ ...p, totalPrice: e.target.checked }))}
                        className="w-3.5 h-3.5 text-[#EA580C] rounded border-gray-300 focus:ring-[#EA580C]"
                      />
                      <span>Item Total</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={exportColumns.seller}
                        onChange={(e) => setExportColumns((p) => ({ ...p, seller: e.target.checked }))}
                        className="w-3.5 h-3.5 text-[#EA580C] rounded border-gray-300 focus:ring-[#EA580C]"
                      />
                      <span>Seller Name</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={exportColumns.customer}
                        onChange={(e) => setExportColumns((p) => ({ ...p, customer: e.target.checked }))}
                        className="w-3.5 h-3.5 text-[#EA580C] rounded border-gray-300 focus:ring-[#EA580C]"
                      />
                      <span>Customer Name</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={exportColumns.phone}
                        onChange={(e) => setExportColumns((p) => ({ ...p, phone: e.target.checked }))}
                        className="w-3.5 h-3.5 text-[#EA580C] rounded border-gray-300 focus:ring-[#EA580C]"
                      />
                      <span>Customer Phone</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-between px-5 py-3.5 border-t border-gray-200 bg-gray-50/70">
                <button
                  type="button"
                  onClick={() => setIsExportModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 transition cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={selectedItemKeys.size === 0}
                  onClick={() => handleDownloadExportExcel()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#EA580C] hover:bg-[#c24500] disabled:bg-gray-300 disabled:cursor-not-allowed rounded-lg shadow-xs transition cursor-pointer"
                >
                  <FileSpreadsheet size={15} />
                  <span>Export {selectedItemKeys.size} Products to Excel</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Calendar & Month Picker Modal */}
        {isCalendarModalOpen && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-lg rounded-xl shadow-xl border border-gray-200 overflow-hidden flex flex-col max-h-[90vh]">
              {/* Modal Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 bg-gray-50/50">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-gray-100 text-gray-700 rounded-lg">
                    <CalendarDays size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">
                      Date & Period Filter
                    </h3>
                    <p className="text-xs text-gray-500">
                      Select by month, presets, or custom date range
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsCalendarModalOpen(false)}
                  className="p-1 text-gray-400 hover:text-gray-600 rounded transition"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-5 overflow-y-auto space-y-4">
                {/* Quick Presets */}
                <div>
                  <span className="block text-[11px] font-medium text-gray-500 uppercase tracking-wider mb-2">
                    Quick Presets
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { key: "all", label: "All Time" },
                      { key: "today", label: "Today" },
                      { key: "yesterday", label: "Yesterday" },
                      { key: "thisWeek", label: "This Week" },
                      { key: "lastWeek", label: "Last Week" },
                      { key: "thisMonth", label: "This Month" },
                      { key: "lastMonth", label: "Last Month" },
                      { key: "last7days", label: "Last 7 Days" },
                      { key: "last30days", label: "Last 30 Days" },
                      { key: "thisYear", label: "This Year" },
                      { key: "lastYear", label: "Last Year" },
                    ].map((preset) => {
                      const isActive =
                        (preset.key === "all" && periodFilter === "all") ||
                        (preset.key === periodFilter);
                      return (
                        <button
                          key={preset.key}
                          onClick={() => handleApplyPreset(preset.key)}
                          className={`px-2.5 py-1 rounded text-xs font-medium transition ${
                            isActive
                              ? "bg-[#EA580C] text-white font-semibold"
                              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Tab Switcher */}
                <div className="flex border-b border-gray-200">
                  <button
                    onClick={() => setCalendarTab("month")}
                    className={`pb-2 px-3 text-xs font-medium transition border-b-2 flex items-center gap-1.5 ${
                      calendarTab === "month"
                        ? "border-[#EA580C] text-[#EA580C] font-semibold"
                        : "border-transparent text-gray-500 hover:text-gray-700"
                    }`}
                  >
                    <Calendar size={13} />
                    <span>Select Month</span>
                  </button>
                  <button
                    onClick={() => setCalendarTab("custom")}
                    className={`pb-2 px-3 text-xs font-medium transition border-b-2 flex items-center gap-1.5 ${
                      calendarTab === "custom"
                        ? "border-[#EA580C] text-[#EA580C] font-semibold"
                        : "border-transparent text-gray-500 hover:text-gray-700"
                    }`}
                  >
                    <CalendarDays size={13} />
                    <span>Custom Date Range (DD/MM/YYYY)</span>
                  </button>
                </div>

                {/* Tab 1: Monthly Grid Selector */}
                {calendarTab === "month" && (
                  <div className="space-y-3">
                    {/* Year Navigation */}
                    <div className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-lg border border-gray-200">
                      <button
                        onClick={() => setSelectedYear((prev) => prev - 1)}
                        className="p-1 text-gray-600 hover:bg-white rounded transition"
                        title="Previous Year"
                      >
                        <ChevronLeft size={15} />
                      </button>

                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-medium text-gray-500">Year:</span>
                        <select
                          value={selectedYear}
                          onChange={(e) => setSelectedYear(Number(e.target.value))}
                          className="px-2 py-0.5 bg-white border border-gray-300 rounded text-xs font-bold text-gray-800 focus:outline-none"
                        >
                          {[2027, 2026, 2025, 2024, 2023, 2022, 2021, 2020].map((yr) => (
                            <option key={yr} value={yr}>
                              {yr}
                            </option>
                          ))}
                        </select>
                      </div>

                      <button
                        onClick={() => setSelectedYear((prev) => prev + 1)}
                        className="p-1 text-gray-600 hover:bg-white rounded transition"
                        title="Next Year"
                      >
                        <ChevronRight size={15} />
                      </button>
                    </div>

                    {/* 12 Months Grid */}
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {MONTH_NAMES.map((monthName, idx) => {
                        const isSelected =
                          selectedMonthIndex === idx &&
                          periodFilter === "custom" &&
                          startDate.startsWith(`${selectedYear}-${String(idx + 1).padStart(2, "0")}`);

                        return (
                          <button
                            key={monthName}
                            onClick={() => handleSelectMonth(selectedYear, idx)}
                            className={`py-2 px-2 rounded-lg text-center transition border text-xs font-medium ${
                              isSelected
                                ? "bg-[#EA580C] text-white border-[#EA580C] font-semibold"
                                : "bg-white hover:bg-gray-50 border-gray-200 text-gray-700"
                            }`}
                          >
                            <span>{monthName}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Tab 2: Custom Date Range (DD/MM/YYYY) */}
                {calendarTab === "custom" && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* From Date */}
                      <div className="space-y-1">
                        <label className="block text-xs font-medium text-gray-700">
                          From Date (DD/MM/YYYY):
                        </label>
                        <input
                          type="date"
                          value={tempStartDate}
                          onChange={(e) => setTempStartDate(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:border-gray-400"
                        />
                        {tempStartDate && (
                          <p className="text-[11px] text-gray-500">
                            {formatToDDMMYYYY(tempStartDate)}
                          </p>
                        )}
                      </div>

                      {/* To Date */}
                      <div className="space-y-1">
                        <label className="block text-xs font-medium text-gray-700">
                          To Date (DD/MM/YYYY):
                        </label>
                        <input
                          type="date"
                          value={tempEndDate}
                          onChange={(e) => setTempEndDate(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:border-gray-400"
                        />
                        {tempEndDate && (
                          <p className="text-[11px] text-gray-500">
                            {formatToDDMMYYYY(tempEndDate)}
                          </p>
                        )}
                      </div>
                    </div>

                    {(tempStartDate || tempEndDate) && (
                      <div className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg flex items-center justify-between text-xs text-gray-700">
                        <span>
                          {tempStartDate ? formatToDDMMYYYY(tempStartDate) : "Start"} –{" "}
                          {tempEndDate ? formatToDDMMYYYY(tempEndDate) : "Today"}
                        </span>
                        <button
                          onClick={() => {
                            setTempStartDate("");
                            setTempEndDate("");
                          }}
                          className="text-xs text-gray-500 hover:text-gray-800 underline"
                        >
                          Clear
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="px-5 py-3 border-t border-gray-200 bg-gray-50/50 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handleApplyPreset("all")}
                  className="text-xs text-gray-600 hover:text-gray-900 font-medium"
                >
                  Reset to All Time
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsCalendarModalOpen(false)}
                    className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 rounded-md transition"
                  >
                    Cancel
                  </button>

                  {calendarTab === "custom" && (
                    <button
                      type="button"
                      onClick={() => handleApplyCustomDateRange(tempStartDate, tempEndDate)}
                      className="px-4 py-1.5 text-xs font-medium text-white bg-[#EA580C] hover:bg-[#c24500] rounded-md transition shadow-xs"
                    >
                      Apply Range
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </WithAuth>
  );
};

function AdminSalesPageWrapper() {
  return (
    <Suspense fallback={<Loading />}>
      <AdminSalesPage />
    </Suspense>
  );
}

export default AdminSalesPageWrapper;
