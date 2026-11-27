"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getUrlParam, updateUrlParams } from "@/lib/utils/urlParams";
import Axios from "axios";
import toast from "@/app/lib/toast";
import WithAuth from "@/lib/utils/withAuth";
import { useAppSelector } from "@/app/lib/redux/hook";
import { Copy, Package } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import SellerOrderSkeleton from "../components/skeletons/SellerOrderSkeleton";
import ShipOrderModal from "../components/ShipOrderModal";
import OrderTrackingModal from "../components/OrderTrackingModal";
import TrackingStatus from "../components/TrackingStatus";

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
  address?: string;
  city?: string;
  postalCode?: string;
  country?: string;
  phone?: string;
  email?: string;
  district?: string;
  deliveryNote?: string;
  state?: string;
  pincode?: string;
  companyName?: string;
  gstin?: string;
  pan?: string;
}

interface OrderItem {
  productId: string;
  sellerEmail: string;
  sellerName?: string;
  quantity: number;
  price: number;
  color?: string;
  size?: string;
  name?: string;
  productImage?: string | string[];
}

interface Order {
  id: string;
  _id?: string;
  userId?: string;
  userEmail?: string;
  userName?: string;
  userPhone?: string;
  userGstin?: string;
  gstin?: string;
  shippingDetails: ShippingDetails;
  orderDate: string;
  totalPrice: number;
  grandTotal?: number;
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
  adminPaymentStatus?: string;
  paymentFailureReason?: string;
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
  };
  awbNumber?: string;
  courierName?: string;
  shiprocketOrderId?: string | number;
  shiprocketShipmentId?: string | number;
  manualShippingDetails?: {
    awbNumber?: string;
    courierName?: string;
    trackingLink?: string;
  };
  items: OrderItem[];
}

const extractPincodeFromAddress = (address?: string): string | null => {
  if (!address) return null;
  const pincodeMatch = address.match(/\b\d{6}\b/);
  return pincodeMatch ? pincodeMatch[0] : null;
};

