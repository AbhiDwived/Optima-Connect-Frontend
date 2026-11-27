"use client";

import React, { ReactNode, useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import { logoutUser } from "@/app/lib/redux/features/authSlice";
import Axios from "axios";
import Loading from "@/app/components/ui/Loading";
import Image from "next/image";
import toast from "react-hot-toast";
import OrderHistorySkeleton from "../components/skeleton/OrderHistorySkeleton";
import { useRouter } from 'next/navigation';
import { User, Menu, X, CreditCard, AlertCircle, AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import Link from "next/link";
import UserSidebar from "@/app/(commonLayout)/components/shared/UserSidebar";
import { formatPrice } from "@/lib/utils/productUtils";
import { formatDate } from "@/lib/utils/date";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";

type MediaType = {
  url: string;
  type: "image" | "video";
};

interface OrderItem {
  color: ReactNode;
  size: ReactNode;
  shippingCost: ReactNode;
  _id: string;
  productId: string;
  quantity: number;
  price: number;
  productDetails: Product;
  productImage?: string[];
  review?: string;
  rating: number;
  innerSlug?: string;
  innerSubSlug?: string;
  name?: string;
  sellerEmail?: string;
  sellerState?: string;
  sellerDetails?: {
    brand?: {
      name?: string;
      phone?: string;
      gstin?: string;
      pan?: string;
      cin?: string;
      email?: string;
      address?: {
        companyName?: string;
        contactPerson?: string;
        streetAddress?: string;
        city?: string;
        state?: string;
        postalCode?: string;
      };
    };
  };
}

interface ShippingDetails {
  fullName: string;
  address: string;
  city: string;
  district: string;
  phone: string;
  deliveryNote: string;
  country: string;
  state?: string;
}

interface Order {
  id: any;
  transactionId: string;
  paymentMethod: string;
  totalPrice: any;
  totalAmount: any;
  originalAmount: any;
  discount: any;
  taxAmount: any;
  taxRegion: string;
  shippingCost: any;
  deliveryCharges: any;
  shiprocketCharges: any;
  _id: string;
  status: string;
  grandTotal: number;
  discountApplied: number;
  orderDate: string;
  items: OrderItem[];
  shippingDetails: ShippingDetails;
  taxType?: string;
  cgst?: number;
  sgst?: number;
  igst?: number;
  sellerState?: string;
  buyerState?: string;
  platformFee?: number;
  manualShippingDetails?: {
    courierName: string;
    awbNumber: string;
    trackingLink?: string;
    shippedDate: string;
  };
  shiprocketOrderId?: number;
  shiprocketShipmentId?: number;
  shiprocketResponse?: any;
  awbNumber?: string;
  courierName?: string;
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

interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  stockQuantity: number;
  category: string;
  productImages: string[];
  hsnCode?: string;
  gstRate?: number;
  returnPolicy?: string;
}

const OrderHistory: React.FC = () => {
  const user = useSelector((state: RootState) => state.auth.user);
  const isInitialized = useSelector((state: RootState) => state.auth.isInitialized);
  const dispatch = useDispatch();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [media, setMedia] = useState<MediaType[]>([]);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const router = useRouter();

  const handlePayOnline = async (order: Order) => {
    const orderId = order.id || order._id;
    if (!orderId) return;

    setPayingOrderId(orderId);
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
    } finally {
      setPayingOrderId(null);
    }
  };

  const fetchProductDetails = async (productId: string) => {
    try {
      const response = await Axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/product/history/${productId}`
      );
      const productData = response.data.data;
      return {
        ...productData,
        gstRate: productData.gstRate !== undefined ? productData.gstRate : 18,
        hsnCode: productData.hsnCode || productData.defaultHsn || 'N/A'
      };
    } catch (err) {
      return null;
    }
  };

  const fetchOrderHistory = async () => {
    try {
      const userId = user?._id || user?.id;

      if (!userId) {
        setError("Please log in to view order history.");
        return;
      }

      const response = await Axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout/order/${userId}`,
        {
          withCredentials: true,
        }
      );

      const rawOrders: Order[] = response.data.data;

      setOrders(
        rawOrders.map((order) => ({
          ...order,
          items: order.items.map((item) => ({ ...item, rating: item.rating || 5 })),
        }))
      );
      setLoading(false);

      const productCache = new Map<string, Promise<any>>();
      const sellerCache = new Map<string, Promise<any>>();

      const enrichedOrders = await Promise.all(
        rawOrders.map(async (order) => {
          const itemsWithDetails = await Promise.all(
            order.items.map(async (item: OrderItem) => {
              if (!productCache.has(item.productId)) {
                productCache.set(item.productId, fetchProductDetails(item.productId));
              }
              const productDetails = await productCache.get(item.productId);

              const sellerKey = item.sellerEmail || productDetails?.sellerEmail;
              let sellerDetails = null;
              if (sellerKey) {
                if (!sellerCache.has(sellerKey)) {
                  sellerCache.set(
                    sellerKey,
                    Axios.get(`${process.env.NEXT_PUBLIC_API_URL}/seller/profile/${sellerKey}`)
                      .then((res) => res.data.data)
                      .catch((sellerErr) => {
                        console.log('Seller fetch failed:', sellerErr);
                        return null;
                      })
                  );
                }
                sellerDetails = await sellerCache.get(sellerKey);
              }

              const variantInfo = { innerSlug: item.innerSlug, innerSubSlug: item.innerSubSlug };
              const finalItem = {
                ...item,
                ...variantInfo,
                productDetails,
                sellerDetails,
                rating: item.rating || 5,
              };
              return finalItem;
            })
          );

          return {
            ...order,
            items: itemsWithDetails,
          };
        })
      );
      setOrders(enrichedOrders);
    } catch (err) {
      setError("Failed to fetch order history");
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isInitialized) return;
    if (user) {
      setError(null);
      fetchOrderHistory();
    } else {
      setLoading(false);
    }
  }, [isInitialized, user?._id, user?.id]);

  const handleMediaUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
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

      if (!data.success) {
        throw new Error(data.message || 'Upload failed');
      }

      const mediaType = isImage ? "image" : "video";
      setMedia((prev) => [...prev, { url: data.data.imageUrl, type: mediaType }]);
      toast.success("Media uploaded successfully!");
    } catch (error) {
      toast.error("Failed to upload media.");
    }
  };

  const handleRemoveMedia = (index: number) => {
    setMedia((prev) => prev.filter((_, i) => i !== index));
  };

  const handleReviewSubmit = async (
    productId: string,
    orderId: string,
    rating: number,
    comment: string
  ) => {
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

      if (!comment.trim()) {
        toast.error("Review cannot be empty.");
        return;
      }

      const reviewData = {
        productId,
        userName,
        rating,
        comment,
        media: media.map(m => m.url),
      };

      const response = await Axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/reviews/create`,
        reviewData,
        {
          withCredentials: true,
        }
      );

      toast.success("Review submitted successfully!");
    } catch (error) {
      toast.error("Failed to submit the review.");
    }
  };

  const handleRatingChange = (item: OrderItem, rating: number) => {
    item.rating = rating;
    setOrders([...orders]);
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "confirmed":
        return "bg-emerald-500 text-white";
      case "pending":
        return "bg-amber-400 text-black";
      case "processing":
        return "bg-yellow-400 text-black";
      case "shipped":
        return "bg-blue-500 text-white";
      case "picked up":
        return "bg-indigo-500 text-white";
      case "delivered":
        return "bg-green-500 text-white";
      case "partially delivered":
        return "bg-teal-500 text-white";
      case "partially fulfilled":
        return "bg-amber-500 text-black";
      case "failed":
      case "payment failed":
      case "cancelled":
      case "canceled":
        return "bg-red-500 text-white";
      default:
        return "bg-gray-500 text-white";
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    if (!window.confirm("Are you sure you want to cancel this order?")) return;

    try {
      if (!user) {
        toast.error("Please log in to cancel the order.");
        return;
      }

      const response = await Axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout/cancel/${orderId}`,
        {},
        {
          withCredentials: true,
        }
      );

      if (response.data.success) {
        toast.success("Order canceled successfully!");
        fetchOrderHistory(); 
      } else {
        toast.error(response.data.message || "Failed to cancel order.");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "An error occurred while canceling the order.");
    }
  };

  const handleReturnRequest = (orderId: string) => {
    router.push(`/return?orderId=${orderId}`);
  };

  const handleDownloadInvoice = async (orderId: string) => {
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

  const canReturn = (order: Order) => {
    if (order.status.toLowerCase() !== 'delivered') return false;

    const orderDate = new Date(order.orderDate).getTime();
    const daysSinceOrder = Math.floor((Date.now() - orderDate) / (1000 * 60 * 60 * 24));

    let maxReturnDays = 7;

    order.items.forEach(item => {
      const policyStr = item.productDetails?.returnPolicy;
      if (policyStr) {
        const days = parseInt(policyStr.match(/\d+/)?.[0] || "0");
        if (days > maxReturnDays) maxReturnDays = days;
      }
    });

    return daysSinceOrder <= maxReturnDays;
  };

  if (!isInitialized || loading) return <OrderHistorySkeleton></OrderHistorySkeleton>;
  if (error)
    return <div className="text-center text-red-500 text-lg py-12">{error}</div>;

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-800 mb-4">Please Login</h1>
          <Link href="/login" className="text-blue-600 hover:underline">
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="w-full px-4 py-6">
        <div className="lg:hidden mb-4">
          <div className="bg-white rounded-lg shadow-sm p-4 flex items-center justify-between border border-gray-200">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-gradient-to-br from-[#F6550C] to-[#EA580C] rounded-full flex items-center justify-center mr-3">
                <User className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Hello,</p>
                <p className="font-semibold text-[#0A3D62]">{user?.name}</p>
              </div>
            </div>
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
              className="p-2 hover:bg-[#F6550C]/10 rounded-md text-[#0A3D62]"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <div className="flex gap-6">
          <UserSidebar
            isOpen={isMobileMenuOpen}
            setIsOpen={setIsMobileMenuOpen}
          />

          {isMobileMenuOpen && (
            <div
              className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-40"
              onClick={() => setIsMobileMenuOpen(false)}
            />
          )}

          <div className="flex-1 bg-white rounded-lg shadow-sm p-4 lg:p-6 border border-gray-200">
            <h1 className="text-2xl font-semibold text-[#0A3D62] mb-6">
              Your Order History
            </h1>

            <div className="space-y-8">
              {orders.length === 0 ? (
                <p className="text-center text-gray-500 text-lg">
                  You have no orders yet.
                </p>
              ) : (
                orders.map((order) => {
                  const isFailed = isOrderPaymentFailed(order);
                  const isOnlinePayment = ["hdfc", "online", "online payment", "juspay"].includes((order.paymentMethod || "").toLowerCase());
                  const isPendingOnlinePayment = !isFailed && isOnlinePayment && (order.adminPaymentStatus === "pending" || order.status.toLowerCase() === "pending") && order.status.toLowerCase() !== "canceled" && order.status.toLowerCase() !== "cancelled";

                  return (
                  <div
                    key={order.id || order._id}
                    className={`bg-white p-6 rounded-lg shadow-lg hover:shadow-xl transition duration-300 ease-in-out ${
                      isFailed ? "border-2 border-red-200 ring-1 ring-red-100" : ""
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
                      <div className="flex items-center gap-3 flex-wrap">
                        <Link
                          href={`/order-history/${order.id || order._id}`}
                          className="text-base sm:text-xl font-semibold text-blue-600 hover:underline break-all"
                        >
                          Order ID: <span className="font-mono font-bold text-gray-900">{order.id || order._id || 'N/A'}</span>
                        </Link>
                        {isFailed ? (
                          <span className="text-sm font-semibold px-3 py-1.5 rounded-full bg-red-100 text-red-700 border border-red-200 inline-flex items-center gap-1.5">
                            <AlertCircle className="w-4 h-4" /> Payment Failed
                          </span>
                        ) : isPendingOnlinePayment ? (
                          <span className="text-sm font-semibold px-3 py-1.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 inline-flex items-center gap-1.5">
                            <Clock className="w-4 h-4" /> Payment Pending
                          </span>
                        ) : (
                          <p
                            className={`text-sm font-medium px-3 py-2 rounded-full ${getStatusColor(
                              order.status
                            )}`}
                          >
                            {order.status}
                          </p>
                        )}
                        {order.status.toLowerCase() === 'canceled' && order.adminPaymentStatus === 'refunded' && (
                          <p className="text-sm font-medium px-3 py-2 rounded-full bg-green-100 text-green-700">
                            Refunded {order.refundDetails ? `₹${order.refundDetails.amount}` : ''}
                          </p>
                        )}
                        {order.status.toLowerCase() === 'canceled' &&
                          (order.adminPaymentStatus === 'refund_pending' ||
                            order.adminPaymentStatus === 'refund_pending_seller' ||
                            order.adminPaymentStatus === 'refund_rejected_by_seller') && (
                            <p className="text-sm font-medium px-3 py-2 rounded-full bg-yellow-100 text-yellow-700">
                              Refund Pending
                            </p>
                          )}
                      </div>
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 mt-2 sm:mt-0">
                        <p className="text-lg text-gray-500">
                          {formatDate(order.orderDate)}
                        </p>
                        <div className="flex gap-2 flex-wrap">
                          {isFailed && order.status.toLowerCase() !== 'delivered' && (
                            <button
                              type="button"
                              onClick={() => handlePayOnline(order)}
                              disabled={payingOrderId === (order.id || order._id)}
                              className="bg-red-600 hover:bg-red-700 active:bg-red-800 text-white px-4 py-2 rounded-md text-sm font-semibold transition duration-200 flex items-center gap-1.5 shadow-sm disabled:opacity-50 cursor-pointer"
                            >
                              {payingOrderId === (order.id || order._id) ? (
                                <>
                                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                  <span>Retrying...</span>
                                </>
                              ) : (
                                <>
                                  <CreditCard className="w-4 h-4" />
                                  <span>Retry Payment</span>
                                </>
                              )}
                            </button>
                          )}
                          {order.paymentMethod === 'cod' &&
                            order.status.toLowerCase() !== 'canceled' &&
                            order.status.toLowerCase() !== 'cancelled' &&
                            order.status.toLowerCase() !== 'delivered' && (
                              <button
                                type="button"
                                onClick={() => handlePayOnline(order)}
                                disabled={payingOrderId === (order.id || order._id)}
                                className="bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white px-4 py-2 rounded-md text-sm font-semibold transition duration-200 flex items-center gap-1.5 shadow-sm disabled:opacity-50 cursor-pointer"
                              >
                                {payingOrderId === (order.id || order._id) ? (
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
                          {isPendingOnlinePayment && (
                            <button
                              type="button"
                              onClick={() => handlePayOnline(order)}
                              disabled={payingOrderId === (order.id || order._id)}
                              className="bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white px-4 py-2 rounded-md text-sm font-semibold transition duration-200 flex items-center gap-1.5 shadow-sm disabled:opacity-50 cursor-pointer"
                            >
                              {payingOrderId === (order.id || order._id) ? (
                                <>
                                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                  <span>Processing...</span>
                                </>
                              ) : (
                                <>
                                  <CreditCard className="w-4 h-4" />
                                  <span>Pay Now</span>
                                </>
                              )}
                            </button>
                          )}
                          <Link
                            href={`/order-history/${order.id || order._id}`}
                            className="bg-gray-100 text-gray-700 px-4 py-2 rounded-md text-sm hover:bg-gray-200 transition flex items-center font-medium"
                          >
                            View Details
                          </Link>
                          {!isFailed && order.status.toLowerCase() !== 'confirmed' && order.status.toLowerCase() !== 'processing' && order.status.toLowerCase() !== 'canceled' && order.status.toLowerCase() !== 'cancelled' && (
                            <button
                              type="button"
                              onClick={() =>
                                handleDownloadInvoice(order.id || order._id)
                              }
                              className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm hover:bg-blue-700 transition"
                            >
                              Download Invoice
                            </button>
                          )}
                          {!isFailed && (order.status.toLowerCase() === 'confirmed' || order.status.toLowerCase() === 'processing' || order.status.toLowerCase() === 'pending' || order.status.toLowerCase() === 'shipped') && (() => {
                            if (order.status.toLowerCase() === 'delivered') {
                              const orderDate = new Date(order.orderDate).getTime();
                              const daysSinceOrder = Math.floor((Date.now() - orderDate) / (1000 * 60 * 60 * 24));
                              if (daysSinceOrder > 8) return null;
                            }
                            return (
                              <button
                                onClick={() => handleCancelOrder(order.id || order._id)}
                                className="bg-red-800 text-white px-4 py-2 rounded-md text-sm hover:bg-red-900 transition-all duration-200 font-medium"
                              >
                                Cancel Order
                              </button>
                            );
                          })()}
                          {canReturn(order) ? (
                            <button
                              onClick={() => handleReturnRequest(order.id || order._id)}
                              className="bg-red-600 text-white px-4 py-2 rounded-md text-sm hover:bg-red-700 transition"
                            >
                              Return Item
                            </button>
                          ) : order.status.toLowerCase() === 'delivered' ? (
                            <span className="text-xs text-gray-500 px-3 py-2 bg-gray-100 rounded-md">
                              Return period expired
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    {isFailed && (
                      <div className="mb-6 p-4 sm:p-5 bg-gradient-to-r from-red-50 via-rose-50 to-red-50 border border-red-200 rounded-xl shadow-xs">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                          <div className="flex items-start gap-3.5">
                            <div className="p-2.5 bg-red-100 rounded-xl text-red-600 shrink-0 mt-0.5">
                              <AlertTriangle className="w-5 h-5" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="text-base font-bold text-red-900">
                                  Payment Failed / Incomplete
                                </h4>
                                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-red-200/90 text-red-800">
                                  Action Required
                                </span>
                              </div>
                              <p className="text-sm text-red-800 mt-1">
                                <span className="font-semibold text-red-900">Failure Reason:</span> {getPaymentFailureReason(order)}
                              </p>
                              <p className="text-xs text-red-600/90 mt-1">
                                If money was debited from your bank or account, it will be automatically refunded within 3-5 business days. You can safely retry paying online now to complete and confirm your order.
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handlePayOnline(order)}
                            disabled={payingOrderId === (order.id || order._id)}
                            className="w-full sm:w-auto shrink-0 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2 shadow-sm hover:shadow disabled:opacity-50 cursor-pointer"
                          >
                            {payingOrderId === (order.id || order._id) ? (
                              <>
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                <span>Processing...</span>
                              </>
                            ) : (
                              <>
                                <CreditCard className="w-4 h-4" />
                                <span>Retry Payment Online</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                    {order.items.map((item: OrderItem, itemIndex: number) => (
                      <div key={`${order.id || order._id}-${item._id}-${itemIndex}`} className="border border-gray-200 rounded-lg p-4 mb-4">
                        <div className="flex flex-col lg:flex-row gap-6 mb-6">
                          <div className="flex-1">
                            <div className="flex gap-4">
                              <Image
                                src={getOptimizedImageUrl(item.productImage?.[0] || item.productDetails?.productImages?.[0], '400') || "/placeholder-category.svg"}
                                alt={item.name || item.productDetails?.name ? `${item.name || item.productDetails?.name} - Ordered Item` : "Ordered Industrial Product"}
                                title={item.name || item.productDetails?.name ? `${item.name || item.productDetails?.name} - Ordered Item` : "Ordered Industrial Product"}
                                width={280}
                                height={280}
                                className="object-cover rounded-md shadow-sm"
                              />
                              <div className="flex-1">
                                <h3 className="text-lg font-semibold text-gray-800 mb-1">
                                  {item.name || item.productDetails?.name || "Product Name"}
                                </h3>
                                <h4 className="text-base font-medium text-gray-700 mb-2">
                                  {item.sellerDetails?.brand?.name || item.sellerEmail || "Seller"}
                                </h4>
                                <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                                  Description: {item.productDetails?.description || "No description available"}
                                </p>

                                {item.color && (
                                  <div className="mb-2">
                                    <span className="text-sm text-gray-600">Color:</span>
                                    <div className="mt-1">
                                      <span className="ml-2 text-sm">{item.color}</span>
                                    </div>
                                  </div>
                                )}

                                {item.size && (
                                  <div className="mb-2">
                                    <span className="text-sm text-gray-600">Size: {item.size}</span>
                                  </div>
                                )}

                                <div className="text-sm text-gray-700">
                                  Qty: {item.quantity} | Price: ₹{formatPrice(item.price)} | Shipping: FREE
                                </div>
                              </div>
                            </div>

                            <div className="mt-4 p-3.5 bg-gray-50 rounded-lg border border-gray-200/80">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                                <p className="text-gray-600">
                                  <span className="font-medium text-gray-700">Payment Method:</span>
                                  <span className={`font-semibold ml-1.5 ${order.paymentMethod === 'cod' ? 'text-amber-700' :
                                    order.paymentMethod === 'hdfc' ? 'text-blue-600' : 'text-gray-700'
                                    }`}>
                                    {order.paymentMethod === 'cod' ? 'Cash on Delivery' :
                                      order.paymentMethod === 'hdfc' ? 'Online Payment' :
                                        order.paymentMethod}
                                  </span>
                                </p>

                                <p className="text-gray-600 flex items-center">
                                  <span className="font-medium text-gray-700">Payment Status:</span>
                                  <span className={`font-semibold ml-1.5 px-2 py-0.5 rounded text-xs inline-flex items-center gap-1 ${
                                    isFailed
                                      ? 'bg-red-100 text-red-700 font-bold border border-red-200'
                                      : order.adminPaymentStatus === 'received' || (order.paymentMethod === 'cod' && order.status.toLowerCase() === 'delivered')
                                      ? 'bg-green-100 text-green-700 border border-green-200'
                                      : order.adminPaymentStatus === 'refunded'
                                      ? 'bg-blue-100 text-blue-700 border border-blue-200'
                                      : 'bg-yellow-100 text-yellow-800 border border-yellow-200'
                                  }`}>
                                    {isFailed ? (
                                      <>
                                        <AlertCircle className="w-3.5 h-3.5" />
                                        Failed
                                      </>
                                    ) : order.adminPaymentStatus === 'received' || (order.paymentMethod === 'cod' && order.status.toLowerCase() === 'delivered') ? (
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

                                <p className="text-gray-600 col-span-1 sm:col-span-2">
                                  <span className="font-medium text-gray-700">Transaction ID:</span>
                                  <span className={`ml-1.5 font-mono ${(order.paymentMethod === 'cod' && order.status.toLowerCase() === 'delivered') ? 'text-green-600 font-bold' :
                                    order.paymentMethod === 'cod' ? 'text-amber-700 font-medium' : isFailed ? 'text-red-600 font-medium' : 'text-gray-700'
                                    }`}>
                                    {(order.paymentMethod === 'cod' && order.status.toLowerCase() === 'delivered') ? 'COD-DELIVERED' :
                                      (order.transactionId || order.gatewayOrderId || (order.paymentMethod === 'cod' ? 'Pending' : (isFailed ? 'Failed (No Txn ID)' : 'N/A')))}
                                  </span>
                                </p>

                                {isFailed && (
                                  <div className="col-span-1 sm:col-span-2 mt-1 p-2.5 bg-red-50/90 rounded border border-red-200 text-xs text-red-700">
                                    <span className="font-bold text-red-800">Failure Reason:</span> {getPaymentFailureReason(order)}
                                  </div>
                                )}
                              </div>
                            </div>

                              {order.status.toLowerCase() === 'shipped' && !order.manualShippingDetails && !order.shiprocketOrderId && (
                                <div className="mt-3 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                                  <p className="text-sm text-orange-800">
                                    <span className="font-medium">Status:</span> Your order has been shipped and tracking details will appear here shortly.
                                  </p>
                                </div>
                              )}

                              {(order.manualShippingDetails || order.shiprocketOrderId) && (
                                <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                  <h4 className="text-sm font-semibold text-blue-800 mb-2">Tracking Information</h4>
                                  <div className="space-y-1 text-sm">
                                    {order.manualShippingDetails ? (
                                      <>
                                        <p className="text-gray-700">
                                          <span className="font-medium">Courier:</span> {order.manualShippingDetails.courierName}
                                        </p>
                                        <p className="text-gray-700">
                                          <span className="font-medium">AWB Number:</span> {order.manualShippingDetails.awbNumber}
                                        </p>
                                        <div className="flex gap-2 mt-2">
                                          {order.manualShippingDetails.trackingLink && (
                                            <a
                                              href={order.manualShippingDetails.trackingLink}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="text-xs bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700"
                                            >
                                              🔗 Track External
                                            </a>
                                          )}
                                          <button
                                            onClick={() => window.open(`/track/${order.manualShippingDetails?.awbNumber || order.id}`, '_blank')}
                                            className="text-xs bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700"
                                          >
                                            📦 Live Tracking
                                          </button>
                                        </div>
                                        <p className="text-gray-600 text-xs">
                                          Shipped on: {formatDate(order.manualShippingDetails.shippedDate)}
                                        </p>
                                      </>
                                    ) : (
                                      <>
                                        <p className="text-gray-700">
                                          <span className="font-medium">Courier:</span> {order.courierName || 'Shiprocket'}
                                        </p>
                                        {order.awbNumber && (
                                          <p className="text-gray-700">
                                            <span className="font-medium">AWB Number:</span> {order.awbNumber}
                                          </p>
                                        )}
                                        <p className="text-gray-700">
                                          <span className="font-medium">Order ID:</span> {order.shiprocketOrderId}
                                        </p>
                                        {order.shiprocketShipmentId && (
                                          <p className="text-gray-700">
                                            <span className="font-medium">Shipment ID:</span> {order.shiprocketShipmentId}
                                          </p>
                                        )}
                                        {order.awbNumber ? (
                                          <div className="flex gap-2 mt-2">
                                            <a
                                              href={`https://shiprocket.co/tracking/${order.awbNumber}`}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="text-xs bg-orange-600 text-white px-3 py-1 rounded hover:bg-orange-700"
                                            >
                                              🚀 Shiprocket Track
                                            </a>
                                            <button
                                              onClick={() => window.open(`/track/${order.awbNumber}`, '_blank')}
                                              className="text-xs bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700"
                                            >
                                              📦 Live Tracking
                                            </button>
                                          </div>
                                        ) : (
                                          <p className="text-gray-500 text-xs mt-2">Tracking number will appear here once the courier picks up your order.</p>
                                        )}
                                      </>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>

                          <div className="lg:w-80">
                            <div className="bg-gray-50 p-4 rounded-lg">
                              <h4 className="text-lg font-semibold mb-3">Price Details</h4>
                              <div className="space-y-2 text-sm">
                                <div className="flex justify-between items-center">
                                  <span className="text-gray-600">Original Price ({order.items.length} items)</span>
                                  <span className="font-medium">₹{formatPrice(order.originalAmount || order.totalAmount || 0)}</span>
                                </div>

                                {order.discount > 0 && (
                                  <div className="flex justify-between items-center text-green-600">
                                    <span>Discount</span>
                                    <span>-₹{formatPrice(order.discount)}</span>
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
                                    <span className="text-gray-600">CGST ({((order.cgst || 0) / ((order.totalAmount || 1) / 100) * 2).toFixed(1)}%)</span>
                                    <span>₹{formatPrice(order.cgst || 0)}</span>
                                  </div>
                                )}

                                {(order.sgst || 0) > 0 && (
                                  <div className="flex justify-between items-center">
                                    <span className="text-gray-600">SGST ({((order.sgst || 0) / ((order.totalAmount || 1) / 100) * 2).toFixed(1)}%)</span>
                                    <span>₹{formatPrice(order.sgst || 0)}</span>
                                  </div>
                                )}

                                {(order.igst || 0) > 0 && (
                                  <div className="flex justify-between items-center">
                                    <span className="text-gray-600">IGST ({((order.igst || 0) / ((order.totalAmount || 1) / 100)).toFixed(1)}%)</span>
                                    <span>₹{formatPrice(order.igst || 0)}</span>
                                  </div>
                                )}

                                <div className="flex justify-between items-center font-bold text-lg border-t-2 border-gray-300 pt-3 mt-3 bg-blue-50 px-3 py-2 rounded">
                                  <span>Final Amount Payable</span>
                                  <span className="text-blue-600">₹{formatPrice((order.totalAmount || 0) + (order.shippingCost || 0) + (order.cgst || 0) + (order.sgst || 0) + (order.igst || 0))}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {order.status.toLowerCase() === 'delivered' && (
                          <div className="border-t border-gray-200 pt-4">
                            <div className="mb-4">
                              <h5 className="text-lg font-medium mb-2">Rate this Product</h5>
                              <div className="flex space-x-1">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button
                                    key={`${order.id || order._id}-${item.productId}-${itemIndex}-star-${star}`}
                                    onClick={() => handleRatingChange(item, star)}
                                    className={`text-2xl ${item?.rating >= star ? "text-yellow-400" : "text-gray-300"
                                      } hover:text-yellow-400 transition-colors`}
                                  >
                                    ★
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div>
                              <h5 className="text-lg font-medium mb-2">Write a Review</h5>
                              <textarea
                                placeholder="Your review"
                                rows={4}
                                className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                value={item.review || ""}
                                onChange={(e) => {
                                  item.review = e.target.value;
                                  setOrders([...orders]);
                                }}
                              />

                              <div className="mt-4">
                                <input
                                  type="file"
                                  onChange={handleMediaUpload}
                                  accept="image/*,video/*"
                                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                                />

                                {media.length > 0 && (
                                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
                                    {media.map((mediaItem, index) => (
                                      <div
                                        key={`media-${order.id || order._id}-${item._id}-${index}`}
                                        className="relative border rounded-md shadow overflow-hidden group"
                                      >
                                        {mediaItem.type === "image" ? (
                                          <Image
                                            src={getOptimizedImageUrl(mediaItem.url, '400') || mediaItem.url}
                                            alt="Uploaded review photo preview"
                                            title="Uploaded review photo preview"
                                            width={200}
                                            height={200}
                                            className="w-full h-32 object-cover"
                                          />
                                        ) : (
                                          <video
                                            src={mediaItem.url}
                                            controls
                                            className="w-full h-32 object-cover"
                                          />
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
                                onClick={() =>
                                  handleReviewSubmit(
                                    item.productId,
                                    order.id || order._id,
                                    item.rating || 5,
                                    item.review || ""
                                  )
                                }
                                className="mt-3 px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors font-medium"
                              >
                                Submit Review
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                );
              })
            )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderHistory;
