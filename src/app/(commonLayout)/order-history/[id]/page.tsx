"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Axios from "axios";
import Image from "next/image";
import Link from "next/link";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import Loading from "@/app/components/ui/Loading";
import { formatPrice } from "@/lib/utils/productUtils";
import RelatedProducts from "@/app/(commonLayout)/components/ui/RelatedProducts";
import { formatTrackingData, getTrackingStatusColor } from "@/lib/utils/shiprocketTracking";
import { formatDate, formatDateTime } from "@/lib/utils/date";
import { CreditCard, AlertCircle, AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";

type MediaType = { url: string; type: "image" | "video" };

interface Product {
  _id: string;
  name: string;
  description: string;
  category: string;
  productImages: string[];
  returnPolicy?: string;
}

interface OrderItem {
  _id: string;
  productId: string;
  quantity: number;
  price: number;
  name?: string;
  color?: string;
  size?: string;
  productImage?: string[];
  sellerEmail?: string;
  productDetails?: Product | null;
  sellerDetails?: { brand?: { name?: string } } | null;
  rating?: number;
  review?: string;
}

interface Order {
  id: string;
  _id?: string;
  status: string;
  orderDate: string;
  items: OrderItem[];
  totalAmount: number;
  originalAmount?: number;
  discount?: number;
  shippingCost: number;
  totalPrice: number;
  grandTotal?: number;
  cgst?: number;
  sgst?: number;
  igst?: number;
  paymentMethod: string;
  transactionId?: string;
  gatewayOrderId?: string;
  adminPaymentStatus?: "pending" | "received" | "failed" | "paidToSeller" | "refund_pending_seller" | "refund_pending" | "refund_rejected_by_seller" | "refunded";
  paymentFailureReason?: string;
  paymentDetails?: {
    orderId?: string;
    paymentId?: string;
    status?: string;
    failureReason?: string;
    errorCode?: string;
    errorMessage?: string;
    updatedAt?: string;
  };
  refundDetails?: {
    amount: number;
    method: "ORIGINAL_PAYMENT" | "MANUAL";
    processedAt: string;
    transactionId: string;
  };
  awbNumber?: string;
  courierName?: string;
  shippedAt?: string;
  pickedUpAt?: string;
  deliveredAt?: string;
  shiprocketOrderId?: number;
  shiprocketShipmentId?: number;
  manualShippingDetails?: {
    courierName?: string;
    awbNumber?: string;
    trackingLink?: string;
    shippedDate?: string;
  };
  shippingDetails?: {
    fullName: string;
    phone?: string;
    email?: string;
    address: string;
    city: string;
    district: string;
    state?: string;
    pincode?: string;
    postalCode?: string;
    country: string;
    deliveryNote?: string;
  };
}

const isOrderPaymentFailed = (order: Order): boolean => {
  const adminStatus = (order.adminPaymentStatus || "").toLowerCase();
  const status = (order.status || "").toLowerCase();
  const isCanceledOrFailed = status === "canceled" || status === "cancelled" || status === "failed";
  const isOnlinePayment = ["hdfc", "online", "online payment", "juspay"].includes((order.paymentMethod || "").toLowerCase());

  if (adminStatus === "failed" || status === "failed") return true;
  if (isOnlinePayment && isCanceledOrFailed && !order.refundDetails && adminStatus !== "refunded") return true;
  if (isOnlinePayment && Boolean(order.paymentFailureReason) && adminStatus !== "received") return true;
  return false;
};

const getPaymentFailureReason = (order: Order): string => {
  if (order.paymentFailureReason) return order.paymentFailureReason;
  if (order.paymentDetails?.failureReason) return order.paymentDetails.failureReason;
  if (order.paymentDetails?.errorMessage) return order.paymentDetails.errorMessage;
  const status = (order.status || "").toLowerCase();
  const adminStatus = (order.adminPaymentStatus || "").toLowerCase();
  if (adminStatus === "failed") {
    return "The payment transaction was declined or not completed by the payment gateway.";
  }
  if (status === "canceled" || status === "cancelled") {
    return "The payment was interrupted, cancelled, or timed out during verification.";
  }
  return "The payment could not be verified or was declined.";
};

interface FulfillmentItem {
  productId: string;
  quantity: number;
  price: number;
  name?: string;
}

interface ShipmentEvent {
  id: string;
  shipmentId: string;
  status: string;
  rawStatus?: string;
  location?: string;
  remark?: string;
  occurredAt?: string;
  receivedAt: string;
  source: "webhook" | "cron" | "manual";
  createdAt: string;
}

interface Shipment {
  id: string;
  fulfillmentId: string;
  providerOrderId?: number;
  providerShipmentId?: number;
  awb?: string;
  courierId?: number;
  courierName?: string;
  status:
    | "CREATED"
    | "AWB_ASSIGNED"
    | "PICKUP_SCHEDULED"
    | "PICKED_UP"
    | "IN_TRANSIT"
    | "OUT_FOR_DELIVERY"
    | "DELIVERED"
    | "UNDELIVERED"
    | "RTO_IN_TRANSIT"
    | "RTO_DELIVERED"
    | "CANCELLED";
  rawStatus?: string;
  pickupScheduledAt?: string;
  pickedUpAt?: string;
  deliveredAt?: string;
  cancelledAt?: string;
  labelUrl?: string;
  manifestUrl?: string;
  createdAt: string;
  updatedAt: string;
  events: ShipmentEvent[];
}

interface Fulfillment {
  id: string;
  orderId: string;
  sellerId: string;
  sellerEmail: string;
  warehouseId: string;
  items: FulfillmentItem[];
  weight?: number;
  status:
    | "PENDING_CREATION"
    | "CREATING"
    | "CREATE_UNKNOWN"
    | "IN_PROGRESS"
    | "PARTIALLY_DELIVERED"
    | "RTO_IN_PROGRESS"
    | "DELIVERED"
    | "PARTIALLY_FULFILLED"
    | "CANCELLED";
  cancelledAt?: string;
  createdAt: string;
  updatedAt: string;
  shipments: Shipment[];
}

const STATUS_RANK: Record<string, number> = {
  Pending: 0,
  Confirmed: 0,
  Processing: 0,
  Shipped: 1,
  "Picked Up": 2,
  Delivered: 3,
};

const OrderDetailPage: React.FC = () => {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const user = useSelector((state: RootState) => state.auth.user);
  const isInitialized = useSelector((state: RootState) => state.auth.isInitialized);

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [media, setMedia] = useState<MediaType[]>([]);
  const [relatedProducts, setRelatedProducts] = useState<any[]>([]);
  const [liveTracking, setLiveTracking] = useState<ReturnType<typeof formatTrackingData> | null>(null);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [fulfillments, setFulfillments] = useState<Fulfillment[]>([]);
  const [isPaying, setIsPaying] = useState(false);

  const handlePayOnline = async () => {
    if (!order) return;
    const orderId = order.id || order._id;
    if (!orderId) return;

    setIsPaying(true);
    try {
      const customerEmail = user?.email || order.shippingDetails?.fullName || "customer@optimaconnect.in";
      const amount = order.grandTotal || order.totalAmount || order.totalPrice || 0;

      const response = await Axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/payment/create-order`,
        {
          amount: amount,
          currency: "INR",
          receipt: orderId,
          customer_id: customerEmail,
        },
        {
          withCredentials: true,
        }
      );

      const data = response.data;

      if (!data?.success) {
        throw new Error(data?.message || "Failed to initiate online payment");
      }

      if (data.data?.payment_links?.web) {
        toast.loading("Redirecting to online payment gateway...");
        window.location.href = data.data.payment_links.web;
      } else {
        throw new Error("Payment link not received from gateway");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || "Failed to start online payment. Please try again.");
      setIsPaying(false);
    }
  };

  const fetchProductDetails = async (productId: string): Promise<Product | null> => {
    try {
      const response = await Axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/product/history/${productId}`
      );
      return response.data.data;
    } catch (err) {
      return null;
    }
  };

  const fetchSellerDetails = async (sellerEmail?: string) => {
    if (!sellerEmail) return null;
    try {
      const res = await Axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/seller/profile/${sellerEmail}`
      );
      return res.data.data;
    } catch {
      return null;
    }
  };

  const fetchRelatedProducts = async (productId: string) => {
    try {
      const res = await Axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/product/${productId}/related`
      );
      return Array.isArray(res.data?.data) ? res.data.data : [];
    } catch {
      return [];
    }
  };

  const fetchFulfillments = async (orderMongoId: string): Promise<Fulfillment[]> => {
    try {
      const res = await Axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout/${orderMongoId}/fulfillments`,
        { withCredentials: true }
      );
      if (res.data?.success && Array.isArray(res.data.data)) {
        return res.data.data;
      }
      return [];
    } catch (err) {
      console.error("Failed to load per-seller fulfillments:", err);
      return [];
    }
  };

  const fetchLiveTracking = async (fetchedOrder: Order) => {
    const awb = fetchedOrder.manualShippingDetails?.awbNumber || fetchedOrder.awbNumber;

    setTrackingLoading(true);

    if (awb) {
      try {
        const res = await Axios.get(
          `${process.env.NEXT_PUBLIC_API_URL}/shiprocket/public/track/${awb}`
        );
        if (res.data?.success && res.data?.data) {
          const formatted = formatTrackingData(res.data.data);
          if (formatted) {
            setLiveTracking(formatted);
            setTrackingLoading(false);
            return;
          }
        }
      } catch (err) {
        console.error("AWB tracking lookup failed:", err);
      }
    }

    if (fetchedOrder.shiprocketOrderId) {
      try {
        const orderMongoId = fetchedOrder.id || fetchedOrder._id;
        const res = await Axios.get(
          `${process.env.NEXT_PUBLIC_API_URL}/shiprocket/track/order/${orderMongoId}`,
          { withCredentials: true }
        );
        if (res.data?.success && res.data?.data) {
          setLiveTracking(formatTrackingData(res.data.data));
        }
      } catch (err) {
        console.error("Order-id tracking lookup failed:", err);
      }
    }

    setTrackingLoading(false);
  };

  useEffect(() => {
    if (!id || !isInitialized) return;

    if (!user) {
      setError("Please log in to view this order.");
      setLoading(false);
      return;
    }

    (async () => {
      try {
        const [res, fetchedFulfillments] = await Promise.all([
          Axios.get(
            `${process.env.NEXT_PUBLIC_API_URL}/checkout/${id}`,
            { withCredentials: true }
          ),
          fetchFulfillments(id),
        ]);
        const fetchedOrder: Order = res.data.data;

        const orderSellerEmails = new Set(
          (fetchedOrder.items || [])
            .map((item) => item.sellerEmail)
            .filter((email): email is string => Boolean(email))
        );
        const fulfillmentSellerEmails = new Set(fetchedFulfillments.map((f) => f.sellerEmail));
        const coversAllSellers = [...orderSellerEmails].every((email) => fulfillmentSellerEmails.has(email));
        setFulfillments(coversAllSellers ? fetchedFulfillments : []);

        const itemsWithDetails = await Promise.all(
          (fetchedOrder.items || []).map(async (item) => {
            const [productDetails, sellerDetails] = await Promise.all([
              fetchProductDetails(item.productId),
              fetchSellerDetails(item.sellerEmail),
            ]);
            return {
              ...item,
              productDetails,
              sellerDetails,
              rating: item.rating || 5,
            };
          })
        );

        setOrder({ ...fetchedOrder, items: itemsWithDetails });

        const firstItem = itemsWithDetails[0];
        if (firstItem?.productId) {
          const related = await fetchRelatedProducts(firstItem.productId);
          const orderedProductIds = new Set(itemsWithDetails.map((i) => i.productId));
          setRelatedProducts(related.filter((p: any) => !orderedProductIds.has(p._id)));
        }

        if (!coversAllSellers) {
          fetchLiveTracking(fetchedOrder);
        }
      } catch {
        setError("Failed to load this order. Please try again.");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "confirmed":
        return "bg-emerald-500 text-white";
      case "pending":
        return "bg-amber-400 text-black";
      case "processing":
        return "bg-yellow-400 text-black";
      case "shipped":
        return "bg-blue-500 text-white";
      case "picked up":
      case "picked_up":
        return "bg-indigo-500 text-white";
      case "delivered":
        return "bg-green-500 text-white";
      case "partially delivered":
      case "partially_delivered":
        return "bg-teal-500 text-white";
      case "partially fulfilled":
      case "partially_fulfilled":
        return "bg-amber-500 text-black";
      case "failed":
      case "payment failed":
      case "cancelled":
      case "canceled":
        return "bg-red-500 text-white";
      case "in_progress":
        return "bg-blue-500 text-white";
      case "rto_in_progress":
        return "bg-orange-500 text-white";
      case "pending_creation":
      case "creating":
      case "create_unknown":
        return "bg-gray-500 text-white";
      case "created":
        return "bg-gray-500 text-white";
      case "awb_assigned":
      case "pickup_scheduled":
        return "bg-yellow-400 text-black";
      case "in_transit":
        return "bg-blue-500 text-white";
      case "out_for_delivery":
        return "bg-blue-600 text-white";
      case "undelivered":
        return "bg-red-400 text-white";
      case "rto_in_transit":
        return "bg-orange-500 text-white";
      case "rto_delivered":
        return "bg-orange-600 text-white";
      default:
        return "bg-gray-500 text-white";
    }
  };

  const humanizeStatus = (status: string) =>
    (status || "")
      .toLowerCase()
      .split("_")
      .map((word) => (word ? word.charAt(0).toUpperCase() + word.slice(1) : word))
      .join(" ");

  const getFulfillmentStatusLabel = (status: string) => {
    if (status === "PENDING_CREATION" || status === "CREATING" || status === "CREATE_UNKNOWN") {
      return "Preparing";
    }
    return humanizeStatus(status);
  };

  const canReturn = (o: Order) => {
    if (o.status.toLowerCase() !== "delivered") return false;
    const orderDate = new Date(o.orderDate).getTime();
    const daysSinceOrder = Math.floor((Date.now() - orderDate) / (1000 * 60 * 60 * 24));

    let maxReturnDays = 7;
    o.items.forEach((item) => {
      const policyStr = item.productDetails?.returnPolicy;
      if (policyStr) {
        const days = parseInt(policyStr.match(/\d+/)?.[0] || "0");
        if (days > maxReturnDays) maxReturnDays = days;
      }
    });

    return daysSinceOrder <= maxReturnDays;
  };

  const handleCancelOrder = async () => {
    if (!order) return;
    if (!window.confirm("Are you sure you want to cancel this order?")) return;

    try {
      const orderId = order.id || order._id;
      const response = await Axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout/cancel/${orderId}`,
        {},
        { withCredentials: true }
      );

      if (response.data.success) {
        toast.success("Order canceled successfully!");
        setOrder({ ...order, status: "Canceled" });
      } else {
        toast.error(response.data.message || "Failed to cancel order.");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "An error occurred while canceling the order.");
    }
  };

  const handleReturnRequest = () => {
    const orderId = order?.id || order?._id;
    router.push(`/return?orderId=${orderId}`);
  };

  const handleDownloadInvoice = async () => {
    const orderId = order?.id || order?._id;
    if (!orderId) return;
    const loadingToastId = toast.loading("Downloading Tax Invoice...");
    try {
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

      const url = window.URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.dismiss(loadingToastId);
      toast.success("✅ Tax Invoice downloaded successfully!");
    } catch (err: any) {
      try {
        const htmlRes = await Axios.get(
          `${process.env.NEXT_PUBLIC_API_URL}/checkout/invoice-html/${orderId}`,
          { withCredentials: true }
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
          toast.dismiss(loadingToastId);
          toast.success("✅ Tax Invoice opened in A4 view!");
          return;
        }
      } catch (fallbackErr) {}

      toast.dismiss(loadingToastId);
      toast.error(err?.message || "Invoice download failed. Please try again.");
    }
  };

  const handleMediaUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const isImage = file.type.startsWith("image/");
    const isVideo = file.type.startsWith("video/");
    if (!isImage && !isVideo) {
      toast.error("Only images and videos are allowed.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", "campus-needs-upload");

    try {
      const { data } = await Axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/upload/single`,
        formData,
        { withCredentials: true }
      );

      if (!data.success) throw new Error(data.message || "Upload failed");

      const mediaType = isImage ? "image" : "video";
      setMedia((prev) => [...prev, { url: data.data.imageUrl, type: mediaType }]);
      toast.success("Media uploaded successfully!");
    } catch {
      toast.error("Failed to upload media.");
    }
  };

  const handleRemoveMedia = (index: number) => {
    setMedia((prev) => prev.filter((_, i) => i !== index));
  };

  const handleRatingChange = (item: OrderItem, rating: number) => {
    if (!order) return;
    item.rating = rating;
    setOrder({ ...order });
  };

  const handleReviewSubmit = async (item: OrderItem) => {
    if (!order) return;
    try {
      const userName = user?.name;

      if (!user) {
        toast.error("You must be logged in to submit a review.");
        return;
      }
      if (!userName) {
        toast.error("User name is missing. Please log in.");
        return;
      }
      if (!item.review?.trim()) {
        toast.error("Review cannot be empty.");
        return;
      }

      await Axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/reviews/create`,
        {
          productId: item.productId,
          userName,
          rating: item.rating || 5,
          comment: item.review,
          media: media.map((m: any) => m.url || m),
        },
        { withCredentials: true }
      );

      toast.success("Review submitted successfully!");
    } catch {
      toast.error("Failed to submit the review.");
    }
  };

  if (loading) return <Loading />;

  if (error || !order) {
    return (
      <div className="max-w-3xl mx-auto my-16 px-4 text-center">
        <p className="text-red-500 mb-4">{error || "Order not found."}</p>
        <button
          onClick={() => router.push("/order-history")}
          className="px-5 py-2 bg-[#EA580C] text-white rounded hover:bg-orange-700"
        >
          Back to Order History
        </button>
      </div>
    );
  }

  const orderId = order.id || order._id || "";
  const statusLower = order.status.toLowerCase();
  const isCanceled = statusLower === "canceled" || statusLower === "cancelled" || statusLower === "return requested";
  const currentRank = STATUS_RANK[order.status] ?? -1;
  const isPaymentFailed = isOrderPaymentFailed(order);
  const isOnlinePayment = ["hdfc", "online", "online payment", "juspay"].includes((order.paymentMethod || "").toLowerCase());
  const isPendingOnlinePayment = !isPaymentFailed && isOnlinePayment && (order.adminPaymentStatus === "pending" || statusLower === "pending") && !isCanceled;

  const timelineSteps = [
    { label: "Order Placed", date: order.orderDate, done: true },
    { label: "Shipped", date: order.shippedAt, done: currentRank >= 1 },
    { label: "Picked Up", date: order.pickedUpAt, done: currentRank >= 2 },
    { label: "Delivered", date: order.deliveredAt, done: currentRank >= 3 },
  ];

  const canCancel =
    !isPaymentFailed &&
    (statusLower === "confirmed" ||
    statusLower === "processing" ||
    statusLower === "pending" ||
    statusLower === "shipped");

  return (
    <div className="min-h-screen bg-gray-50">
    <div className="w-full px-4 md:px-8 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800 break-all">
            Order #{order.transactionId || order._id || order.id || orderId}
          </h1>
          <p className="text-sm text-gray-500">
            Placed on {formatDate(order.orderDate)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isPaymentFailed ? (
            <span className="text-sm font-semibold px-4 py-2 rounded-full bg-red-100 text-red-700 border border-red-200 inline-flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4" /> Payment Failed
            </span>
          ) : isPendingOnlinePayment ? (
            <span className="text-sm font-semibold px-4 py-2 rounded-full bg-amber-100 text-amber-800 border border-amber-200 inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4" /> Payment Pending
            </span>
          ) : (
            <span className={`text-sm font-medium px-3 py-2 rounded-full ${getStatusColor(order.status)}`}>
              {order.status}
            </span>
          )}
        </div>
      </div>

      {isPaymentFailed && (
        <div className="mb-6 p-5 sm:p-6 bg-gradient-to-r from-red-50 via-rose-50 to-red-50 border-2 border-red-200 rounded-2xl shadow-sm">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
            <div className="flex items-start gap-3.5">
              <div className="p-3 bg-red-100 rounded-xl text-red-600 shrink-0 mt-0.5">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg font-bold text-red-900">
                    Online Payment Failed / Incomplete
                  </h2>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-red-200 text-red-800">
                    Action Required
                  </span>
                </div>
                <p className="text-sm text-red-800 mt-1.5">
                  <span className="font-semibold text-red-900">Failure Reason:</span> {getPaymentFailureReason(order)}
                </p>
                <p className="text-xs text-red-600/90 mt-1.5">
                  If money was deducted from your account or UPI app, your bank will automatically refund it within 3-5 business days. You can safely retry payment online now to confirm and process this order.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handlePayOnline}
              disabled={isPaying}
              className="w-full md:w-auto shrink-0 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white px-6 py-3 rounded-xl text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2 shadow-md hover:shadow-lg disabled:opacity-50 cursor-pointer"
            >
              {isPaying ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4" />
                  <span>Retry Payment (₹{formatPrice(order.grandTotal || order.totalPrice || 0)})</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
      <div className="lg:col-span-2 space-y-5">

      {fulfillments.length > 0 ? (
        <>
          {fulfillments.map((fulfillment) => (
            <div key={fulfillment.id} className="bg-white border border-gray-200 rounded-lg p-5 mb-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="font-semibold text-gray-800">Sold by {fulfillment.sellerEmail}</h2>
                <span
                  className={`text-xs font-medium px-3 py-1.5 rounded-full ${getStatusColor(fulfillment.status)}`}
                >
                  {getFulfillmentStatusLabel(fulfillment.status)}
                </span>
              </div>

              <div className="space-y-4">
                {fulfillment.items.map((item, i) => (
                  <div
                    key={`${item.productId}-${i}`}
                    className={`flex gap-4 ${i > 0 ? "pt-4 border-t border-gray-100" : ""}`}
                  >
                    <div className="w-[100px] h-[100px] bg-gray-100 rounded-md flex items-center justify-center text-xs text-gray-400 flex-shrink-0">
                      No Image
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-800">{item.name || "Product"}</p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-600 mt-1">
                        <span>Qty: {item.quantity}</span>
                        <span>Price: ₹{formatPrice(item.price)}</span>
                      </div>
                    </div>
                    <p className="font-medium text-gray-800 whitespace-nowrap">
                      ₹{formatPrice(item.price * item.quantity)}
                    </p>
                  </div>
                ))}
              </div>

              {fulfillment.shipments.length > 0 ? (
                <div className="mt-4 pt-4 border-t border-gray-100 space-y-3">
                  {fulfillment.shipments.map((shipment) => {
                    const latestEvent = shipment.events?.[0];
                    return (
                      <div key={shipment.id} className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <p className="text-sm text-gray-700">
                            {shipment.awb ? (
                              <>
                                <span className="font-mono font-medium text-gray-800">{shipment.awb}</span>
                                {shipment.courierName && <span> · {shipment.courierName}</span>}
                              </>
                            ) : (
                              <span className="text-gray-500">AWB not yet assigned</span>
                            )}
                          </p>
                          <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded ${getStatusColor(shipment.status)}`}
                          >
                            {humanizeStatus(shipment.status)}
                          </span>
                        </div>
                        {latestEvent && (
                          <p className="text-xs text-gray-500 mt-1">
                            {humanizeStatus(latestEvent.status)}
                            {latestEvent.location ? ` · ${latestEvent.location}` : ""}
                            {" · "}
                            {formatDateTime(latestEvent.occurredAt || latestEvent.receivedAt)}
                          </p>
                        )}
                        {shipment.awb && (
                          <Link
                            href={`/track/${shipment.awb}`}
                            className="inline-block mt-2 text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline"
                          >
                            Track this shipment →
                          </Link>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-gray-500 mt-4 pt-4 border-t border-gray-100">
                  Shipment not yet created for this seller&apos;s items.
                </p>
              )}
            </div>
          ))}

          <div className="bg-white border border-gray-200 rounded-lg p-5 mb-5">
            <h3 className="text-sm font-semibold text-gray-800 mb-2">Shipping Address</h3>
            {order.shippingDetails ? (
              <>
                <p className="text-sm text-gray-700">{order.shippingDetails.fullName}</p>
                {order.shippingDetails.phone && (
                  <p className="text-sm text-gray-700">{order.shippingDetails.phone}</p>
                )}
                <p className="text-sm text-gray-700">{order.shippingDetails.address}</p>
                <p className="text-sm text-gray-700">
                  {[
                    order.shippingDetails.city,
                    order.shippingDetails.district,
                    order.shippingDetails.state,
                    order.shippingDetails.pincode || (order.shippingDetails as any).postalCode || order.shippingDetails.address?.match(/\b\d{6}\b/)?.[0],
                    order.shippingDetails.country,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </p>
              </>
            ) : (
              <p className="text-sm text-gray-500">No shipping address on file for this order.</p>
            )}
          </div>
        </>
      ) : (
        <>
      <div className="bg-white border border-gray-200 rounded-lg p-5 mb-5">
        <h2 className="font-semibold text-gray-800 mb-4">Product Details</h2>
        <div className="space-y-5">
          {order.items.map((item, i) => (
            <div key={item._id || i} className={i > 0 ? "pt-5 border-t border-gray-100" : ""}>
              <div className="flex gap-4">
                {item.productDetails?.productImages?.[0] || item.productImage?.[0] ? (
                  <Image
                    src={getOptimizedImageUrl(item.productDetails?.productImages?.[0] || item.productImage?.[0], '400') || ""}
                    alt={item.productDetails?.name || item.name ? `${item.productDetails?.name || item.name} - Ordered Item` : "Ordered Industrial Product"}
                    title={item.productDetails?.name || item.name ? `${item.productDetails?.name || item.name} - Ordered Item` : "Ordered Industrial Product"}
                    width={100}
                    height={100}
                    className="rounded-md object-cover shadow-sm"
                  />
                ) : (
                  <div className="w-[100px] h-[100px] bg-gray-100 rounded-md flex items-center justify-center text-xs text-gray-400">
                    No Image
                  </div>
                )}
                <div className="flex-1">
                  <p className="font-semibold text-gray-800">
                    {item.productDetails?.name || item.name || "Product"}
                  </p>
                  <p className="text-sm text-gray-600 mb-1">
                    Sold by {item.sellerDetails?.brand?.name || item.sellerEmail || "Seller"}
                  </p>
                  {item.productDetails?.description && (
                    <p className="text-sm text-gray-500 mb-2 line-clamp-2">
                      {item.productDetails.description}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-600">
                    {item.color && <span>Color: {item.color}</span>}
                    {item.size && <span>Size: {item.size}</span>}
                    <span>Qty: {item.quantity}</span>
                    <span>Price: ₹{formatPrice(item.price)}</span>
                  </div>
                </div>
                <p className="font-medium text-gray-800 whitespace-nowrap">
                  ₹{formatPrice(item.price * item.quantity)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-5 mb-5">
        <h2 className="font-semibold text-gray-800 mb-4">Delivery Details</h2>

        {isCanceled ? (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 mb-4">
            This order was {order.status.toLowerCase()} and is not being delivered.
          </div>
        ) : (
          <div className="flex items-center justify-between mb-6">
            {timelineSteps.map((step, i) => (
              <React.Fragment key={step.label}>
                <div className="flex flex-col items-center text-center flex-1">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                      step.done ? "bg-green-500 text-white" : "bg-gray-200 text-gray-500"
                    }`}
                  >
                    {step.done ? "✓" : i + 1}
                  </div>
                  <p className={`text-xs mt-1 ${step.done ? "text-gray-800 font-medium" : "text-gray-400"}`}>
                    {step.label}
                  </p>
                  {step.date && (
                    <p className="text-[10px] text-gray-400">{formatDate(step.date)}</p>
                  )}
                </div>
                {i < timelineSteps.length - 1 && (
                  <div className={`h-0.5 flex-1 -mt-6 ${timelineSteps[i + 1].done ? "bg-green-500" : "bg-gray-200"}`} />
                )}
              </React.Fragment>
            ))}
          </div>
        )}

        {(order.manualShippingDetails || order.shiprocketOrderId) && (
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg mb-4 text-sm">
            <p className="text-gray-700">
              <span className="font-medium">Courier:</span>{" "}
              {order.manualShippingDetails?.courierName || order.courierName || "Shiprocket"}
            </p>
            {(order.manualShippingDetails?.awbNumber || order.awbNumber) && (
              <p className="text-gray-700">
                <span className="font-medium">AWB Number:</span>{" "}
                {order.manualShippingDetails?.awbNumber || order.awbNumber}
              </p>
            )}
            <p className="text-xs text-gray-500 mt-1">See live tracking in the panel on the right.</p>
          </div>
        )}

        <h3 className="text-sm font-semibold text-gray-800 mb-2">Shipping Address</h3>
        {order.shippingDetails ? (
          <>
            <p className="text-sm text-gray-700">{order.shippingDetails.fullName}</p>
            {order.shippingDetails.phone && (
              <p className="text-sm text-gray-700">{order.shippingDetails.phone}</p>
            )}
            <p className="text-sm text-gray-700">{order.shippingDetails.address}</p>
            <p className="text-sm text-gray-700">
              {[
                order.shippingDetails.city,
                order.shippingDetails.district,
                order.shippingDetails.state,
                order.shippingDetails.pincode || (order.shippingDetails as any).postalCode || order.shippingDetails.address?.match(/\b\d{6}\b/)?.[0],
                order.shippingDetails.country,
              ]
                .filter(Boolean)
                .join(", ")}
            </p>
          </>
        ) : (
          <p className="text-sm text-gray-500">No shipping address on file for this order.</p>
        )}
      </div>
        </>
      )}

      </div>
      <div className="lg:col-span-1 space-y-4 lg:sticky lg:top-6">

      <div className="bg-white border border-gray-200 rounded-lg p-5">
        <h2 className="font-semibold text-gray-800 mb-3">Price Breakdown</h2>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between items-center">
            <span className="text-gray-600">Original Price ({order.items.length} items)</span>
            <span className="font-medium">₹{formatPrice(order.originalAmount || order.totalAmount || 0)}</span>
          </div>

          {(order.discount || 0) > 0 && (
            <div className="flex justify-between items-center text-green-600">
              <span>Discount</span>
              <span>-₹{formatPrice(order.discount || 0)}</span>
            </div>
          )}

          <div className="flex justify-between items-center font-medium border-t pt-2">
            <span>Subtotal</span>
            <span>₹{formatPrice(order.totalAmount || 0)}</span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-gray-600">Shipping Charges</span>
            <span className={order.shippingCost === 0 ? "text-green-600 font-medium" : ""}>
              {order.shippingCost === 0 ? "FREE" : `₹${formatPrice(order.shippingCost)}`}
            </span>
          </div>

          <div className="flex justify-between items-center font-medium bg-gray-50 px-2 py-1 rounded">
            <span>Taxable Value (Incl. Delivery)</span>
            <span>₹{formatPrice((order.totalAmount || 0) + (order.shippingCost || 0))}</span>
          </div>

          {(order.cgst || 0) > 0 && (
            <div className="flex justify-between items-center">
              <span className="text-gray-600">CGST</span>
              <span>₹{formatPrice(order.cgst || 0)}</span>
            </div>
          )}
          {(order.sgst || 0) > 0 && (
            <div className="flex justify-between items-center">
              <span className="text-gray-600">SGST</span>
              <span>₹{formatPrice(order.sgst || 0)}</span>
            </div>
          )}
          {(order.igst || 0) > 0 && (
            <div className="flex justify-between items-center">
              <span className="text-gray-600">IGST</span>
              <span>₹{formatPrice(order.igst || 0)}</span>
            </div>
          )}

          <div className="flex justify-between items-center font-bold text-lg border-t-2 border-gray-300 pt-3 mt-3 bg-blue-50 px-3 py-2 rounded">
            <span>Final Amount Paid</span>
            <span className="text-blue-600">₹{formatPrice(order.grandTotal || order.totalPrice || 0)}</span>
          </div>

          <div className="pt-2 border-t border-gray-200 space-y-1 text-xs">
            <p className="text-gray-600">
              <span className="font-medium text-gray-700">Payment Method:</span>{" "}
              <span className="font-semibold text-gray-800">
                {order.paymentMethod === "cod"
                  ? "Cash on Delivery"
                  : order.paymentMethod === "hdfc"
                  ? "Online Payment"
                  : order.paymentMethod}
              </span>
            </p>

            <p className="text-gray-600 flex items-center">
              <span className="font-medium text-gray-700">Payment Status:</span>
              <span className={`font-semibold ml-1.5 px-2 py-0.5 rounded text-xs inline-flex items-center gap-1 ${
                isPaymentFailed
                  ? 'bg-red-100 text-red-700 font-bold border border-red-200'
                  : order.adminPaymentStatus === 'received' || (order.paymentMethod === 'cod' && statusLower === 'delivered')
                  ? 'bg-green-100 text-green-700 border border-green-200'
                  : order.adminPaymentStatus === 'refunded'
                  ? 'bg-blue-100 text-blue-700 border border-blue-200'
                  : 'bg-yellow-100 text-yellow-800 border border-yellow-200'
              }`}>
                {isPaymentFailed ? (
                  <>
                    <AlertCircle className="w-3.5 h-3.5" />
                    Failed
                  </>
                ) : order.adminPaymentStatus === 'received' || (order.paymentMethod === 'cod' && statusLower === 'delivered') ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Received / Paid
                  </>
                ) : order.adminPaymentStatus === 'refunded' ? (
                  'Refunded'
                ) : (
                  <>
                    <Clock className="w-3.5 h-3.5" />
                    Pending
                  </>
                )}
              </span>
            </p>

            {order.transactionId || order.gatewayOrderId ? (
              <p className="text-gray-600">
                <span className="font-medium text-gray-700">Reference / Txn ID:</span>{" "}
                <span className="font-mono">{order.transactionId || order.gatewayOrderId}</span>
              </p>
            ) : null}

            {isPaymentFailed && (
              <div className="mt-2 p-2.5 bg-red-50 rounded border border-red-200 text-xs text-red-700">
                <span className="font-bold text-red-800">Failure Reason:</span> {getPaymentFailureReason(order)}
              </div>
            )}
          </div>

          {isPaymentFailed && statusLower !== 'delivered' && (
            <div className="mt-3 p-3.5 bg-red-50 border border-red-200 rounded-xl">
              <p className="text-xs font-semibold text-red-800 mb-1 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-red-600" />
                Retry Payment Online
              </p>
              <p className="text-xs text-red-600 mb-2.5">
                Complete your transaction securely to confirm and dispatch your items.
              </p>
              <button
                type="button"
                onClick={handlePayOnline}
                disabled={isPaying}
                className="w-full bg-red-600 hover:bg-red-700 active:bg-red-800 text-white py-2.5 px-3 rounded-lg text-sm font-semibold transition flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {isPaying ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4" />
                    <span>Pay ₹{formatPrice(order.grandTotal || order.totalPrice || 0)} Now</span>
                  </>
                )}
              </button>
            </div>
          )}

          {order.paymentMethod === 'cod' && !isCanceled && statusLower !== 'delivered' && (
            <div className="mt-3 p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
              <p className="text-xs font-semibold text-emerald-800 mb-1">
                Want to pay online now?
              </p>
              <p className="text-xs text-emerald-600 mb-2">
                Convert this Cash on Delivery order to Online Payment using Card, UPI, or Net Banking.
              </p>
              <button
                type="button"
                onClick={handlePayOnline}
                disabled={isPaying}
                className="w-full bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white py-2 px-3 rounded-md text-sm font-semibold transition flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {isPaying ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Redirecting to Payment...</span>
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4" />
                    <span>Pay ₹{formatPrice(order.grandTotal || order.totalPrice || 0)} Online Now</span>
                  </>
                )}
              </button>
            </div>
          )}

          {isCanceled && order.adminPaymentStatus === "refunded" && order.refundDetails && (
            <p className="text-xs font-medium text-green-700 bg-green-50 rounded px-3 py-2 mt-2">
              Refunded ₹{formatPrice(order.refundDetails.amount)} to your original payment method
              {order.refundDetails.processedAt ? ` on ${new Date(order.refundDetails.processedAt).toLocaleDateString()}` : ""}
              {order.refundDetails.transactionId ? ` · Refund ID: ${order.refundDetails.transactionId}` : ""}
            </p>
          )}
          {isCanceled &&
            (order.adminPaymentStatus === "refund_pending" ||
              order.adminPaymentStatus === "refund_pending_seller" ||
              order.adminPaymentStatus === "refund_rejected_by_seller") && (
              <p className="text-xs font-medium text-yellow-700 bg-yellow-50 rounded px-3 py-2 mt-2">
                Your refund is pending and will be processed to your original payment method within 5-7 business days.
              </p>
            )}
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        {isPaymentFailed && statusLower !== 'delivered' && (
          <button
            onClick={handlePayOnline}
            disabled={isPaying}
            className="px-5 py-2.5 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white rounded text-sm font-semibold flex items-center gap-1.5 shadow-sm disabled:opacity-50 cursor-pointer"
          >
            {isPaying ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Processing...</span>
              </>
            ) : (
              <>
                <CreditCard className="w-4 h-4" />
                <span>Retry Payment</span>
              </>
            )}
          </button>
        )}
        {order.paymentMethod === 'cod' && !isCanceled && statusLower !== 'delivered' && (
          <button
            onClick={handlePayOnline}
            disabled={isPaying}
            className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white rounded text-sm font-semibold flex items-center gap-1.5 shadow-sm disabled:opacity-50 cursor-pointer"
          >
            {isPaying ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Paying...</span>
              </>
            ) : (
              <>
                <CreditCard className="w-4 h-4" />
                <span>Pay Online</span>
              </>
            )}
          </button>
        )}
        {!isCanceled && !isPaymentFailed && (
          <button
            onClick={handleDownloadInvoice}
            className="px-5 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm font-medium"
          >
            Download Invoice
          </button>
        )}
        {canCancel && (
          <button
            onClick={handleCancelOrder}
            className="px-5 py-2 bg-red-800 text-white rounded hover:bg-red-900 text-sm font-medium"
          >
            Cancel Order
          </button>
        )}
        {canReturn(order) ? (
          <button
            onClick={handleReturnRequest}
            className="px-5 py-2 bg-red-600 text-white rounded hover:bg-red-700 text-sm font-medium"
          >
            Easy Returns
          </button>
        ) : statusLower === "delivered" ? (
          <span className="px-5 py-2 bg-gray-100 text-gray-500 rounded text-sm font-medium">
            Return period expired
          </span>
        ) : null}
        <button
          onClick={() => router.push("/order-history")}
          className="px-5 py-2 border border-gray-300 text-gray-700 rounded hover:bg-gray-50 text-sm font-medium"
        >
          Back to Order History
        </button>
      </div>

      {fulfillments.length === 0 && (order.manualShippingDetails || order.shiprocketOrderId) && (
        <div className="bg-white border border-gray-200 rounded-lg p-3">
          {trackingLoading ? (
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-500"></div>
              Fetching live status from courier…
            </div>
          ) : liveTracking ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <p className="text-xs text-gray-600">
                  <span className="font-mono font-medium text-gray-800">{liveTracking.awbNumber}</span>
                  {" · "}{liveTracking.courierName}
                </p>
                <span
                  className={`inline-block text-xs font-semibold text-white px-2 py-0.5 rounded ${getTrackingStatusColor(
                    liveTracking.currentStatus
                  )}`}
                >
                  {liveTracking.currentStatus}
                </span>
              </div>
              {liveTracking.estimatedDelivery && (
                <p className="text-xs text-gray-500">Expected delivery: {liveTracking.estimatedDelivery}</p>
              )}

              {liveTracking.events.length > 0 && (
                <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1 pt-1 border-t border-gray-100">
                  {liveTracking.events.map((event, i) => (
                    <div key={i} className="flex items-start gap-1.5">
                      <div
                        className={`w-1.5 h-1.5 rounded-full mt-1 flex-shrink-0 ${
                          i === 0 ? "bg-green-500" : "bg-gray-300"
                        }`}
                      ></div>
                      <div className="text-[11px] leading-tight">
                        <span className="font-medium text-gray-800">{event.status}</span>
                        <span className="text-gray-500"> · {event.date}</span>
                        {event.location && <span className="text-blue-600"> · {event.location}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-gray-500">
              No live courier scan yet — updates once the courier picks up the package.
            </p>
          )}
        </div>
      )}

      </div>
      </div>

      {statusLower === "delivered" && (
        <div className="bg-white border border-gray-200 rounded-lg p-5 mb-5">
          <h2 className="font-semibold text-gray-800 mb-4">Rate Your Experience</h2>
          <div className="space-y-6">
            {order.items.map((item, i) => (
              <div key={item._id || i} className={i > 0 ? "pt-6 border-t border-gray-100" : ""}>
                <p className="text-sm font-medium text-gray-700 mb-2">
                  {item.productDetails?.name || item.name || "Product"}
                </p>
                <div className="flex space-x-1 mb-3">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => handleRatingChange(item, star)}
                      className={`text-2xl ${
                        (item.rating || 0) >= star ? "text-yellow-400" : "text-gray-300"
                      } hover:text-yellow-400 transition-colors`}
                    >
                      ★
                    </button>
                  ))}
                </div>
                <textarea
                  placeholder="Write a review"
                  rows={3}
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={item.review || ""}
                  onChange={(e) => {
                    item.review = e.target.value;
                    if (order) setOrder({ ...order });
                  }}
                />
                <div className="mt-3">
                  <input
                    type="file"
                    onChange={handleMediaUpload}
                    accept="image/*,video/*"
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                  />
                  {media.length > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 my-4">
                      {media.map((mediaItem, index) => (
                        <div key={index} className="relative border rounded-md shadow overflow-hidden group">
                          {mediaItem.type === "image" ? (
                            <Image
                              src={getOptimizedImageUrl(mediaItem.url, '400') || mediaItem.url}
                              alt="Review image upload preview"
                              title="Review image upload preview"
                              width={200}
                              height={200}
                              className="w-full h-32 object-cover"
                            />
                          ) : (
                            <video src={mediaItem.url} controls className="w-full h-32 object-cover" />
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveMedia(index)}
                            className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600 transition"
                          >
                            ✖
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => handleReviewSubmit(item)}
                  className="mt-3 px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors font-medium"
                >
                  Submit Review
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <RelatedProducts products={relatedProducts} />
    </div>
    </div>
  );
};

export default OrderDetailPage;