const SellerOrders: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>(() => getUrlParam("search", ""));
  const [userEmailFilter, setUserEmailFilter] = useState<string>(() => getUrlParam("userEmail", ""));
  const [statusFilter, setStatusFilter] = useState<string>(() => getUrlParam("status", ""));
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<string>(() => getUrlParam("paymentStatus", ""));
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);
  const [shippingOrder, setShippingOrder] = useState<Order | null>(null);
  const [deliveryModes, setDeliveryModes] = useState<Record<string, "shiprocket" | "self">>({});
  const [trackingOrder, setTrackingOrder] = useState<Order | null>(null);
  const [downloadingLabelId, setDownloadingLabelId] = useState<string | null>(null);
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState<string | null>(null);
  const [activeActionDropdown, setActiveActionDropdown] = useState<string | null>(null);

  // Sync state changes with URL query parameters so refresh keeps all filters
  useEffect(() => {
    updateUrlParams(
      {
        search: searchQuery,
        userEmail: userEmailFilter,
        status: statusFilter,
        paymentStatus: paymentStatusFilter,
      },
      {
        search: "",
        userEmail: "",
        status: "",
        paymentStatus: "",
      }
    );
  }, [searchQuery, userEmailFilter, statusFilter, paymentStatusFilter]);

  const router = useRouter();
  const auth = useAppSelector((state) => state.auth);

  useEffect(() => {
    if (!auth?.isInitialized) return;
    if (auth?.user?.role !== "seller" && auth?.user?.role !== "admin") {
      setError("Access denied. Sellers only.");
      setLoading(false);
      return;
    }

    fetchOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth?.isInitialized, auth?.user?.email]);

  const fetchOrders = async () => {
    try {
      const response = await Axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout`,
        {
          withCredentials: true,
        }
      );

      const allOrders = response.data.data;
      const userEmail = auth?.user?.email;

      const sellerOrders = allOrders.filter((order: any) =>
        order.items?.some((item: any) => item.sellerEmail === userEmail)
      );

      setOrders(sellerOrders);
      setLoading(false);
    } catch (err) {
      setError("Failed to fetch orders. Please try again.");
      setLoading(false);
    }
  };

  const respondToRefund = async (orderId: string, decision: "APPROVED" | "REJECTED") => {
    if (decision === "REJECTED") {
      const reason = window.prompt("Why are you rejecting this refund? (sent to admin for review)");
      if (reason === null) return;
      await submitRefundResponse(orderId, decision, reason || undefined);
      return;
    }
    if (!window.confirm("Approve this refund? It will be forwarded to admin to process.")) return;
    await submitRefundResponse(orderId, decision);
  };

  const submitRefundResponse = async (orderId: string, decision: "APPROVED" | "REJECTED", message?: string) => {
    try {
      await Axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout/seller-refund-response/${orderId}`,
        { decision, message },
        { withCredentials: true }
      );
      toast.success(decision === "APPROVED" ? "Refund approved and sent to admin" : "Refund rejected");
      fetchOrders();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to submit refund response. Please try again.");
    }
  };

  const updateOrderStatus = async (
    orderId: string,
    currentStatus: string,
    explicitStatus?: string
  ) => {
    try {
      let newStatus = explicitStatus || "";
      if (!newStatus) {
        if (currentStatus === "Pending") newStatus = "Processing";
        else if (currentStatus === "Processing" || currentStatus === "Confirmed") newStatus = "Shipped";
        else if (currentStatus === "Shipped" || currentStatus === "Picked Up" || currentStatus === "Partially Fulfilled") newStatus = "Delivered";
        else if (currentStatus === "Canceled") newStatus = "Delivered";
      }

      await Axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout/update-status/${orderId}`,
        { status: newStatus },
        {
          withCredentials: true,
        }
      );
      toast.success(`Order status updated to ${newStatus}`);
      fetchOrders();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to update order status. Please try again.");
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
        {
          withCredentials: true,
        }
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
          {
            withCredentials: true,
          }
        );

        const fulfillmentId = fulfillmentRes?.data?.fulfillmentId;
        if (fulfillmentId) {
          const { data: documentsRes } = await Axios.post(
            `${process.env.NEXT_PUBLIC_API_URL}/courier/fulfillment/${fulfillmentId}/documents`,
            {},
            {
              withCredentials: true,
            }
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

        if (htmlRes.data && typeof htmlRes.data === "string" && (htmlRes.data.includes("Parcel") || htmlRes.data.includes("Shipping") || htmlRes.data.includes("<!DOCTYPE html>"))) {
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
        // Fallback failed as well, report error below
      }

      if (loadingToastId) {
        toast.update(loadingToastId, {
          render: err?.message || "❌ Failed to download shipping label PDF.",
          type: "error",
          isLoading: false,
          autoClose: 4000,
        });
      } else {
        toast.error(err?.message || "❌ Failed to download shipping label PDF.");
      }
    } finally {
      setDownloadingLabelId(null);
    }
  };

  const downloadInvoice = async (orderId: string) => {
    if (!orderId) return;

    const targetOrder = orders.find(o => (o.id || (o as any)._id) === orderId);
    if (targetOrder?.status?.toLowerCase() === 'canceled' || targetOrder?.status?.toLowerCase() === 'cancelled') {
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

        if (htmlRes.data && typeof htmlRes.data === "string" && (htmlRes.data.includes("Tax Invoice") || htmlRes.data.includes("TAX INVOICE") || htmlRes.data.includes("invoice-content") || htmlRes.data.includes("Optima Connect"))) {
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
        toast.error(err?.message || "❌ Failed to download tax invoice PDF.");
      }
    } finally {
      setDownloadingInvoiceId(null);
    }
  };

  const filteredOrders = orders.filter((order) => {
    const rawId = (order.id || order._id || "").toString().toLowerCase();
    const matchesQuery = searchQuery === "" || rawId.includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "" || order.status === statusFilter;

    const pm = (order.paymentMethod || "").toLowerCase();
    const adminPayStatus = (order.adminPaymentStatus || "").toLowerCase();

    const matchesPaymentStatus =
      paymentStatusFilter === "" ||
      (paymentStatusFilter === "pending" && adminPayStatus === "pending") ||
      (paymentStatusFilter === "failed" && adminPayStatus === "failed") ||
      (paymentStatusFilter === "paid" && (adminPayStatus === "received" || !!order.transactionId)) ||
      (paymentStatusFilter === "cod" && pm === "cod") ||
      (paymentStatusFilter === "refunded" && adminPayStatus === "refunded");

    const customerEmail = (order.shippingDetails?.email || order.userEmail || "").toLowerCase();
    const customerName = (order.shippingDetails?.fullName || order.userName || "").toLowerCase();
    const matchesUserEmail =
      userEmailFilter === "" ||
      customerEmail.includes(userEmailFilter.toLowerCase()) ||
      customerName.includes(userEmailFilter.toLowerCase());

    return matchesQuery && matchesStatus && matchesPaymentStatus && matchesUserEmail;
  });

  const renderPaymentStatusBadge = (order: Order) => {
    const status = (order.adminPaymentStatus || "").toLowerCase();
    const pm = (order.paymentMethod || "").toLowerCase();

    if (status === "failed" || status === "payment_failed") {
      return (
        <span
          className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700"
          title={order.paymentFailureReason || undefined}
        >
          Failed
        </span>
      );
    }
    if (status === "refunded") {
      return (
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
          Refunded
        </span>
      );
    }
    if (status === "refund_pending" || status === "refund_pending_seller") {
      return (
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-800">
          Refund Pending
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

  if (loading) return <SellerOrderSkeleton />;
  if (error)
    return (
      <div className="text-center text-red-500 my-10">
        {error} <br />
        <button
          onClick={() => router.push("/")}
          className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition"
        >
          Go Back
        </button>
      </div>
    );

  return (
    <div className="w-full my-8 px-4">
      <h1 className="text-3xl font-semibold text-center mb-6 text-gray-900">
        Seller Order Management
      </h1>

      <div className="mb-6 flex flex-wrap gap-4 justify-center">
        <input
          type="text"
          placeholder="Search by Order ID"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <input
          type="text"
          placeholder="Filter by Customer / Email"
          value={userEmailFilter}
          onChange={(e) => setUserEmailFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Status</option>
          <option value="Pending">Pending</option>
          <option value="Confirmed">Confirmed</option>
          <option value="Processing">Processing</option>
          <option value="Shipped">Shipped</option>
          <option value="Picked Up">Picked Up</option>
          <option value="Partially Delivered">Partially Delivered</option>
          <option value="Delivered">Delivered</option>
          <option value="Partially Fulfilled">Partially Fulfilled</option>
          <option value="Return Requested">Return Requested</option>
          <option value="Canceled">Canceled</option>
        </select>
        <select
          value={paymentStatusFilter}
          onChange={(e) => setPaymentStatusFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Payment Status</option>
          <option value="pending">Pending (Unpaid)</option>
          <option value="failed">Failed</option>
          <option value="paid">Done / Paid</option>
          <option value="cod">Cash on Delivery</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      <div className="w-full overflow-x-auto rounded-lg shadow border border-gray-200 bg-white">
        <table className="min-w-full bg-white text-sm text-left">
          <thead className="bg-gray-50 text-gray-600 uppercase text-xs font-semibold border-b border-gray-200">
            <tr>
              <th className="py-3 px-4">Order ID</th>
              <th className="py-3 px-4 w-[280px] min-w-[280px] max-w-[280px]">Customer</th>
              <th className="py-3 px-4 w-[280px] min-w-[280px] max-w-[280px]">Email</th>
              <th className="py-3 px-4">Items</th>
              <th className="py-3 px-4 text-center">Date & Time</th>
              <th className="py-3 px-4 text-center">Total</th>
              <th className="py-3 px-4 text-center">Status</th>
              <th className="py-3 px-4 text-center">Tracking</th>
              <th className="py-3 px-4 text-center">Payment Method</th>
              <th className="py-3 px-4 text-center">Payment Status</th>
              <th className="py-3 px-4 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="text-gray-700 divide-y divide-gray-100">
            {filteredOrders.length > 0 ? (
              filteredOrders.map((order) => {
                const orderKey = order._id || order.id || "";
                const sellerItems = (order.items || []).filter(
                  (it: any) =>
                    !auth?.user?.email ||
                    it.sellerEmail?.toLowerCase() === auth?.user?.email?.toLowerCase()
                );
                const displayItems =
                  sellerItems.length > 0 ? sellerItems : order.items || [];
                const totalItemsCount = displayItems.reduce(
                  (sum: number, it: any) => sum + (it.quantity || 1),
                  0
                );
                const allItemNames = displayItems
                  .map((it: any) => it.productName || it.name || "Item")
                  .filter(Boolean);
                const firstItem = displayItems[0];
                const firstItemName = allItemNames[0] || "Item";
                const firstItemQty = displayItems[0]?.quantity || 1;
                const firstItemImage = getOrderItemImage(firstItem);
                const remainingCount = displayItems.length - 1;

                return (
                  <tr
                    key={orderKey}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-gray-800 font-medium whitespace-nowrap">
                      #{orderKey.slice(-6) || "N/A"}
                    </td>

                    <td className="py-3 px-4 w-[280px] min-w-[280px] max-w-[280px] font-medium text-gray-900">
                      <div className="truncate max-w-[280px]" title={order.shippingDetails?.fullName || order.userName || "N/A"}>
                        {order.shippingDetails?.fullName || order.userName || "N/A"}
                      </div>
                      {order.shippingDetails?.companyName && (
                        <div className="text-[11px] text-gray-500 font-normal truncate max-w-[280px]" title={order.shippingDetails.companyName}>
                          🏢 {order.shippingDetails.companyName}
                        </div>
                      )}
                      {(order.shippingDetails?.gstin || (order as any).gstin || (order as any).userGstin) && (
                        <div className="text-[11px] text-blue-700 font-mono font-medium truncate max-w-[280px]" title={order.shippingDetails?.gstin || (order as any).gstin || (order as any).userGstin}>
                          GST: {order.shippingDetails?.gstin || (order as any).gstin || (order as any).userGstin}
                        </div>
                      )}
                      {order.shippingDetails?.phone && (
                        <div className="text-xs text-gray-500 font-normal truncate max-w-[280px]" title={order.shippingDetails.phone}>
                          📞 {order.shippingDetails.phone}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 w-[280px] min-w-[280px] max-w-[280px] text-gray-600 text-xs">
                      <div className="truncate max-w-[280px]" title={order.shippingDetails?.email || order.userEmail || "N/A"}>
                        {order.shippingDetails?.email || order.userEmail || "N/A"}
                      </div>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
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
                            {remainingCount > 0 && (
                              <span
                                className="text-[10px] text-gray-500 font-medium truncate max-w-[120px]"
                                title={allItemNames.slice(1).join(", ")}
                              >
                                +{remainingCount} more
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      {(() => {
                        const { dateStr, timeStr } = formatOrderDateParts(order.orderDate);
                        return (
                          <div className="flex flex-col items-center justify-center space-y-0.5">
                            <span className="font-medium text-gray-900 text-xs">{dateStr}</span>
                            {timeStr && (
                              <span className="text-[11px] text-gray-500 font-mono">
                                {timeStr}
                              </span>
                            )}
                          </div>
                        );
                      })()}
                    </td>

                    <td className="py-3 px-4 text-center font-semibold text-gray-900 whitespace-nowrap">
                      ₹{(order.grandTotal || order.totalPrice || 0).toFixed(2)}
                    </td>

                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                          order.status === "Pending"
                            ? "bg-yellow-100 text-yellow-700"
                            : order.status === "Confirmed" || order.status === "Processing"
                            ? "bg-blue-100 text-blue-700"
                            : order.status === "Shipped"
                            ? "bg-purple-100 text-purple-700"
                            : order.status === "Picked Up"
                            ? "bg-indigo-100 text-indigo-700"
                            : order.status === "Delivered"
                            ? "bg-green-100 text-green-700"
                            : order.status === "Partially Delivered"
                            ? "bg-teal-100 text-teal-700"
                            : order.status === "Partially Fulfilled"
                            ? "bg-amber-100 text-amber-700"
                            : order.status === "Return Requested"
                            ? "bg-orange-100 text-orange-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {order.status}
                      </span>
                      {order.status === "Canceled" && order.adminPaymentStatus === "refund_pending_seller" && (
                        <span className="block mt-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-yellow-100 text-yellow-700">
                          Awaiting Seller
                        </span>
                      )}
                      {order.status === "Canceled" && order.adminPaymentStatus === "refund_pending" && (
                        <span className="block mt-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-yellow-100 text-yellow-700">
                          Refund Pending
                        </span>
                      )}
                      {order.status === "Canceled" && order.adminPaymentStatus === "refund_rejected_by_seller" && (
                        <span
                          className="block mt-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-100 text-red-700"
                          title={order.sellerRefundApproval?.message || undefined}
                        >
                          Seller Rejected
                        </span>
                      )}
                      {order.status === "Canceled" && order.adminPaymentStatus === "refunded" && (
                        <span className="block mt-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-green-100 text-green-700">
                          Refunded ₹{order.refundDetails?.amount}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <TrackingStatus
                        status={order.status}
                        awbNumber={order.manualShippingDetails?.awbNumber || order.awbNumber}
                        onTrack={() => setTrackingOrder(order)}
                      />
                    </td>

                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <div className="flex flex-col items-center justify-center space-y-1">
                        {["hdfc", "online", "online payment", "juspay"].includes(
                          (order.paymentMethod || "").toLowerCase()
                        ) ? (
                          <span className="font-semibold text-blue-600 text-xs">Online Payment</span>
                        ) : (
                          <span className="font-semibold text-gray-800 text-xs">Cash on Delivery</span>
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
                                    navigator.clipboard.writeText(order.transactionId!);
                                    setCopiedOrderId(orderKey);
                                    setTimeout(() => setCopiedOrderId(null), 2000);
                                  }}
                                  className="text-blue-600 hover:text-blue-800 transition"
                                  aria-label="Copy Transaction ID"
                                >
                                  <Copy className="w-3.5 h-3.5" strokeWidth={2} />
                                </button>
                                <AnimatePresence>
                                  {copiedOrderId === orderKey && (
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
                              {["hdfc", "online", "online payment", "juspay"].includes(
                                (order.paymentMethod || "").toLowerCase()
                              )
                                ? (order.adminPaymentStatus || "").toLowerCase() === "failed"
                                  ? "Failed"
                                  : "Pending"
                                : "N/A"}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      {renderPaymentStatusBadge(order)}
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center justify-center gap-1.5 whitespace-nowrap">
                        {order.adminPaymentStatus === "refund_pending_seller" && (
                          <div className="flex gap-1">
                            <button
                              className="text-xs bg-emerald-600 text-white px-2 py-1 rounded hover:bg-emerald-700 font-medium"
                              onClick={() => respondToRefund(orderKey, "APPROVED")}
                            >
                              Approve Refund
                            </button>
                            <button
                              className="text-xs bg-red-500 text-white px-2 py-1 rounded hover:bg-red-600 font-medium"
                              onClick={() => respondToRefund(orderKey, "REJECTED")}
                            >
                              Reject
                            </button>
                          </div>
                        )}

                        {order.status !== "Delivered" && order.status !== "Canceled" && (
                          <>
                            {order.status === "Pending" && (
                              <button
                                className="bg-blue-500 hover:bg-blue-600 text-white text-xs px-2.5 py-1 rounded-md font-medium"
                                onClick={() => updateOrderStatus(orderKey, order.status)}
                              >
                                Processing
                              </button>
                            )}
                            {(order.status === "Processing" || order.status === "Confirmed") && (
                              <button
                                className="bg-purple-600 hover:bg-purple-700 text-white text-xs px-2.5 py-1 rounded-md font-medium shadow-sm flex items-center gap-1"
                                onClick={() => setShippingOrder(order)}
                              >
                                🚀 Ship
                              </button>
                            )}
                            {(order.status === "Shipped" || order.status === "Picked Up" || order.status === "Partially Fulfilled") && (
                              <div className="flex items-center gap-1">
                                <button
                                  className="bg-green-600 hover:bg-green-700 text-white text-xs px-2.5 py-1 rounded-md font-medium"
                                  onClick={() => updateOrderStatus(orderKey, order.status)}
                                >
                                  Delivered
                                </button>
                                <button
                                  className="bg-orange-500 hover:bg-orange-600 text-white text-xs px-2.5 py-1 rounded-md font-medium shadow-sm flex items-center gap-1"
                                  title="Reship or change courier if delivery was cancelled or failed"
                                  onClick={() => setShippingOrder(order)}
                                >
                                  🔄 Reship
                                </button>
                              </div>
                            )}
                          </>
                        )}

                        <div className="relative inline-block text-left">
                          <button
                            className="text-xs bg-white border border-gray-300 text-gray-700 px-2 py-1 rounded-md hover:bg-gray-50 font-medium flex items-center gap-1 shadow-sm"
                            onClick={() =>
                              setActiveActionDropdown(
                                activeActionDropdown === orderKey ? null : orderKey
                              )
                            }
                          >
                            Actions ▾
                          </button>

                          {activeActionDropdown === orderKey && (
                            <div className="origin-top-right absolute right-0 mt-1 w-48 rounded-md shadow-xl bg-white ring-1 ring-black ring-opacity-5 z-40 divide-y divide-gray-100 py-1 text-left">
                              <div className="py-1">
                                <button
                                  className="w-full text-left px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                                  onClick={() => {
                                    setActiveActionDropdown(null);
                                    router.push(`/dashboard/seller/orders/${orderKey}`);
                                  }}
                                >
                                  🔍 View Details
                                </button>
                                {order.status !== "Delivered" && order.status !== "Canceled" && (
                                  <button
                                    className="w-full text-left px-3 py-1.5 text-xs text-indigo-700 hover:bg-indigo-50 flex items-center gap-2 font-medium"
                                    onClick={() => {
                                      setActiveActionDropdown(null);
                                      setShippingOrder(order);
                                    }}
                                  >
                                    🔄 {order.status === "Shipped" || order.status === "Picked Up" ? "Re-Ship / Change Courier" : "Ship Order"}
                                  </button>
                                )}
                              </div>
                              <div className="py-1">
                                <button
                                  className="w-full text-left px-3 py-1.5 text-xs text-orange-700 hover:bg-orange-50 flex items-center gap-2 font-medium disabled:opacity-50"
                                  disabled={downloadingLabelId === orderKey}
                                  onClick={() => {
                                    setActiveActionDropdown(null);
                                    downloadPlatformLabel(orderKey);
                                  }}
                                >
                                  🏷️ {downloadingLabelId === orderKey ? "Generating A4 Label..." : "Download Label (A4 Size)"}
                                </button>
                                {Boolean(order.shiprocketOrderId || (order as any).fulfillmentId || (order as any).shipmentId) && (
                                  <button
                                    className="w-full text-left px-3 py-1.5 text-xs text-blue-700 hover:bg-blue-50 flex items-center gap-2 font-medium disabled:opacity-50"
                                    disabled={downloadingLabelId === orderKey}
                                    onClick={() => {
                                      setActiveActionDropdown(null);
                                      downloadShiprocketLabel(orderKey);
                                    }}
                                  >
                                    🚚 Shiprocket Slip (4x6)
                                  </button>
                                )}
                                {order.status?.toLowerCase() !== "canceled" && order.status?.toLowerCase() !== "cancelled" && (
                                  <button
                                    className="w-full text-left px-3 py-1.5 text-xs text-purple-700 hover:bg-purple-50 flex items-center gap-2 font-medium disabled:opacity-50"
                                    disabled={downloadingInvoiceId === orderKey}
                                    onClick={() => {
                                      setActiveActionDropdown(null);
                                      downloadInvoice(orderKey);
                                    }}
                                  >
                                    🧾 {downloadingInvoiceId === orderKey ? "Generating..." : "Tax Invoice"}
                                  </button>
                                )}
                              </div>
                              <div className="py-1">
                                {order.status !== "Delivered" && (
                                  <button
                                    className="w-full text-left px-3 py-1.5 text-xs text-green-700 hover:bg-green-50 flex items-center gap-2 font-medium"
                                    onClick={() => {
                                      setActiveActionDropdown(null);
                                      updateOrderStatus(orderKey, order.status, "Delivered");
                                    }}
                                  >
                                    ✅ Mark as Delivered
                                  </button>
                                )}
                                {order.status !== "Shipped" && order.status !== "Delivered" && (
                                  <button
                                    className="w-full text-left px-3 py-1.5 text-xs text-blue-700 hover:bg-blue-50 flex items-center gap-2 font-medium"
                                    onClick={() => {
                                      setActiveActionDropdown(null);
                                      updateOrderStatus(orderKey, order.status, "Processing");
                                    }}
                                  >
                                    ⚙️ Mark as Processing
                                  </button>
                                )}
                              </div>
                              {order.status !== "Delivered" && order.status !== "Canceled" && (
                                <div className="py-1">
                                  <button
                                    className="w-full text-left px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 flex items-center gap-2"
                                    onClick={() => {
                                      setActiveActionDropdown(null);
                                      cancelOrder(orderKey);
                                    }}
                                  >
                                    ❌ Cancel Order
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={11} className="py-8 text-center text-gray-500">
                  No orders found matching the filter criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ShipOrderModal
        isOpen={!!shippingOrder}
        onClose={() => setShippingOrder(null)}
        order={shippingOrder}
        onShipSuccess={fetchOrders}
        initialDeliveryMode={
          shippingOrder
            ? deliveryModes[shippingOrder.id || shippingOrder._id || ""] || "shiprocket"
            : "shiprocket"
        }
      />

      <OrderTrackingModal
        isOpen={!!trackingOrder}
        onClose={() => setTrackingOrder(null)}
        orderId={trackingOrder?.id || trackingOrder?._id || ""}
        awbNumber={trackingOrder?.manualShippingDetails?.awbNumber || trackingOrder?.awbNumber}
      />
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["seller"]}>
      <SellerOrders />
    </WithAuth>
  );
}
