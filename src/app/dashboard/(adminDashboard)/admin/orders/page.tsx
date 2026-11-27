"use client";

import React, { useEffect, useState, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { getUrlParam, getUrlArrayParam, getUrlNumberParam, updateUrlParams } from "@/lib/utils/urlParams";
import Axios from "axios";
import Loading from "@/app/components/ui/Loading";
import toast from "@/app/lib/toast";
import WithAuth from "@/lib/utils/withAuth";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import {
  Copy,
  Search,
  Filter,
  RotateCcw,
  Download,
  Calendar,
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
  Package,
  PackageCheck,
  Clock,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import PaymentCell from "@/app/(commonLayout)/components/shared/pay-seller";
import AdminOrderSkeleton from "../components/skeleton/AdminOrdersSkeleton";
import TrackingStatus from "../../../(sellerDashboard)/seller/components/TrackingStatus";
import OrderTrackingModal from "../../../(sellerDashboard)/seller/components/OrderTrackingModal";
import ShipOrderModal from "../../../(sellerDashboard)/seller/components/ShipOrderModal";
import ManualRefundModal from "./ManualRefundModal";
import PartialDispatchModal from "./PartialDispatchModal";
import { MultiSelectFilter, FilterOption } from "./MultiSelectFilter";
import {
  isOrderPartiallyRefunded,
  isOrderFullyRefunded,
  getOrderFinancialSummary,
  OrderFinancialSummary,
} from "./orderFinancials";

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
  return null;
};

const formatOrderDateParts = (date: string) => {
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

interface ShippingDetails {
  fullName: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  state?: string;
  country?: string;
}

interface OrderItem {
  sellerEmail: string;
  sellerName?: string;
  productName?: string;
  name?: string;
  price?: number;
  quantity?: number;
  hsnCode?: string;
  productImage?: string | string[];
  productImages?: string[];
  image?: string;
  isRefunded?: boolean;
  refundedAt?: string;
  refundAmount?: number;
  refundTransactionId?: string;
}

interface Order {
  id: any;
  totalPrice: any;
  totalAmount?: number;
  paymentMethod: string;
  transactionId: string;
  _id: string;
  shippingDetails: ShippingDetails;
  orderDate: string;
  createdAt?: string;
  grandTotal: number;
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
  adminPaymentStatus?:
    | "pending"
    | "received"
    | "paidToSeller"
    | "refund_pending_seller"
    | "refund_pending"
    | "refund_rejected_by_seller"
    | "refunded"
    | "partially_refunded"
    | "failed"
    | "payment_failed";
  sellerRefundApproval?: {
    decision: "APPROVED" | "REJECTED";
    message?: string;
    respondedAt?: string;
    respondedBy?: string;
  };
  refundDetails?: {
    amount: number;
    method: "ORIGINAL_PAYMENT" | "MANUAL";
    processedAt?: string;
    transactionId?: string;
    isPartial?: boolean;
    items?: any[];
  };
  items: OrderItem[];
  awbNumber?: string;
  courierName?: string;
  shiprocketOrderId?: number;
  shiprocketShipmentId?: number;
  manualShippingDetails?: {
    courierName?: string;
    awbNumber?: string;
    trackingLink?: string;
  };
  trackingUrl?: string;
  netFinalAmount?: number;
  refundAmount?: number;
}

const ORDER_STATUS_OPTIONS: FilterOption[] = [
  { label: "Pending", value: "Pending", badgeColor: "bg-yellow-400" },
  { label: "Confirmed", value: "Confirmed", badgeColor: "bg-blue-400" },
  { label: "Processing", value: "Processing", badgeColor: "bg-blue-500" },
  { label: "Shipped", value: "Shipped", badgeColor: "bg-purple-500" },
  { label: "Picked Up", value: "Picked Up", badgeColor: "bg-indigo-500" },
  { label: "Partially Delivered", value: "Partially Delivered", badgeColor: "bg-teal-500" },
  { label: "Delivered", value: "Delivered", badgeColor: "bg-emerald-500" },
  { label: "Partially Fulfilled", value: "Partially Fulfilled", badgeColor: "bg-amber-500" },
  { label: "Return Requested", value: "Return Requested", badgeColor: "bg-orange-500" },
  { label: "Canceled", value: "Canceled", badgeColor: "bg-red-500" },
  { label: "Refunded", value: "refunded", badgeColor: "bg-purple-500" },
  { label: "Refund Pending", value: "refund_pending", badgeColor: "bg-yellow-400" },
];

const PAYMENT_STATUS_OPTIONS: FilterOption[] = [
  { label: "Paid / Received", value: "paid", badgeColor: "bg-emerald-500" },
  { label: "Pending (Unpaid)", value: "pending", badgeColor: "bg-yellow-400" },
  { label: "Cash on Delivery (COD)", value: "cod", badgeColor: "bg-blue-500" },
  { label: "Payment Failed", value: "failed", badgeColor: "bg-red-500" },
  { label: "Refunded (Full)", value: "refunded", badgeColor: "bg-purple-500" },
  { label: "Partially Refunded", value: "partially_refunded", badgeColor: "bg-amber-500" },
  { label: "Refund Pending", value: "refund_pending", badgeColor: "bg-yellow-400" },
  { label: "Awaiting Seller Approval", value: "refund_pending_seller", badgeColor: "bg-amber-400" },
  { label: "Seller Rejected Refund", value: "refund_rejected_by_seller", badgeColor: "bg-rose-500" },
];

const PAYMENT_METHOD_OPTIONS: FilterOption[] = [
  { label: "Online (HDFC / Cards / UPI)", value: "online" },
  { label: "Cash on Delivery (COD)", value: "cod" },
];

// Check if an order has received payment (Pure Top-Level Function)
const isOrderPaymentReceived = (order: Order): boolean => {
  if (!order) return false;
  const status = (order.adminPaymentStatus || "").toLowerCase();
  const pm = (order.paymentMethod || "").toLowerCase();

  // Fully refunded, failed, or canceled orders are never counted as received revenue
  if (status === "failed" || status === "payment_failed" || isOrderFullyRefunded(order)) {
    return false;
  }
  if (order.status === "Canceled" && !isOrderPartiallyRefunded(order)) {
    return false;
  }

  // Explicitly marked received or paid to seller
  if (status === "received" || status === "paidtoseller" || status === "paid") {
    return true;
  }

  // Online payment gateways with valid transaction ID or received/completed status
  if (
    ["hdfc", "online", "online payment", "juspay", "cards", "upi", "card", "netbanking", "wallet"].some((m) =>
      pm.includes(m)
    ) &&
    (!!order.transactionId || status === "received" || status === "paidtoseller" || status === "paid")
  ) {
    return true;
  }

  // Cash on Delivery (COD) collected upon Delivery or marked received
  if (
    (pm === "cod" || pm.includes("cash")) &&
    (order.status === "Delivered" || status === "received" || status === "paidtoseller" || status === "paid")
  ) {
    return true;
  }

  // bKash paid
  if (
    ["bkash", "adminbkash"].some((m) => pm.includes(m)) &&
    (status === "paidtoseller" || status === "received" || status === "paid")
  ) {
    return true;
  }

  return false;
};

const AdminOrders: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filter States (Persisted in URL across refresh)
  const [searchQuery, setSearchQuery] = useState<string>(() => getUrlParam("search", ""));
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>(() => getUrlArrayParam("status", []));
  const [selectedPaymentStatuses, setSelectedPaymentStatuses] = useState<string[]>(() => getUrlArrayParam("paymentStatus", []));
  const [selectedPaymentMethods, setSelectedPaymentMethods] = useState<string[]>(() => getUrlArrayParam("paymentMethod", []));
  const [selectedSellers, setSelectedSellers] = useState<string[]>(() => getUrlArrayParam("seller", []));

  // Advanced Filter States (Persisted in URL across refresh)
  const [datePreset, setDatePreset] = useState<string>(() => getUrlParam("datePreset", "all"));
  const [startDate, setStartDate] = useState<string>(() => getUrlParam("startDate", ""));
  const [endDate, setEndDate] = useState<string>(() => getUrlParam("endDate", ""));
  const [minAmount, setMinAmount] = useState<string>(() => getUrlParam("minAmount", ""));
  const [maxAmount, setMaxAmount] = useState<string>(() => getUrlParam("maxAmount", ""));
  const [fulfillmentFilter, setFulfillmentFilter] = useState<string>(() => getUrlParam("fulfillment", "all"));
  const [sortBy, setSortBy] = useState<string>(() => getUrlParam("sortBy", "date-desc"));

  // Pagination State (Persisted in URL across refresh)
  const [currentPage, setCurrentPage] = useState<number>(() => getUrlNumberParam("page", 1));
  const [pageSize, setPageSize] = useState<number>(() => getUrlNumberParam("pageSize", 25));

  const [showAdvancedFilters, setShowAdvancedFilters] = useState<boolean>(() => {
    return (
      getUrlParam("datePreset", "all") !== "all" ||
      !!getUrlParam("startDate") ||
      !!getUrlParam("endDate") ||
      !!getUrlParam("minAmount") ||
      !!getUrlParam("maxAmount") ||
      getUrlParam("fulfillment", "all") !== "all"
    );
  });
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);
  const [trackingOrder, setTrackingOrder] = useState<Order | null>(null);
  const [shippingOrder, setShippingOrder] = useState<Order | null>(null);
  const [refundOrder, setRefundOrder] = useState<Order | null>(null);
  const [dispatchOrder, setDispatchOrder] = useState<Order | null>(null);
  const [downloadingLabelId, setDownloadingLabelId] = useState<string | null>(null);
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState<string | null>(null);
  const [activeActionDropdown, setActiveActionDropdown] = useState<string | null>(null);


  const router = useRouter();
  const user = useSelector((state: RootState) => state.auth.user);
  const isInitialized = useSelector((state: RootState) => state.auth.isInitialized);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest(".action-dropdown-container")) {
        setActiveActionDropdown(null);
      }
    };
    document.addEventListener("click", handleOutsideClick);
    return () => document.removeEventListener("click", handleOutsideClick);
  }, []);

  useEffect(() => {
    if (!isInitialized) return;
    if (user?.role !== "admin") {
      setError("Access denied. Admins only.");
      setLoading(false);
      return;
    }

    fetchOrders();
  }, [isInitialized, user]);

  const fetchOrders = async () => {
    try {
      const response = await Axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout`,
        { withCredentials: true }
      );
      setOrders(response.data.data || []);
      setLoading(false);
    } catch (err) {
      setError("Failed to fetch orders. Please try again.");
      setLoading(false);
    }
  };

  const updateOrderStatus = async (orderId: string, currentStatus: string) => {
    try {
      let newStatus = "";
      if (currentStatus === "Pending") newStatus = "Processing";
      else if (currentStatus === "Shipped") newStatus = "Delivered";

      await Axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout/update-status/${orderId}`,
        { status: newStatus },
        { withCredentials: true }
      );
      toast.success(`Order status updated to ${newStatus}`);
      fetchOrders();
    } catch (err) {
      toast.error("Failed to update order status. Please try again.");
    }
  };


  const cancelOrder = async (orderId: string) => {
    if (!orderId) {
      toast.error("❌ Invalid order ID");
      return;
    }

    const confirmed = window.confirm("Are you sure you want to cancel this order?");
    if (!confirmed) return;

    const loadingToastId = toast.loading("Cancelling order...");

    try {
      await Axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout/update-status/${orderId}`,
        { status: "Canceled" },
        { withCredentials: true }
      );

      toast.update(loadingToastId, {
        render: "✅ Order canceled successfully!",
        type: "success",
        isLoading: false,
        autoClose: 5000,
      });

      fetchOrders();
    } catch (err: any) {
      toast.dismiss(loadingToastId);
      toast.error(err?.response?.data?.message || "❌ Failed to cancel order. Please try again.");
    }
  };

  const deleteOrder = cancelOrder;

  const downloadPlatformLabel = async (
    orderId: string,
    existingToastId?: string | number
  ) => {
    if (!orderId) return;
    setDownloadingLabelId(orderId);
    let loadingToastId = existingToastId;
    if (!loadingToastId) {
      loadingToastId = toast.loading("Generating A4 Shipping Label PDF...");
    }

    try {
      const response = await Axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout/shipping-label-pdf/${orderId}`,
        {
          responseType: "blob",
          withCredentials: true,
        }
      );

      if (response.data.type === "application/json") {
        const text = await response.data.text();
        const json = JSON.parse(text);
        throw new Error(json.message || "Failed to generate shipping label PDF");
      }

      const contentDisposition = response.headers["content-disposition"];
      let filename = `OptimaConnect-Shipping-Label-A4-${orderId.slice(-6)}.pdf`;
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
          render: "✅ Official A4 Shipping Label downloaded!",
          type: "success",
          isLoading: false,
          autoClose: 3000,
        });
      } else {
        toast.success("✅ Official A4 Shipping Label downloaded!");
      }
    } catch (err: any) {
      // Direct Printable HTML Fallback if PDF generation fails or server has no chromium
      try {
        const htmlRes = await Axios.get(
          `${process.env.NEXT_PUBLIC_API_URL}/checkout/shipping-label-html/${orderId}`,
          {
            withCredentials: true,
          }
        );

        if (
          htmlRes.data &&
          typeof htmlRes.data === "string" &&
          (htmlRes.data.includes("Parcel") ||
            htmlRes.data.includes("Shipping") ||
            htmlRes.data.includes("<!DOCTYPE html>"))
        ) {
          const printWindow = window.open("", "_blank");
          if (printWindow) {
            printWindow.document.open();
            printWindow.document.write(htmlRes.data);
            printWindow.document.close();
            setTimeout(() => {
              try {
                printWindow.focus();
                printWindow.print();
              } catch {
                // Ignore focus/print errors
              }
            }, 350);

            if (loadingToastId) {
              toast.update(loadingToastId, {
                render: "✅ A4 Shipping label opened for printing!",
                type: "success",
                isLoading: false,
                autoClose: 3000,
              });
            } else {
              toast.success("✅ A4 Shipping label opened for printing!");
            }
            return;
          } else {
            const blob = new Blob([htmlRes.data], { type: "text/html" });
            const blobUrl = window.URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = blobUrl;
            link.download = `OptimaConnect-Shipping-Label-A4-${orderId.slice(-6)}.html`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(blobUrl);

            if (loadingToastId) {
              toast.update(loadingToastId, {
                render: "✅ A4 Shipping Label HTML downloaded!",
                type: "success",
                isLoading: false,
                autoClose: 3000,
              });
            } else {
              toast.success("✅ A4 Shipping Label HTML downloaded!");
            }
            return;
          }
        }
      } catch (fallbackErr) {
        // Fallback failed as well
      }

      if (loadingToastId) {
        toast.update(loadingToastId, {
          render: err?.message || "❌ Failed to download shipping label.",
          type: "error",
          isLoading: false,
          autoClose: 4000,
        });
      } else {
        toast.error("❌ Failed to download shipping label.");
      }
    } finally {
      setDownloadingLabelId(null);
    }
  };

  const downloadShiprocketLabel = async (orderId: string) => {
    if (!orderId) return;
    setDownloadingLabelId(orderId);
    let loadingToastId: string | number | undefined;

    try {
      loadingToastId = toast.loading("Fetching shipping label...");
      let labelOpened = false;

      try {
        const { data: fulfillmentRes } = await Axios.get(
          `${process.env.NEXT_PUBLIC_API_URL}/courier/fulfillment/for-order/${orderId}`,
          { withCredentials: true }
        );

        const fulfillmentId = fulfillmentRes?.data?.fulfillmentId;
        if (fulfillmentId) {
          const { data: documentsRes } = await Axios.post(
            `${process.env.NEXT_PUBLIC_API_URL}/courier/fulfillment/${fulfillmentId}/documents`,
            {},
            { withCredentials: true }
          );

          const { labelUrl, manifestUrl } = documentsRes?.data || {};

          if (labelUrl) {
            window.open(labelUrl, "_blank");
            labelOpened = true;
          }
          if (manifestUrl) {
            window.open(manifestUrl, "_blank");
            labelOpened = true;
          }
        }
      } catch (shiprocketErr: any) {
        // Fall back to platform label
      }

      if (labelOpened) {
        toast.update(loadingToastId, {
          render: "✅ Shiprocket Courier Label opened in new tab!",
          type: "success",
          isLoading: false,
          autoClose: 3000,
        });
      } else {
        await downloadPlatformLabel(orderId, loadingToastId);
      }
    } catch (err: any) {
      if (loadingToastId) {
        toast.update(loadingToastId, {
          render: "❌ Failed to download shipping label.",
          type: "error",
          isLoading: false,
          autoClose: 4000,
        });
      } else {
        toast.error("❌ Failed to download shipping label.");
      }
    } finally {
      setDownloadingLabelId(null);
    }
  };

  const downloadInvoice = async (orderId: string) => {
    if (!orderId) return;

    const targetOrder = orders.find((o) => (o.id || o._id) === orderId);
    if (
      (targetOrder?.status?.toLowerCase() === "canceled" ||
        targetOrder?.status?.toLowerCase() === "cancelled") &&
      !isOrderPartiallyRefunded(targetOrder)
    ) {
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
      let filename = `invoice-${orderId.slice(-6)}.pdf`;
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
      // Direct Printable HTML Fallback if PDF engine is unavailable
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
          const blob = new Blob([htmlRes.data], {
            type: "text/html;charset=utf-8",
          });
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
        // Fallback failed as well
      }

      if (loadingToastId) {
        toast.update(loadingToastId, {
          render: err?.message || "❌ Failed to download tax invoice PDF.",
          type: "error",
          isLoading: false,
          autoClose: 4000,
        });
      } else {
        toast.error("❌ Failed to download tax invoice PDF.");
      }
    } finally {
      setDownloadingInvoiceId(null);
    }
  };

  // Extract unique sellers with counts (scanning all items across all orders)
  const sellerOptions: FilterOption[] = useMemo(() => {
    const sellerCountMap = new Map<string, { label: string; count: number }>();
    orders.forEach((order) => {
      const seenOrderSellers = new Set<string>();
      (order.items || []).forEach((item) => {
        const key = (item.sellerEmail || item.sellerName || "Unknown").toLowerCase().trim();
        if (key && !seenOrderSellers.has(key)) {
          seenOrderSellers.add(key);
          const label = item.sellerName || item.sellerEmail || "Unknown Seller";
          const existing = sellerCountMap.get(key);
          if (existing) {
            existing.count += 1;
          } else {
            sellerCountMap.set(key, { label, count: 1 });
          }
        }
      });
    });

    return Array.from(sellerCountMap.entries())
      .map(([value, { label, count }]) => ({
        label: `${label} (${count})`,
        value,
        count,
      }))
      .sort((a, b) => (b.count || 0) - (a.count || 0));
  }, [orders]);

  // Status counts for badge indicators
  const statusOptionsWithCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    orders.forEach((o) => {
      const payStatus = (o.adminPaymentStatus || "").toLowerCase();
      if (payStatus === "refunded") {
        counts["refunded"] = (counts["refunded"] || 0) + 1;
      }
      if (payStatus === "refund_pending" || payStatus === "refund_pending_seller") {
        counts["refund_pending"] = (counts["refund_pending"] || 0) + 1;
      }
      const partiallyRefunded = isOrderPartiallyRefunded(o);
      const effectiveSt = (partiallyRefunded && (o.status === "Canceled" || o.status?.toLowerCase() === "cancelled"))
        ? "Partially Fulfilled"
        : o.status;

      if (effectiveSt === "Canceled" && payStatus !== "refunded") {
        counts["Canceled"] = (counts["Canceled"] || 0) + 1;
      } else if (effectiveSt !== "Canceled") {
        counts[effectiveSt] = (counts[effectiveSt] || 0) + 1;
      }
    });
    return ORDER_STATUS_OPTIONS.map((opt) => ({
      ...opt,
      count: counts[opt.value] || 0,
    }));
  }, [orders]);

  // Counts for Quick Navigation Status Tabs across all orders
  const tabCounts = useMemo(() => {
    let confirmed = 0;
    let shipped = 0;
    let delivered = 0;
    let pending = 0;
    let canceled = 0;
    let refunded = 0;

    orders.forEach((o) => {
      const partiallyRefunded = isOrderPartiallyRefunded(o);
      const st = (partiallyRefunded && (o.status === "Canceled" || o.status?.toLowerCase() === "cancelled"))
        ? "Partially Fulfilled"
        : o.status;
      const payStatus = (o.adminPaymentStatus || "").toLowerCase();
      if (payStatus === "refunded") {
        refunded++;
      } else if (st === "Canceled") {
        canceled++;
      } else if (st === "Confirmed" || st === "Partially Fulfilled") confirmed++;
      else if (st === "Shipped" || st === "Picked Up") shipped++;
      else if (st === "Delivered") delivered++;
      else if (st === "Pending" || st === "Processing") pending++;
    });

    return {
      all: orders.length,
      confirmed,
      shipped,
      delivered,
      pending,
      canceled,
      refunded,
    };
  }, [orders]);

  // Determine active quick status tab
  const activeQuickTab = useMemo(() => {
    if (selectedStatuses.length === 1 && selectedPaymentStatuses.length === 0) {
      return selectedStatuses[0];
    }
    if (selectedStatuses.length === 0 && selectedPaymentStatuses.length === 0) {
      return "all";
    }
    return "custom";
  }, [selectedStatuses, selectedPaymentStatuses]);

  // Quick tab click handler
  const handleQuickTabClick = (tabKey: string) => {
    setCurrentPage(1);
    if (tabKey === "all") {
      setSelectedStatuses([]);
      setSelectedPaymentStatuses([]);
    } else {
      setSelectedStatuses([tabKey]);
      setSelectedPaymentStatuses([]);
    }
  };

  // Dynamic counts for Payment Statuses
  const paymentStatusOptionsWithCounts = useMemo(() => {
    const counts: Record<string, number> = {
      paid: 0,
      pending: 0,
      cod: 0,
      failed: 0,
    };

    orders.forEach((order) => {
      const pm = (order.paymentMethod || "").toLowerCase();
      const adminPayStatus = (order.adminPaymentStatus || "").toLowerCase();

      if (isOrderPaymentReceived(order)) counts.paid++;
      if (adminPayStatus === "failed" || adminPayStatus === "payment_failed") counts.failed++;
      if (pm === "cod") counts.cod++;
      if (
        !isOrderPaymentReceived(order) &&
        adminPayStatus !== "failed" &&
        adminPayStatus !== "payment_failed" &&
        order.status !== "Canceled"
      ) {
        counts.pending++;
      }
    });

    return PAYMENT_STATUS_OPTIONS.map((opt) => ({
      ...opt,
      count: counts[opt.value] || 0,
    }));
  }, [orders]);

  // Main Multi-filter function
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      // 1. Universal Text Search (Search Order ID, Customer, Items, Seller, Location, Txn, AWB)
      if (searchQuery.trim() !== "") {
        const query = searchQuery.toLowerCase().trim();
        const orderId = (order.id || order._id || "").toLowerCase();
        const customerName = (order.shippingDetails?.fullName || "").toLowerCase();
        const customerEmail = (order.shippingDetails?.email || "").toLowerCase();
        const customerPhone = (order.shippingDetails?.phone || "").toLowerCase();
        const city = (order.shippingDetails?.city || "").toLowerCase();
        const postalCode = (order.shippingDetails?.postalCode || "").toLowerCase();
        const txnId = (order.transactionId || "").toLowerCase();
        const awb = (order.manualShippingDetails?.awbNumber || order.awbNumber || "").toLowerCase();
        const courier = (order.manualShippingDetails?.courierName || order.courierName || "").toLowerCase();

        const matchesItemOrSeller = (order.items || []).some(
          (item) =>
            (item.productName || item.name || "").toLowerCase().includes(query) ||
            (item.sellerName || "").toLowerCase().includes(query) ||
            (item.sellerEmail || "").toLowerCase().includes(query) ||
            (item.hsnCode || "").toLowerCase().includes(query)
        );

        const matches =
          orderId.includes(query) ||
          customerName.includes(query) ||
          customerEmail.includes(query) ||
          customerPhone.includes(query) ||
          city.includes(query) ||
          postalCode.includes(query) ||
          txnId.includes(query) ||
          awb.includes(query) ||
          courier.includes(query) ||
          matchesItemOrSeller;

        if (!matches) return false;
      }

      // 2. Order Status Multi-Select Filter
      if (selectedStatuses.length > 0) {
        const adminPayStatus = (order.adminPaymentStatus || "").toLowerCase();
        const matchesStatus = selectedStatuses.some((val) => {
          if (val === "refunded") {
            return adminPayStatus === "refunded";
          }
          if (val === "refund_pending") {
            return (
              adminPayStatus === "refund_pending" ||
              adminPayStatus === "refund_pending_seller"
            );
          }
          const partiallyRefunded = isOrderPartiallyRefunded(order);
          const effectiveSt = (partiallyRefunded && (order.status === "Canceled" || order.status?.toLowerCase() === "cancelled"))
            ? "Partially Fulfilled"
            : order.status;

          if (val === "Canceled") {
            return (
              effectiveSt === "Canceled" &&
              (selectedStatuses.includes("refunded") || adminPayStatus !== "refunded")
            );
          }
          return effectiveSt === val;
        });
        if (!matchesStatus) {
          return false;
        }
      }

      // 3. Payment Status Multi-Select Filter
      if (selectedPaymentStatuses.length > 0) {
        const pm = (order.paymentMethod || "").toLowerCase();
        const adminPayStatus = (order.adminPaymentStatus || "").toLowerCase();

        const matchesAnyPaymentStatus = selectedPaymentStatuses.some((val) => {
          if (val === "paid") {
            return isOrderPaymentReceived(order);
          }
          if (val === "pending") {
            const partiallyRefunded = isOrderPartiallyRefunded(order);
            const isFullyCanceled = (order.status === "Canceled" || order.status?.toLowerCase() === "cancelled") && !partiallyRefunded;
            return (
              !isOrderPaymentReceived(order) &&
              adminPayStatus !== "failed" &&
              adminPayStatus !== "payment_failed" &&
              adminPayStatus !== "refunded" &&
              !isFullyCanceled
            );
          }
          if (val === "failed") {
            return adminPayStatus === "failed" || adminPayStatus === "payment_failed";
          }
          if (val === "cod") {
            return pm === "cod";
          }
          if (val === "refunded") {
            return adminPayStatus === "refunded";
          }
          if (val === "refund_pending") {
            return adminPayStatus === "refund_pending";
          }
          if (val === "refund_pending_seller") {
            return adminPayStatus === "refund_pending_seller";
          }
          if (val === "refund_rejected_by_seller") {
            return adminPayStatus === "refund_rejected_by_seller";
          }
          return false;
        });

        if (!matchesAnyPaymentStatus) return false;
      }

      // 4. Payment Method Multi-Select Filter
      if (selectedPaymentMethods.length > 0) {
        const pm = (order.paymentMethod || "").toLowerCase();
        const matchesMethod = selectedPaymentMethods.some((method) => {
          if (method === "online") {
            return ["hdfc", "online", "online payment", "juspay", "cards", "upi", "card", "netbanking", "wallet"].some(
              (m) => pm.includes(m)
            );
          }
          if (method === "cod") {
            return pm === "cod" || pm.includes("cash");
          }
          return false;
        });
        if (!matchesMethod) return false;
      }

      // 5. Seller Multi-Select Filter (Matches any item in order)
      if (selectedSellers.length > 0) {
        const matchesSeller = (order.items || []).some((item) => {
          const sellerEmail = (item.sellerEmail || "").toLowerCase().trim();
          const sellerName = (item.sellerName || "").toLowerCase().trim();
          return selectedSellers.some((s) => s === sellerEmail || s === sellerName);
        });
        if (!matchesSeller) return false;
      }

      // 6. Fulfillment / Tracking Filter
      if (fulfillmentFilter === "has_tracking") {
        const hasAwb = !!(order.manualShippingDetails?.awbNumber || order.awbNumber);
        if (!hasAwb) return false;
      } else if (fulfillmentFilter === "no_tracking") {
        const hasAwb = !!(order.manualShippingDetails?.awbNumber || order.awbNumber);
        if (hasAwb) return false;
      }

      // 7. Amount Range Filter (Uses Net Final Amount after deducting refunds)
      const totalAmount = getOrderFinancialSummary(order).netFinalAmount;
      if (minAmount !== "" && !isNaN(Number(minAmount))) {
        if (totalAmount < Number(minAmount)) return false;
      }
      if (maxAmount !== "" && !isNaN(Number(maxAmount))) {
        if (totalAmount > Number(maxAmount)) return false;
      }

      // 8. Date Range Filter
      const orderTime = new Date(order.orderDate || order.createdAt || 0).getTime();
      if (!isNaN(orderTime) && orderTime > 0) {
        const now = new Date();
        if (datePreset === "today") {
          const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
          if (orderTime < todayStart) return false;
        } else if (datePreset === "yesterday") {
          const yesterdayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).getTime();
          const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
          if (orderTime < yesterdayStart || orderTime >= todayStart) return false;
        } else if (datePreset === "last7") {
          const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).getTime();
          if (orderTime < sevenDaysAgo) return false;
        } else if (datePreset === "last30") {
          const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).getTime();
          if (orderTime < thirtyDaysAgo) return false;
        } else if (datePreset === "thisMonth") {
          const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
          if (orderTime < monthStart) return false;
        } else if (datePreset === "custom") {
          if (startDate) {
            const startTimestamp = new Date(startDate).setHours(0, 0, 0, 0);
            if (orderTime < startTimestamp) return false;
          }
          if (endDate) {
            const endTimestamp = new Date(endDate).setHours(23, 59, 59, 999);
            if (orderTime > endTimestamp) return false;
          }
        }
      }

      return true;
    });
  }, [
    orders,
    searchQuery,
    selectedStatuses,
    selectedPaymentStatuses,
    selectedPaymentMethods,
    selectedSellers,
    fulfillmentFilter,
    minAmount,
    maxAmount,
    datePreset,
    startDate,
    endDate,
  ]);

  // Sorted Orders
  const sortedOrders = useMemo(() => {
    const list = [...filteredOrders];
    if (sortBy === "date-desc") {
      return list.sort(
        (a, b) =>
          new Date(b.orderDate || b.createdAt || 0).getTime() -
          new Date(a.orderDate || a.createdAt || 0).getTime()
      );
    }
    if (sortBy === "date-asc") {
      return list.sort(
        (a, b) =>
          new Date(a.orderDate || a.createdAt || 0).getTime() -
          new Date(b.orderDate || b.createdAt || 0).getTime()
      );
    }
    if (sortBy === "amount-desc") {
      return list.sort(
        (a, b) =>
          getOrderFinancialSummary(b).netFinalAmount -
          getOrderFinancialSummary(a).netFinalAmount
      );
    }
    if (sortBy === "amount-asc") {
      return list.sort(
        (a, b) =>
          getOrderFinancialSummary(a).netFinalAmount -
          getOrderFinancialSummary(b).netFinalAmount
      );
    }
    return list;
  }, [filteredOrders, sortBy]);

  // Summary Metrics of Filtered Orders (Counting gross collections and net retained revenue after refunds)
  const metrics = useMemo(() => {
    const totalCount = filteredOrders.length;
    const paidOrders = filteredOrders.filter(isOrderPaymentReceived);
    const receivedRevenue = paidOrders.reduce(
      (sum, o) => sum + getOrderFinancialSummary(o).netFinalAmount,
      0
    );

    const wasPaymentReceived = (o: Order) => {
      const status = (o.adminPaymentStatus || "").toLowerCase();
      const pm = (o.paymentMethod || "").toLowerCase();
      const isCod = pm === "cod" || pm.includes("cash");
      const isOnline = ["hdfc", "online", "online payment", "juspay", "cards", "upi", "card", "netbanking", "wallet"].some((m) => pm.includes(m));
      return (
        status === "received" ||
        status === "paidtoseller" ||
        status === "paid" ||
        status === "refunded" ||
        status === "partially_refunded" ||
        getOrderFinancialSummary(o).hasRefund ||
        (isOnline && !!o.transactionId && status !== "failed" && status !== "payment_failed") ||
        (isCod && (o.status === "Delivered" || status === "received" || status === "paid"))
      );
    };

    const paymentReceivedOrders = filteredOrders.filter(wasPaymentReceived);
    const totalAmountReceived = paymentReceivedOrders.reduce(
      (sum, o) => sum + getOrderFinancialSummary(o).grossTotal,
      0
    );

    const codOrders = filteredOrders.filter((o) => {
      const pm = (o.paymentMethod || "").toLowerCase();
      return pm === "cod" || pm.includes("cash");
    });
    const shippedCount = filteredOrders.filter(
      (o) => o.status === "Shipped" || o.status === "Picked Up"
    ).length;
    const deliveredCount = filteredOrders.filter((o) => o.status === "Delivered").length;
    const pendingCount = filteredOrders.filter(
      (o) => o.status === "Pending" || o.status === "Processing" || o.status === "Confirmed"
    ).length;
    const refundedOrders = filteredOrders.filter((o) => {
      const fin = getOrderFinancialSummary(o);
      return fin.hasRefund;
    });
    const refundedRevenue = filteredOrders.reduce(
      (sum, o) => sum + getOrderFinancialSummary(o).refundAmount,
      0
    );

    return {
      totalCount,
      totalAmountReceived,
      receivedRevenue,
      paidOrdersCount: paidOrders.length,
      codCount: codOrders.length,
      shippedCount,
      deliveredCount,
      pendingCount,
      refundedCount: refundedOrders.length,
      refundedRevenue,
    };
  }, [filteredOrders]);

  // Active filters count
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (searchQuery.trim()) count++;
    if (selectedStatuses.length > 0) count += selectedStatuses.length;
    if (selectedPaymentStatuses.length > 0) count += selectedPaymentStatuses.length;
    if (selectedPaymentMethods.length > 0) count += selectedPaymentMethods.length;
    if (selectedSellers.length > 0) count += selectedSellers.length;
    if (datePreset !== "all") count++;
    if (minAmount || maxAmount) count++;
    if (fulfillmentFilter !== "all") count++;
    return count;
  }, [
    searchQuery,
    selectedStatuses,
    selectedPaymentStatuses,
    selectedPaymentMethods,
    selectedSellers,
    datePreset,
    minAmount,
    maxAmount,
    fulfillmentFilter,
  ]);

  const clearAllFilters = () => {
    setSearchQuery("");
    setSelectedStatuses([]);
    setSelectedPaymentStatuses([]);
    setSelectedPaymentMethods([]);
    setSelectedSellers([]);
    setDatePreset("all");
    setStartDate("");
    setEndDate("");
    setMinAmount("");
    setMaxAmount("");
    setFulfillmentFilter("all");
    setCurrentPage(1);
  };

  // Pagination slicing
  const totalPages = Math.max(1, Math.ceil(sortedOrders.length / pageSize));
  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedOrders.slice(start, start + pageSize);
  }, [sortedOrders, currentPage, pageSize]);

  const isInitialMount = useRef(true);

  // Sync state changes with URL query parameters so refresh keeps all filters
  useEffect(() => {
    updateUrlParams(
      {
        search: searchQuery,
        status: selectedStatuses,
        paymentStatus: selectedPaymentStatuses,
        paymentMethod: selectedPaymentMethods,
        seller: selectedSellers,
        datePreset,
        startDate,
        endDate,
        minAmount,
        maxAmount,
        fulfillment: fulfillmentFilter,
        sortBy,
        page: currentPage,
        pageSize,
      },
      {
        search: "",
        status: [],
        paymentStatus: [],
        paymentMethod: [],
        seller: [],
        datePreset: "all",
        startDate: "",
        endDate: "",
        minAmount: "",
        maxAmount: "",
        fulfillment: "all",
        sortBy: "date-desc",
        page: 1,
        pageSize: 25,
      }
    );
  }, [
    searchQuery,
    selectedStatuses,
    selectedPaymentStatuses,
    selectedPaymentMethods,
    selectedSellers,
    datePreset,
    startDate,
    endDate,
    minAmount,
    maxAmount,
    fulfillmentFilter,
    sortBy,
    currentPage,
    pageSize,
  ]);

  // Reset to page 1 whenever filters change, except on initial mount
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    setCurrentPage(1);
  }, [
    searchQuery,
    selectedStatuses,
    selectedPaymentStatuses,
    selectedPaymentMethods,
    selectedSellers,
    datePreset,
    startDate,
    endDate,
    minAmount,
    maxAmount,
    fulfillmentFilter,
    pageSize,
  ]);

  // Export Filtered Orders to CSV
  const exportToCSV = () => {
    if (filteredOrders.length === 0) {
      toast.warn("No orders to export.");
      return;
    }

    const headers = [
      "Order ID",
      "Customer Name",
      "Customer Email",
      "Customer Phone",
      "City",
      "Postal Code",
      "Seller",
      "Date",
      "Gross Amount (INR)",
      "Refund Amount (INR)",
      "Final Net Amount (INR)",
      "Status",
      "Payment Method",
      "Payment Status",
      "Transaction ID",
      "AWB Number",
      "Courier Name",
    ];

    const rows = filteredOrders.map((o) => {
      const fin = getOrderFinancialSummary(o);
      return [
        `"${o.id || o._id}"`,
        `"${(o.shippingDetails?.fullName || "").replace(/"/g, '""')}"`,
        `"${o.shippingDetails?.email || ""}"`,
        `"${o.shippingDetails?.phone || ""}"`,
        `"${(o.shippingDetails?.city || "").replace(/"/g, '""')}"`,
        `"${o.shippingDetails?.postalCode || ""}"`,
        `"${(o.items?.[0]?.sellerName || o.items?.[0]?.sellerEmail || "").replace(/"/g, '""')}"`,
        `"${o.orderDate || ""}"`,
        fin.grossTotal.toFixed(2),
        fin.refundAmount.toFixed(2),
        fin.netFinalAmount.toFixed(2),
        `"${o.status}"`,
        `"${o.paymentMethod || ""}"`,
        `"${o.adminPaymentStatus || ""}"`,
        `"${o.transactionId || ""}"`,
        `"${o.manualShippingDetails?.awbNumber || o.awbNumber || ""}"`,
        `"${o.manualShippingDetails?.courierName || o.courierName || ""}"`,
      ];
    });

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `OptimaConnect_Admin_Orders_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Exported ${filteredOrders.length} orders to CSV!`);
  };

  const renderPaymentStatusBadge = (order: Order) => {
    const status = (order.adminPaymentStatus || "").toLowerCase();
    const pm = (order.paymentMethod || "").toLowerCase();

    if (status === "failed" || status === "payment_failed") {
      return (
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">
          Failed
        </span>
      );
    }

    if (isOrderFullyRefunded(order)) {
      const isManual = order.refundDetails?.method === "MANUAL";
      const refundAmt = order.refundDetails?.amount || order.grandTotal || order.totalPrice || 0;
      return (
        <div className="flex flex-col items-center gap-0.5">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-800 border border-purple-200 shadow-2xs">
            Refunded
          </span>
          <span className="text-[11px] font-semibold text-purple-700">
            ₹{Number(refundAmt).toFixed(2)} · {isManual ? "NEFT" : "Online"}
          </span>
          {order.refundDetails?.transactionId && (
            <span
              className="text-[9px] font-mono text-purple-900 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200 max-w-[130px] truncate"
              title={`Refund Txn: ${order.refundDetails.transactionId}`}
            >
              Txn: {order.refundDetails.transactionId}
            </span>
          )}
        </div>
      );
    }

    if (isOrderPartiallyRefunded(order)) {
      const isManual = order.refundDetails?.method === "MANUAL";
      const refundAmt = order.refundDetails?.amount || 0;
      return (
        <div className="flex flex-col items-center gap-0.5">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-300 shadow-2xs">
            Partially Refunded
          </span>
          <span className="text-[11px] font-semibold text-amber-800">
            ₹{Number(refundAmt).toFixed(2)} refunded · {isManual ? "NEFT" : "Online"}
          </span>
          {order.refundDetails?.transactionId && (
            <span
              className="text-[9px] font-mono text-amber-900 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 max-w-[130px] truncate"
              title={`Refund Txn: ${order.refundDetails.transactionId}`}
            >
              Txn: {order.refundDetails.transactionId}
            </span>
          )}
        </div>
      );
    }

    if (status === "refund_pending" || status === "refund_pending_seller") {
      const isSeller = status === "refund_pending_seller";
      const refundAmt = order.refundDetails?.amount || order.grandTotal || order.totalPrice || 0;
      return (
        <div className="flex flex-col items-center gap-0.5">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-300 shadow-2xs">
            {isSeller ? "Awaiting Seller" : "Refund Pending"}
          </span>
          <span className="text-[11px] font-semibold text-amber-800">
            ₹{Number(refundAmt).toFixed(2)}
          </span>
        </div>
      );
    }

    if (status === "refund_rejected_by_seller") {
      return (
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-700 border border-rose-200">
          Seller Rejected Refund
        </span>
      );
    }

    if (["hdfc", "online", "online payment", "juspay"].includes(pm)) {
      if (order.transactionId || status === "received") {
        return (
          <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
            Done
          </span>
        );
      }
      return (
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800">
          Pending
        </span>
      );
    }

    if (["bkash", "adminbkash"].includes(pm)) {
      if (status === "paidtoseller") {
        return (
          <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
            Paid to Seller
          </span>
        );
      }
      return (
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-700">
          Paid to Admin
        </span>
      );
    }

    if (order.status === "Delivered") {
      return (
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
          COD (Paid)
        </span>
      );
    }
    if (order.status === "Canceled") {
      return (
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-600">
          COD (Canceled)
        </span>
      );
    }
    return (
      <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">
        COD (Pending)
      </span>
    );
  };

  if (loading) return <AdminOrderSkeleton />;
  if (error)
    return (
      <div className="text-center text-red-500 py-12">
        {error} <br />
        <button
          onClick={() => router.push("/")}
          className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-md"
        >
          Go Back
        </button>
      </div>
    );

  return (
    <div className="w-full my-6 px-3 sm:px-6 space-y-6">
      {/* Header & Metrics */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight flex items-center gap-2">
            Admin Order Management
            <span className="text-xs sm:text-sm font-semibold px-2.5 py-0.5 bg-gray-100 text-gray-700 rounded-full border border-gray-200">
              {orders.length} Total
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Filter, inspect, track, and manage all multi-vendor platform orders.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={exportToCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 shadow-xs transition-colors"
          >
            <Download className="w-4 h-4 text-gray-500" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAdvancedFilters((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors shadow-xs ${
              showAdvancedFilters
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Advanced Filters</span>
          </button>
        </div>
      </div>

      {/* Quick Status Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
        {[
          { label: "All Orders", count: tabCounts.all, key: "all" },
          { label: "Confirmed", count: tabCounts.confirmed, key: "Confirmed" },
          { label: "Shipped", count: tabCounts.shipped, key: "Shipped" },
          { label: "Delivered", count: tabCounts.delivered, key: "Delivered" },
          { label: "Pending", count: tabCounts.pending, key: "Pending" },
          { label: "Canceled", count: tabCounts.canceled, key: "Canceled" },
          { label: "Refunded", count: tabCounts.refunded, key: "refunded" },
        ].map((tab) => {
          const isActive = activeQuickTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleQuickTabClick(tab.key)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all shadow-2xs ${
                isActive
                  ? tab.key === "refunded"
                    ? "bg-purple-600 text-white shadow-xs"
                    : "bg-blue-600 text-white shadow-xs"
                  : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-gray-100 text-gray-700"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Metrics Quick Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
              Matching Orders
            </div>
            <div className="text-lg sm:text-xl font-bold text-gray-900">
              {metrics.totalCount}
            </div>
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1">
              Sale Amount
              <span className="text-[9px] font-semibold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                After Refund
              </span>
            </div>
            <div className="text-lg sm:text-xl font-bold text-gray-900">
              ₹{metrics.receivedRevenue.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
            </div>
            <div className="text-[10px] text-gray-400 font-semibold">
              Gross: ₹{metrics.totalAmountReceived.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
            </div>
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
              COD Orders
            </div>
            <div className="text-lg sm:text-xl font-bold text-gray-900">
              {metrics.codCount}
            </div>
            <div className="text-[10px] text-indigo-600 font-medium">
              Cash on delivery
            </div>
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
              Shipped / In Transit
            </div>
            <div className="text-lg sm:text-xl font-bold text-gray-900">
              {metrics.shippedCount}
            </div>
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-green-50 text-green-600 flex items-center justify-center shrink-0">
            <PackageCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
              Delivered
            </div>
            <div className="text-lg sm:text-xl font-bold text-gray-900">
              {metrics.deliveredCount}
            </div>
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
              Pending / In Progress
            </div>
            <div className="text-lg sm:text-xl font-bold text-gray-900">
              {metrics.pendingCount}
            </div>
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <span className="text-base font-bold">↩</span>
          </div>
          <div>
            <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
              Refunded
            </div>
            <div className="text-lg sm:text-xl font-bold text-purple-700">
              {metrics.refundedCount}
            </div>
            <div className="text-[10px] text-purple-600 font-medium">
              ₹{metrics.refundedRevenue.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
            </div>
          </div>
        </div>
      </div>

      {/* Main Filter Toolbar */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3">
        {/* Row 1: Universal Search Bar & Core Multi-Selects */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Universal Search Input */}
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search by Order ID, Customer, Email, City, AWB, Txn ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-gray-50/70 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Multi-Select: Order Status */}
          <MultiSelectFilter
            label="Order Status"
            options={statusOptionsWithCounts}
            selectedValues={selectedStatuses}
            onChange={setSelectedStatuses}
            placeholder="Search status..."
            icon={<Filter className="w-3.5 h-3.5" />}
          />

          {/* Multi-Select: Payment Status */}
          <MultiSelectFilter
            label="Payment Status"
            options={paymentStatusOptionsWithCounts}
            selectedValues={selectedPaymentStatuses}
            onChange={setSelectedPaymentStatuses}
            placeholder="Search payment status..."
            icon={<CreditCard className="w-3.5 h-3.5" />}
          />

          {/* Multi-Select: Payment Method */}
          <MultiSelectFilter
            label="Payment Method"
            options={PAYMENT_METHOD_OPTIONS}
            selectedValues={selectedPaymentMethods}
            onChange={setSelectedPaymentMethods}
            placeholder="Search method..."
            icon={<CreditCard className="w-3.5 h-3.5" />}
          />

          {/* Multi-Select: Seller */}
          <MultiSelectFilter
            label="Seller"
            options={sellerOptions}
            selectedValues={selectedSellers}
            onChange={setSelectedSellers}
            placeholder="Filter by seller name/email..."
            searchable={true}
            icon={<Building2 className="w-3.5 h-3.5" />}
          />

          {/* Sort Dropdown */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg bg-white font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="date-desc">Newest First</option>
            <option value="date-asc">Oldest First</option>
            <option value="amount-desc">Amount: High to Low</option>
            <option value="amount-asc">Amount: Low to High</option>
          </select>
        </div>

        {/* Row 2: Collapsible Advanced Filters */}
        <AnimatePresence>
          {showAdvancedFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-t border-gray-100 pt-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 bg-gray-50/60 p-3.5 rounded-lg border border-gray-200/80">
                {/* Date Preset */}
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wider mb-1">
                    Date Filter
                  </label>
                  <select
                    value={datePreset}
                    onChange={(e) => setDatePreset(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="all">All Time</option>
                    <option value="today">Today</option>
                    <option value="yesterday">Yesterday</option>
                    <option value="last7">Last 7 Days</option>
                    <option value="last30">Last 30 Days</option>
                    <option value="thisMonth">This Month</option>
                    <option value="custom">Custom Date Range</option>
                  </select>
                </div>

                {/* Custom Date Range Picker */}
                {datePreset === "custom" ? (
                  <div className="sm:col-span-2 grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wider mb-1">
                        From Date
                      </label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full px-2 py-1.5 text-xs bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wider mb-1">
                        To Date
                      </label>
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full px-2 py-1.5 text-xs bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wider mb-1">
                      Fulfillment Status
                    </label>
                    <select
                      value={fulfillmentFilter}
                      onChange={(e) => setFulfillmentFilter(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="all">All Orders</option>
                      <option value="has_tracking">Shipped / Has AWB Tracking</option>
                      <option value="no_tracking">Pending Shipping (No AWB)</option>
                    </select>
                  </div>
                )}

                {/* Amount Range */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wider mb-1">
                      Min Total (₹)
                    </label>
                    <input
                      type="number"
                      placeholder="0"
                      value={minAmount}
                      onChange={(e) => setMinAmount(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wider mb-1">
                      Max Total (₹)
                    </label>
                    <input
                      type="number"
                      placeholder="99999"
                      value={maxAmount}
                      onChange={(e) => setMaxAmount(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>

                {/* Page Size */}
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wider mb-1">
                    Rows Per Page
                  </label>
                  <select
                    value={pageSize}
                    onChange={(e) => setPageSize(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value={25}>25 per page</option>
                    <option value={50}>50 per page</option>
                    <option value={100}>100 per page</option>
                    <option value={500}>500 per page</option>
                  </select>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Row 3: Active Filters Chips Bar */}
        {activeFiltersCount > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-gray-100">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mr-1">
              Active Filters ({activeFiltersCount}):
            </span>

            {/* Search Query Chip */}
            {searchQuery && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">
                <span>Search: &ldquo;{searchQuery}&rdquo;</span>
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="hover:text-blue-950"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {/* Status Chips */}
            {selectedStatuses.map((st) => (
              <span
                key={st}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800 border border-purple-200"
              >
                <span>Status: {st}</span>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedStatuses(selectedStatuses.filter((s) => s !== st))
                  }
                  className="hover:text-purple-950"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}

            {/* Payment Status Chips */}
            {selectedPaymentStatuses.map((pst) => {
              const label =
                PAYMENT_STATUS_OPTIONS.find((o) => o.value === pst)?.label || pst;
              return (
                <span
                  key={pst}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-200"
                >
                  <span>Pay Status: {label}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedPaymentStatuses(
                        selectedPaymentStatuses.filter((p) => p !== pst)
                      )
                    }
                    className="hover:text-emerald-950"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              );
            })}

            {/* Payment Method Chips */}
            {selectedPaymentMethods.map((pm) => (
              <span
                key={pm}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-cyan-100 text-cyan-800 border border-cyan-200"
              >
                <span>Method: {pm.toUpperCase()}</span>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedPaymentMethods(
                      selectedPaymentMethods.filter((m) => m !== pm)
                    )
                  }
                  className="hover:text-cyan-950"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}

            {/* Seller Chips */}
            {selectedSellers.map((s) => (
              <span
                key={s}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800 border border-indigo-200"
              >
                <span>Seller: {s}</span>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedSellers(selectedSellers.filter((sel) => sel !== s))
                  }
                  className="hover:text-indigo-950"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}

            {/* Date Preset Chip */}
            {datePreset !== "all" && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800 border border-amber-200">
                <span>
                  Date:{" "}
                  {datePreset === "custom"
                    ? `${startDate || "Start"} to ${endDate || "End"}`
                    : datePreset}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDatePreset("all");
                    setStartDate("");
                    setEndDate("");
                  }}
                  className="hover:text-amber-950"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {/* Amount Chip */}
            {(minAmount || maxAmount) && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-teal-100 text-teal-800 border border-teal-200">
                <span>
                  ₹{minAmount || "0"} - ₹{maxAmount || "∞"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setMinAmount("");
                    setMaxAmount("");
                  }}
                  className="hover:text-teal-950"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {/* Fulfillment Chip */}
            {fulfillmentFilter !== "all" && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800 border border-orange-200">
                <span>
                  {fulfillmentFilter === "has_tracking"
                    ? "Shipped (Has AWB)"
                    : "Pending Shipping (No AWB)"}
                </span>
                <button
                  type="button"
                  onClick={() => setFulfillmentFilter("all")}
                  className="hover:text-orange-950"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {/* Clear All Button */}
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold text-red-600 hover:bg-red-50 hover:underline transition-colors ml-auto"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset All</span>
            </button>
          </div>
        )}
      </div>

      {/* Orders Table */}
      <div className="w-full overflow-x-auto rounded-xl shadow border border-gray-200 bg-white">
        <table className="min-w-full bg-white text-sm text-left">
          <thead className="bg-gray-50 text-gray-600 uppercase text-xs font-semibold border-b border-gray-200">
            <tr>
              <th className="py-3 px-4">Order ID</th>
              <th className="py-3 px-4 w-[280px] min-w-[280px] max-w-[280px]">Customer</th>
              <th className="py-3 px-4">Email / Phone</th>
              <th className="py-3 px-4">Items</th>
              <th className="py-3 px-4">Seller</th>
              <th className="py-3 px-4 text-center">Date & Time</th>
              <th className="py-3 px-4 text-center" title="Net Final Amount after deducting refunds">Final Amount</th>
              <th className="py-3 px-4 text-center">Status</th>
              <th className="py-3 px-4 text-center">Tracking</th>
              <th className="py-3 px-4 text-center">Payment Method</th>
              <th className="py-3 px-4 text-center">Payment Status</th>
              <th className="py-3 px-4 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="text-gray-700 divide-y divide-gray-100">
            {paginatedOrders.length > 0 ? (
              paginatedOrders.map((order) => {
                const uniqueSellers = Array.from(
                  new Set(
                    (order.items || [])
                      .map((it) => it.sellerName || it.sellerEmail)
                      .filter(Boolean)
                  )
                );
                const sellerDisplay =
                  uniqueSellers.length > 0 ? uniqueSellers.join(", ") : "Platform";
                const totalItemsCount = (order.items || []).reduce(
                  (sum, item) => sum + (item.quantity || 1),
                  0
                );
                const allItemNames = (order.items || [])
                  .map((it: any) => it.productName || it.name || "Item")
                  .filter(Boolean);
                const firstItem = (order.items || [])[0];
                const firstItemName = allItemNames[0] || "Item";
                const firstItemQty = firstItem?.quantity || 1;
                const firstItemImage = getOrderItemImage(firstItem);
                const remainingItemsCount = Math.max(0, (order.items || []).length - 1);

                return (
                  <tr
                    key={order._id}
                    className="hover:bg-gray-50/80 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono text-gray-800 font-semibold whitespace-nowrap">
                      #{(order.id || order._id)?.slice(-6) || "N/A"}
                    </td>
                    <td className="py-3.5 px-4 w-[280px] min-w-[280px] max-w-[280px] font-medium text-gray-900">
                      <div className="truncate max-w-[280px]" title={order.shippingDetails?.fullName || "N/A"}>
                        {order.shippingDetails?.fullName || "N/A"}
                      </div>
                      {order.shippingDetails?.city && (
                        <div
                          className="text-[11px] text-gray-400 font-normal truncate max-w-[280px]"
                          title={`${order.shippingDetails.city}${order.shippingDetails.postalCode ? `, ${order.shippingDetails.postalCode}` : ""}`}
                        >
                          {order.shippingDetails.city}
                          {order.shippingDetails.postalCode
                            ? `, ${order.shippingDetails.postalCode}`
                            : ""}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-gray-600">
                      <div>{order.shippingDetails?.email || "N/A"}</div>
                      {order.shippingDetails?.phone && (
                        <div className="text-[11px] text-gray-400 font-mono">
                          {order.shippingDetails.phone}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2.5 max-w-[260px]">
                        {firstItemImage ? (
                          <img
                            src={firstItemImage}
                            alt={firstItemName}
                            className="w-10 h-10 rounded-lg object-cover border border-gray-200 shrink-0 bg-gray-50 shadow-2xs"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = "none";
                            }}
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center text-gray-400 shrink-0">
                            <Package className="w-5 h-5 text-gray-400" />
                          </div>
                        )}
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <div
                            className="font-semibold text-gray-900 text-xs truncate max-w-[190px]"
                            title={allItemNames.join(", ")}
                          >
                            {firstItemName} {firstItemQty > 1 ? `(x${firstItemQty})` : ""}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                              {totalItemsCount} item{totalItemsCount !== 1 ? "s" : ""}
                            </span>
                            {remainingItemsCount > 0 && (
                              <span
                                className="text-[10px] text-gray-500 font-medium truncate max-w-[120px]"
                                title={allItemNames.slice(1).join(", ")}
                              >
                                +{remainingItemsCount} more
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex flex-col gap-0.5">
                        <span
                          className="font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md text-xs border border-blue-100 max-w-[190px] truncate block"
                          title={sellerDisplay}
                        >
                          {sellerDisplay}
                        </span>
                        <span className="text-[10px] text-gray-400 font-medium">
                          {totalItemsCount} item{totalItemsCount !== 1 ? "s" : ""}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      {(() => {
                        const { dateStr, timeStr } = formatOrderDateParts(
                          order.orderDate || order.createdAt || ""
                        );
                        return (
                          <div className="flex flex-col items-center justify-center space-y-0.5">
                            <span className="font-medium text-gray-900 text-xs">
                              {dateStr}
                            </span>
                            {timeStr && (
                              <span className="text-[11px] text-gray-500 font-mono">
                                {timeStr}
                              </span>
                            )}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      {(() => {
                        const fin = getOrderFinancialSummary(order);
                        if (fin.isFullyRefunded) {
                          return (
                            <div
                              className="flex flex-col items-center justify-center gap-0.5"
                              title={`Fully Refunded: Original ₹${fin.grossTotal.toFixed(2)} - Refund ₹${fin.refundAmount.toFixed(2)} = Net Final ₹0.00`}
                            >
                              <span className="font-extrabold text-purple-700 text-sm">
                                ₹0.00
                              </span>
                              <span className="line-through text-gray-400 text-[11px] font-mono">
                                ₹{fin.grossTotal.toFixed(2)}
                              </span>
                              <span className="text-[10px] font-semibold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200">
                                -₹{fin.refundAmount.toFixed(2)} Full Refund
                              </span>
                            </div>
                          );
                        }

                        if (fin.isPartiallyRefunded) {
                          return (
                            <div
                              className="flex flex-col items-center justify-center gap-0.5"
                              title={`Partially Refunded: Original ₹${fin.grossTotal.toFixed(2)} - Refund ₹${fin.refundAmount.toFixed(2)} = Net Final ₹${fin.netFinalAmount.toFixed(2)}`}
                            >
                              <span className="font-extrabold text-gray-900 text-sm">
                                ₹{fin.netFinalAmount.toFixed(2)}
                              </span>
                              <span className="line-through text-gray-400 text-[11px] font-mono">
                                ₹{fin.grossTotal.toFixed(2)}
                              </span>
                              <span className="text-[10px] font-semibold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                                -₹{fin.refundAmount.toFixed(2)} Refunded
                              </span>
                            </div>
                          );
                        }

                        return (
                          <div className="flex flex-col items-center justify-center">
                            <span className="font-bold text-gray-900 text-sm">
                              ₹{fin.grossTotal.toFixed(2)}
                            </span>
                          </div>
                        );
                      })()}
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      {(() => {
                        const fullyRefunded = isOrderFullyRefunded(order);
                        const partiallyRefunded = isOrderPartiallyRefunded(order);
                        const adminPayStatus = (order.adminPaymentStatus || "").toLowerCase();
                        const isRefundPending = adminPayStatus === "refund_pending";
                        const isRefundPendingSeller = adminPayStatus === "refund_pending_seller";
                        const refundAmt = order.refundDetails?.amount || order.grandTotal || order.totalPrice || 0;
                        const isManual = order.refundDetails?.method === "MANUAL";

                        if (fullyRefunded) {
                          return (
                            <div className="flex flex-col items-center gap-1">
                              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800 border border-purple-200 shadow-2xs">
                                <span>↩</span> Refunded
                              </span>
                              <span className="text-[11px] font-semibold text-purple-700">
                                ₹{Number(refundAmt).toFixed(2)} · {isManual ? "NEFT" : "Online"}
                              </span>
                            </div>
                          );
                        }

                        if (isRefundPending || isRefundPendingSeller) {
                          return (
                            <div className="flex flex-col items-center gap-1">
                              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300 shadow-2xs">
                                <span>⏳</span> {isRefundPendingSeller ? "Awaiting Seller" : "Refund Pending"}
                              </span>
                              <span className="text-[11px] font-semibold text-amber-700">
                                ₹{Number(refundAmt).toFixed(2)}
                              </span>
                            </div>
                          );
                        }

                        const effectiveStatus =
                          partiallyRefunded &&
                          (order.status === "Canceled" ||
                            order.status?.toLowerCase() === "cancelled")
                            ? "Partially Fulfilled"
                            : order.status;

                        return (
                          <div className="flex flex-col items-center gap-0.5">
                            <span
                              className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                                effectiveStatus === "Pending"
                                  ? "bg-yellow-100 text-yellow-700"
                                  : effectiveStatus === "Confirmed" ||
                                    effectiveStatus === "Processing"
                                  ? "bg-blue-100 text-blue-700"
                                  : effectiveStatus === "Shipped"
                                  ? "bg-purple-100 text-purple-700"
                                  : effectiveStatus === "Picked Up"
                                  ? "bg-indigo-100 text-indigo-700"
                                  : effectiveStatus === "Delivered"
                                  ? "bg-green-100 text-green-700"
                                  : effectiveStatus === "Partially Delivered"
                                  ? "bg-teal-100 text-teal-700"
                                  : effectiveStatus === "Partially Fulfilled"
                                  ? "bg-amber-100 text-amber-700 border border-amber-300"
                                  : effectiveStatus === "Return Requested"
                                  ? "bg-orange-100 text-orange-700"
                                  : "bg-red-100 text-red-700"
                              }`}
                            >
                              {effectiveStatus}
                            </span>
                            {partiallyRefunded && (
                              <span className="text-[10px] font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                                ↩ Partially Refunded
                              </span>
                            )}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <TrackingStatus
                        status={order.status}
                        awbNumber={
                          order.manualShippingDetails?.awbNumber ||
                          order.awbNumber
                        }
                        onTrack={() => setTrackingOrder(order)}
                      />
                    </td>

                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <div className="flex flex-col items-center justify-center space-y-1">
                        {["hdfc", "online", "online payment", "juspay"].includes(
                          (order.paymentMethod || "").toLowerCase()
                        ) ? (
                          <span className="font-semibold text-blue-600 text-xs">
                            Online Payment
                          </span>
                        ) : (
                          <span className="font-semibold text-gray-800 text-xs">
                            Cash on Delivery
                          </span>
                        )}

                        <div className="flex items-center gap-1">
                          {order.transactionId ? (
                            <>
                              <span
                                className="text-xs font-mono bg-gray-100 text-gray-800 px-2 py-0.5 rounded border border-gray-200"
                                title={`Transaction ID: ${order.transactionId}`}
                              >
                                ID: {order.transactionId}
                              </span>
                              <div className="relative">
                                <button
                                  onClick={() => {
                                    navigator.clipboard.writeText(
                                      order.transactionId!
                                    );
                                    setCopiedOrderId(order._id);
                                    setTimeout(
                                      () => setCopiedOrderId(null),
                                      2000
                                    );
                                  }}
                                  className="text-blue-600 hover:text-blue-800 transition"
                                  aria-label="Copy Transaction ID"
                                >
                                  <Copy
                                    className="w-3.5 h-3.5"
                                    strokeWidth={2}
                                  />
                                </button>
                                <AnimatePresence>
                                  {copiedOrderId === order._id && (
                                    <motion.div
                                      key="tooltip"
                                      initial={{ opacity: 0, y: -8 }}
                                      animate={{ opacity: 1, y: 0 }}
                                      exit={{ opacity: 0, y: -8 }}
                                      transition={{ duration: 0.3 }}
                                      className="absolute -top-6 left-1/2 -translate-x-1/2 bg-black text-white text-[10px] px-2 py-1 rounded shadow z-10 whitespace-nowrap"
                                    >
                                      Copied!
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </div>
                            </>
                          ) : (
                            <span className="text-xs font-mono bg-gray-50 text-gray-400 px-2 py-0.5 rounded border border-dashed border-gray-200">
                              ID:{" "}
                              {[
                                "hdfc",
                                "online",
                                "online payment",
                                "juspay",
                              ].includes((order.paymentMethod || "").toLowerCase())
                                ? (order.adminPaymentStatus || "").toLowerCase() ===
                                  "failed"
                                  ? "Failed"
                                  : "Pending"
                                : "N/A"}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      {renderPaymentStatusBadge(order)}
                    </td>

                    <td className="py-3.5 px-4">
                      {(() => {
                        const partiallyRefunded = isOrderPartiallyRefunded(order);
                        const isFullyCanceled =
                          (order.status === "Canceled" ||
                            order.status?.toLowerCase() === "cancelled") &&
                          !partiallyRefunded;
                        const effectiveStatus =
                          partiallyRefunded &&
                          (order.status === "Canceled" ||
                            order.status?.toLowerCase() === "cancelled")
                            ? "Partially Fulfilled"
                            : order.status;

                        return (
                          <div className="flex items-center justify-center gap-1.5 whitespace-nowrap">
                            {effectiveStatus !== "Delivered" && !isFullyCanceled && (
                              <>
                                {effectiveStatus === "Pending" && (
                                  <button
                                    className="bg-blue-500 hover:bg-blue-600 text-white text-xs px-2.5 py-1 rounded-md font-medium shadow-xs"
                                    onClick={() =>
                                      updateOrderStatus(order._id, order.status)
                                    }
                                  >
                                    Processing
                                  </button>
                                )}
                                {(effectiveStatus === "Processing" ||
                                  effectiveStatus === "Confirmed") && (
                                  <button
                                    className="bg-purple-500 hover:bg-purple-600 text-white text-xs px-2.5 py-1 rounded-md font-medium shadow-xs"
                                    onClick={() => setShippingOrder(order)}
                                  >
                                    Ship Order
                                  </button>
                                )}
                                {(effectiveStatus === "Shipped" ||
                                  effectiveStatus === "Picked Up" ||
                                  effectiveStatus === "Partially Fulfilled") && (
                                  <>
                                    <button
                                      className="bg-green-500 hover:bg-green-600 text-white text-xs px-2.5 py-1 rounded-md font-medium shadow-xs"
                                      onClick={() =>
                                        updateOrderStatus(order._id, order.status)
                                      }
                                    >
                                      Delivered
                                    </button>
                                    <button
                                      className="bg-orange-500 hover:bg-orange-600 text-white text-xs px-2.5 py-1 rounded-md font-medium shadow-xs"
                                      title="Reship or change courier"
                                      onClick={() => setShippingOrder(order)}
                                    >
                                      🔄 Reship
                                    </button>
                                  </>
                                )}
                              </>
                            )}

                            {/* Direct A4 Shipping Label Button */}
                            <button
                              className="bg-amber-600 hover:bg-amber-700 text-white text-xs px-2.5 py-1 rounded-md font-medium disabled:opacity-50 flex items-center gap-1 shadow-xs transition"
                              disabled={downloadingLabelId === (order.id || order._id)}
                              onClick={() => downloadPlatformLabel(order.id || order._id)}
                              title="Download A4 Shipping Label (Default Admin Origin)"
                            >
                              🏷️ {downloadingLabelId === (order.id || order._id) ? "..." : "Label"}
                            </button>

                            {/* Direct Tax Invoice Button */}
                            {!isFullyCanceled && (
                              <button
                                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs px-2.5 py-1 rounded-md font-medium disabled:opacity-50 flex items-center gap-1 shadow-xs transition"
                                disabled={downloadingInvoiceId === (order.id || order._id)}
                                onClick={() => downloadInvoice(order.id || order._id)}
                                title="Download Tax Invoice PDF"
                              >
                                🧾 {downloadingInvoiceId === (order.id || order._id) ? "..." : "Tax Invoice"}
                              </button>
                            )}

                            {/* View Button */}
                            <button
                              className="bg-gray-700 hover:bg-gray-800 text-white text-xs px-2.5 py-1 rounded-md font-medium shadow-xs transition"
                              onClick={() => router.push(`orders/${order._id}`)}
                              title="View Order Details"
                            >
                              View
                            </button>

                            {/* Refund Button */}
                            <button
                              className={`text-xs px-2.5 py-1 rounded-md font-medium shadow-xs transition flex items-center gap-1 ${
                                isOrderFullyRefunded(order)
                                  ? "bg-purple-100 text-purple-700 border border-purple-300 hover:bg-purple-200"
                                  : isOrderPartiallyRefunded(order)
                                  ? "bg-amber-600 hover:bg-amber-700 text-white"
                                  : "bg-rose-600 hover:bg-rose-700 text-white"
                              }`}
                              onClick={() => setRefundOrder(order)}
                              title={
                                isOrderFullyRefunded(order)
                                  ? "View / Update NEFT Refund in DB"
                                  : isOrderPartiallyRefunded(order)
                                  ? "Refund Remaining Active Items via NEFT"
                                  : "Record NEFT Refund in DB"
                              }
                            >
                              💸 {isOrderFullyRefunded(order) ? "Refunded" : isOrderPartiallyRefunded(order) ? "Partial Refund" : "Refund"}
                            </button>

                            {/* Actions Dropdown for more options */}
                            <div className="relative inline-block text-left action-dropdown-container">
                              <button
                                className="text-xs bg-white border border-gray-300 text-gray-700 px-2 py-1 rounded-md hover:bg-gray-50 font-medium flex items-center gap-1 shadow-xs transition"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const orderKey = order.id || order._id;
                                  setActiveActionDropdown(
                                    activeActionDropdown === orderKey ? null : orderKey
                                  );
                                }}
                              >
                                <span>More</span>
                                <span className="text-[10px]">▾</span>
                              </button>

                              {activeActionDropdown === (order.id || order._id) && (
                                <div
                                  className="origin-top-right absolute right-0 mt-1 w-52 rounded-md shadow-xl bg-white ring-1 ring-black/10 z-50 divide-y divide-gray-100 py-1 text-left"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <div className="py-1">
                                    <button
                                      className="w-full text-left px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                                      onClick={() => {
                                        setActiveActionDropdown(null);
                                        router.push(`orders/${order._id}`);
                                      }}
                                    >
                                      🔍 View Details
                                    </button>
                                    <button
                                      className="w-full text-left px-3 py-1.5 text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2 font-medium"
                                      onClick={() => {
                                        setActiveActionDropdown(null);
                                        setRefundOrder(order);
                                      }}
                                    >
                                      💸 {isOrderFullyRefunded(order) ? "Update NEFT Refund" : isOrderPartiallyRefunded(order) ? "Refund Remaining Items" : "Process NEFT Refund"}
                                    </button>
                                    {effectiveStatus !== "Delivered" && !isFullyCanceled && (
                                      <button
                                        className="w-full text-left px-3 py-1.5 text-xs text-indigo-700 hover:bg-indigo-50 flex items-center gap-2 font-medium"
                                        onClick={() => {
                                          setActiveActionDropdown(null);
                                          setShippingOrder(order);
                                        }}
                                      >
                                        🔄 {effectiveStatus === "Shipped" || effectiveStatus === "Picked Up" ? "Re-Ship / Change Courier" : "Ship Order"}
                                      </button>
                                    )}
                                    {!isFullyCanceled && (
                                      <button
                                        className="w-full text-left px-3 py-1.5 text-xs text-blue-700 hover:bg-blue-50 flex items-center gap-2 font-medium"
                                        onClick={() => {
                                          setActiveActionDropdown(null);
                                          setDispatchOrder(order);
                                        }}
                                      >
                                        📦 Partial Dispatch
                                      </button>
                                    )}
                                  </div>

                                  <div className="py-1">
                                    <button
                                      className="w-full text-left px-3 py-1.5 text-xs text-amber-700 hover:bg-amber-50 flex items-center gap-2 font-medium disabled:opacity-50"
                                      disabled={downloadingLabelId === (order.id || order._id)}
                                      onClick={() => {
                                        setActiveActionDropdown(null);
                                        downloadPlatformLabel(order.id || order._id);
                                      }}
                                    >
                                      🏷️ {downloadingLabelId === (order.id || order._id) ? "Generating A4 Label..." : "Download Label (A4 Size)"}
                                    </button>
                                    {Boolean(order.shiprocketOrderId || (order as any).fulfillmentId || (order as any).shipmentId) && (
                                      <button
                                        className="w-full text-left px-3 py-1.5 text-xs text-blue-700 hover:bg-blue-50 flex items-center gap-2 font-medium disabled:opacity-50"
                                        disabled={downloadingLabelId === (order.id || order._id)}
                                        onClick={() => {
                                          setActiveActionDropdown(null);
                                          downloadShiprocketLabel(order.id || order._id);
                                        }}
                                      >
                                        🚚 Shiprocket Slip (4x6)
                                      </button>
                                    )}
                                    {!isFullyCanceled && (
                                      <button
                                        className="w-full text-left px-3 py-1.5 text-xs text-purple-700 hover:bg-purple-50 flex items-center gap-2 font-medium disabled:opacity-50"
                                        disabled={downloadingInvoiceId === (order.id || order._id)}
                                        onClick={() => {
                                          setActiveActionDropdown(null);
                                          downloadInvoice(order.id || order._id);
                                        }}
                                      >
                                        🧾 {downloadingInvoiceId === (order.id || order._id) ? "Generating..." : "Tax Invoice"}
                                      </button>
                                    )}
                                  </div>

                                  <div className="py-1">
                                    {effectiveStatus !== "Delivered" && !isFullyCanceled && (
                                      <button
                                        className="w-full text-left px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 flex items-center gap-2"
                                        onClick={() => {
                                          setActiveActionDropdown(null);
                                          cancelOrder(order._id);
                                        }}
                                      >
                                        ❌ Cancel Order
                                      </button>
                                    )}
                                  </div>

                                  {((order.adminPaymentStatus || "").toLowerCase() === "refunded" ||
                                    (order.adminPaymentStatus || "").toLowerCase() === "refund_pending" ||
                                    (order.adminPaymentStatus || "").toLowerCase() === "refund_pending_seller") && (
                                    <div className="py-1">
                                      <button
                                        className="w-full text-left px-3 py-1.5 text-xs text-purple-700 hover:bg-purple-50 flex items-center gap-2 font-medium"
                                        onClick={() => {
                                          setActiveActionDropdown(null);
                                          router.push(`/dashboard/admin/return?search=${order.id || order._id}`);
                                        }}
                                      >
                                        ↩ View in Returns & Refunds
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })()}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={12} className="py-12 text-center text-gray-500">
                  <div className="max-w-xs mx-auto space-y-2">
                    <p className="text-sm font-semibold text-gray-700">
                      No orders found matching your filters.
                    </p>
                    <p className="text-xs text-gray-400">
                      Try clearing some filters or changing your search terms.
                    </p>
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-md text-xs font-semibold hover:bg-blue-100"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset All Filters</span>
                    </button>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-2 text-xs sm:text-sm text-gray-600">
          <div>
            Showing{" "}
            <span className="font-semibold text-gray-900">
              {(currentPage - 1) * pageSize + 1}
            </span>{" "}
            to{" "}
            <span className="font-semibold text-gray-900">
              {Math.min(currentPage * pageSize, sortedOrders.length)}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-gray-900">
              {sortedOrders.length}
            </span>{" "}
            filtered orders
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <span className="px-3 py-1.5 text-xs font-semibold text-gray-800">
              Page {currentPage} of {totalPages}
            </span>

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      <OrderTrackingModal
        isOpen={!!trackingOrder}
        onClose={() => setTrackingOrder(null)}
        orderId={trackingOrder?._id || ""}
        awbNumber={
          trackingOrder?.manualShippingDetails?.awbNumber ||
          trackingOrder?.awbNumber
        }
        courierName={
          trackingOrder?.manualShippingDetails?.courierName ||
          trackingOrder?.courierName
        }
        trackingLink={
          trackingOrder?.manualShippingDetails?.trackingLink ||
          (trackingOrder as any)?.trackingUrl
        }
      />

      <ShipOrderModal
        isOpen={!!shippingOrder}
        onClose={() => setShippingOrder(null)}
        order={shippingOrder}
        onShipSuccess={fetchOrders}
        initialDeliveryMode="self"
      />

      <ManualRefundModal
        isOpen={!!refundOrder}
        onClose={() => setRefundOrder(null)}
        order={refundOrder}
        onSuccess={fetchOrders}
      />

      <PartialDispatchModal
        isOpen={!!dispatchOrder}
        onClose={() => setDispatchOrder(null)}
        order={dispatchOrder}
        onSuccess={fetchOrders}
      />
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <AdminOrders />
    </WithAuth>
  );
}
