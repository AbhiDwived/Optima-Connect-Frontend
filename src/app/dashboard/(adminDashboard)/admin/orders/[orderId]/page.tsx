"use client";

import React, { useEffect, useState } from "react";
import Axios from "axios";
import { useParams } from "next/navigation"; 
import Loading from "@/app/components/ui/Loading";
import Image from "next/image";
import WithAuth from "@/app/lib/utils/withAuth";
import { RootState } from "@/app/lib/redux/store";
import { useAppSelector } from "@/app/lib/redux/hook";
import InvoiceSkeleton from "@/app/dashboard/(sellerDashboard)/seller/components/skeletons/InvoiceSkeleton";
import TrackingStatus from "@/app/dashboard/(sellerDashboard)/seller/components/TrackingStatus";
import OrderTrackingModal from "@/app/dashboard/(sellerDashboard)/seller/components/OrderTrackingModal";
import ManualRefundModal, { getItemFinancials } from "../ManualRefundModal";
import { formatDate } from "@/lib/utils/date";
import toast from "@/app/lib/toast";
import Link from "next/link";
import {
  isOrderPartiallyRefunded,
  isOrderFullyRefunded,
  getOrderFinancialSummary,
} from "../orderFinancials";

interface ShippingDetails {
  fullName: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  district?: string;
  state?: string;
  pincode?: string;
  postalCode?: string;
  country?: string;
  deliveryNote?: string;
  companyName?: string;
  gstin?: string;
  pan?: string;
}

interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  productImages: string[];
}

interface OrderItem {
  productId: string;
  quantity: number;
  price: number;
  sellerEmail: string;
  sellerName: string;
  productImage: string[];
  name: string;
  product?: Product | null;
}

interface Order {
  id?: string;
  _id?: string;
  shippingDetails: ShippingDetails;
  orderDate: string;
  grandTotal: number;
  status: "Pending" | "Processing" | "Confirmed" | "Shipped" | "Picked Up" | "Delivered" | "Canceled" | "Return Requested" | "Partially Fulfilled" | "Partially Delivered";
  items: OrderItem[];
  totalAmount: number;
  shippingCost: number;
  totalPrice: number;
  taxAmount?: number;
  taxType?: "INTRASTATE" | "INTERSTATE";
  cgst?: number;
  sgst?: number;
  igst?: number;
  gstRate?: number;
  deliveryNote: string;
  discountApplied: number;
  isFirstOrderDiscountUsed: boolean;
  awbNumber?: string;
  courierName?: string;
  shiprocketOrderId?: number;
  shiprocketShipmentId?: number;
  manualShippingDetails?: {
    courierName?: string;
    awbNumber?: string;
    trackingLink?: string;
    shippedDate?: string;
  };
  adminPaymentStatus?: string;
  refundDetails?: {
    amount: number;
    method: "ORIGINAL_PAYMENT" | "MANUAL" | string;
    processedAt?: string;
    transactionId?: string;
    isPartial?: boolean;
    items?: any[];
    reason?: string;
  };
}

const OrderDetails: React.FC = () => {
  const params = useParams();
  const orderId = params.orderId as string;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [showTracking, setShowTracking] = useState<boolean>(false);
  const [downloadingLabel, setDownloadingLabel] = useState<boolean>(false);
  const [downloadingInvoice, setDownloadingInvoice] = useState<boolean>(false);

  // Manual NEFT Refund Modal State
  const [showRefundModal, setShowRefundModal] = useState<boolean>(false);

  const authUser = useAppSelector((state: RootState) => state.auth.user);
  const isInitialized = useAppSelector((state: RootState) => state.auth.isInitialized);

  useEffect(() => {
    if (!isInitialized) return;
    if (!authUser || authUser.role !== "admin") {
      setError("Unauthorized access.");
      setLoading(false);
      return;
    }
    if (!orderId) {
      setError("Order ID is not available.");
      setLoading(false);
      return;
    }
    fetchOrderDetails(orderId);
  }, [orderId, isInitialized, authUser]);

  const fetchOrderDetails = async (orderId: string) => {
    try {
      setLoading(true);
      setError(null);

      const response = await Axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout/${orderId}`,
        {
          withCredentials: true,
        }
      );

      const orderData: Order = response.data.data;

      const updatedItems = await Promise.all(
        orderData.items.map(async (item) => {
          try {
            const productRes = await Axios.get(
              `${process.env.NEXT_PUBLIC_API_URL}/product/${item.productId}`
            );
            return { ...item, product: productRes.data.data };
          } catch {
            return { ...item, product: null };
          }
        })
      );

      setOrder({ ...orderData, items: updatedItems });
      setLoading(false);
    } catch (err) {
      setError("Failed to fetch order details. Please try again.");
      setLoading(false);
    }
  };

  const downloadPlatformLabel = async () => {
    const targetId = order?.id || order?._id || orderId;
    if (!targetId) return;
    setDownloadingLabel(true);
    const loadingToastId = toast.loading("Generating A4 Shipping Label PDF...");

    try {
      const response = await Axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout/shipping-label-pdf/${targetId}`,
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
      let filename = `OptimaConnect-Shipping-Label-A4-${targetId.slice(-6)}.pdf`;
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

      toast.update(loadingToastId, {
        render: "✅ Official A4 Shipping Label downloaded!",
        type: "success",
        isLoading: false,
        autoClose: 3000,
      });
    } catch (err: any) {
      try {
        const htmlRes = await Axios.get(
          `${process.env.NEXT_PUBLIC_API_URL}/checkout/shipping-label-html/${targetId}`,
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

            toast.update(loadingToastId, {
              render: "✅ A4 Shipping label opened for printing!",
              type: "success",
              isLoading: false,
              autoClose: 3000,
            });
            return;
          }
        }
      } catch (fallbackErr) {
        // Fallback failed
      }

      toast.update(loadingToastId, {
        render: err?.message || "❌ Failed to download shipping label.",
        type: "error",
        isLoading: false,
        autoClose: 4000,
      });
    } finally {
      setDownloadingLabel(false);
    }
  };

  const downloadInvoice = async () => {
    const targetId = order?.id || order?._id || orderId;
    if (!targetId) return;

    if (
      (order?.status?.toLowerCase() === "canceled" ||
        order?.status?.toLowerCase() === "cancelled") &&
      !isOrderPartiallyRefunded(order)
    ) {
      toast.error("Tax invoice is not available for canceled orders.");
      return;
    }

    setDownloadingInvoice(true);
    const loadingToastId = toast.loading("Generating Tax Invoice PDF...");

    try {
      const response = await Axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout/invoice-pdf/${targetId}`,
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
      let filename = `invoice-${targetId.slice(-6)}.pdf`;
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

      toast.update(loadingToastId, {
        render: "✅ Tax Invoice PDF downloaded successfully!",
        type: "success",
        isLoading: false,
        autoClose: 3000,
      });
    } catch (err: any) {
      try {
        const htmlRes = await Axios.get(
          `${process.env.NEXT_PUBLIC_API_URL}/checkout/invoice-html/${targetId}`,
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

          toast.update(loadingToastId, {
            render: "✅ Tax Invoice opened in A4 view!",
            type: "success",
            isLoading: false,
            autoClose: 3000,
          });
          return;
        }
      } catch (fallbackErr) {
        // Fallback failed
      }

      toast.update(loadingToastId, {
        render: err?.message || "❌ Failed to download tax invoice PDF.",
        type: "error",
        isLoading: false,
        autoClose: 4000,
      });
    } finally {
      setDownloadingInvoice(false);
    }
  };

  const openRefundModal = () => {
    setShowRefundModal(true);
  };

  if (loading) return <InvoiceSkeleton></InvoiceSkeleton>;

  if (error)
    return <div className="text-center text-red-500 mt-6">{error}</div>;

  return (
    <div className="w-full p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
        <div>
          <Link
            href="/dashboard/admin/orders"
            className="text-xs text-blue-600 hover:underline mb-1 inline-block"
          >
            ← Back to All Orders
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">
            Order Details
          </h1>
        </div>

        {order && (
          <div className="flex flex-wrap gap-2.5 items-center">
            <button
              onClick={downloadPlatformLabel}
              disabled={downloadingLabel}
              className="px-4 py-2 bg-amber-600 text-white rounded-md hover:bg-amber-700 transition flex items-center gap-1.5 font-medium text-xs sm:text-sm disabled:opacity-50 shadow-sm"
              title="Download official A4 package shipping label"
            >
              🏷️ {downloadingLabel ? "Generating Label..." : "Download Label (A4 Size)"}
            </button>

            {((order.status?.toLowerCase() !== "canceled" &&
              order.status?.toLowerCase() !== "cancelled") ||
              isOrderPartiallyRefunded(order)) && (
                <button
                  onClick={downloadInvoice}
                  disabled={downloadingInvoice}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition flex items-center gap-1.5 text-xs sm:text-sm font-medium disabled:opacity-50 shadow-sm"
                  title="Download GST compliant Tax Invoice"
                >
                  🧾 {downloadingInvoice ? "Generating..." : "Tax Invoice"}
                </button>
              )}

            {isOrderFullyRefunded(order) ? (
              <span className="px-3 py-1.5 bg-purple-100 text-purple-800 border border-purple-300 rounded-md text-xs sm:text-sm font-semibold flex items-center gap-1">
                ↩ Fully Refunded (NEFT)
              </span>
            ) : isOrderPartiallyRefunded(order) ? (
              <button
                onClick={openRefundModal}
                className="px-4 py-2 bg-amber-600 text-white rounded-md hover:bg-amber-700 transition flex items-center gap-1.5 text-xs sm:text-sm font-medium shadow-sm"
                title="Refund remaining items via NEFT"
              >
                💸 Refund Remaining Items (NEFT)
              </button>
            ) : (
              <button
                onClick={openRefundModal}
                className="px-4 py-2 bg-rose-600 text-white rounded-md hover:bg-rose-700 transition flex items-center gap-1.5 text-xs sm:text-sm font-medium shadow-sm"
                title="Refund order via NEFT / Manual DB update"
              >
                💸 Refund (NEFT)
              </button>
            )}
          </div>
        )}
      </div>

      {order && (
        <div>
          {((order.adminPaymentStatus || "").toLowerCase() === "refunded" ||
            (order.adminPaymentStatus || "").toLowerCase() === "partially_refunded" ||
            (order.adminPaymentStatus || "").toLowerCase() === "refund_pending" ||
            (order.adminPaymentStatus || "").toLowerCase() === "refund_pending_seller" ||
            !!order.refundDetails) && (
            <div className={`mb-6 p-4 rounded-xl shadow-xs ${
              isOrderPartiallyRefunded(order) ? "bg-amber-50 border border-amber-300" : "bg-yellow-50 border border-yellow-300"
            }`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-lg shrink-0 ${
                    isOrderPartiallyRefunded(order) ? "bg-amber-100 text-amber-800" : "bg-yellow-100 text-yellow-800"
                  }`}>
                    ↩
                  </div>
                  <div>
                    <h3 className={`text-base font-bold flex items-center gap-2 ${
                      isOrderPartiallyRefunded(order) ? "text-amber-950" : "text-yellow-950"
                    }`}>
                      {isOrderPartiallyRefunded(order)
                        ? "Partial Refund (NEFT)"
                        : (order.adminPaymentStatus || "").toLowerCase() === "refunded"
                        ? "Refund Completed"
                        : (order.adminPaymentStatus || "").toLowerCase() === "refund_pending_seller"
                        ? "Refund Pending (Awaiting Seller)"
                        : "Refund Pending"}
                      <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                        isOrderPartiallyRefunded(order)
                          ? "bg-amber-200 text-amber-900 border-amber-300"
                          : "bg-yellow-200 text-yellow-900 border-yellow-300"
                      }`}>
                        {order.refundDetails?.method === "MANUAL" ? "NEFT / Bank Transfer" : "Online Gateway"}
                      </span>
                    </h3>
                    <p className={`text-xs mt-0.5 ${
                      isOrderPartiallyRefunded(order) ? "text-amber-850 text-gray-700" : "text-yellow-800"
                    }`}>
                      {isOrderPartiallyRefunded(order)
                        ? "A partial refund has been recorded via NEFT for selected items. The remaining items in this order are active."
                        : (order.adminPaymentStatus || "").toLowerCase() === "refunded"
                        ? "This order has been processed for refund and recorded in the platform system."
                        : (order.adminPaymentStatus || "").toLowerCase() === "refund_pending_seller"
                        ? "This order cancellation refund is currently awaiting seller review before admin disbursement."
                        : "This order refund is pending admin approval and processing."}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-yellow-950">
                  <div>
                    <span className="text-yellow-800 block text-[11px] font-medium uppercase">Refund Amount</span>
                    <span className="text-base font-bold text-yellow-900">
                      ₹{getOrderFinancialSummary(order).refundAmount.toFixed(2)}
                    </span>
                  </div>
                  {order.refundDetails?.transactionId && (
                    <div>
                      <span className="text-yellow-800 block text-[11px] font-medium uppercase">Reference / Txn ID</span>
                      <span className="font-mono bg-white px-2 py-0.5 rounded border border-yellow-300 font-semibold text-yellow-900">
                        {order.refundDetails.transactionId}
                      </span>
                    </div>
                  )}
                  {order.refundDetails?.processedAt && (
                    <div>
                      <span className="text-yellow-800 block text-[11px] font-medium uppercase">Processed On</span>
                      <span className="font-medium text-yellow-900">
                        {new Date(order.refundDetails.processedAt).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="mb-6 border-b pb-4">
            <h2 className="text-2xl font-semibold text-gray-800 mb-4">
              Shipping Details
            </h2>
            <div className="space-y-3 text-lg text-gray-700">
              <p>
                <strong>Name:</strong> {order.shippingDetails.fullName}
              </p>
              {order.shippingDetails.companyName && (
                <p>
                  <strong>Company:</strong> {order.shippingDetails.companyName}
                </p>
              )}
              {order.shippingDetails.gstin && (
                <p>
                  <strong>GSTIN:</strong> {order.shippingDetails.gstin}
                </p>
              )}
              {order.shippingDetails.email && (
                <p>
                  <strong>Email:</strong> {order.shippingDetails.email}
                </p>
              )}
              {order.shippingDetails.phone && (
                <p>
                  <strong>Phone:</strong> {order.shippingDetails.phone}
                </p>
              )}
              {order.shippingDetails.address && (
                <p>
                  <strong>Address:</strong> {order.shippingDetails.address}
                </p>
              )}
              {order.shippingDetails.city && (
                <p>
                  <strong>City:</strong> {order.shippingDetails.city}
                </p>
              )}
              {order.shippingDetails.district && (
                <p>
                  <strong>District:</strong> {order.shippingDetails.district}
                </p>
              )}
              {order.shippingDetails.state && (
                <p>
                  <strong>State:</strong> {order.shippingDetails.state}
                </p>
              )}
              {(order.shippingDetails.pincode || (order.shippingDetails as any).postalCode || order.shippingDetails.address?.match(/\b\d{6}\b/)?.[0]) && (
                <p>
                  <strong>Pincode:</strong> {order.shippingDetails.pincode || (order.shippingDetails as any).postalCode || order.shippingDetails.address?.match(/\b\d{6}\b/)?.[0]}
                </p>
              )}
              {order.shippingDetails.country && (
                <p>
                  <strong>Country:</strong> {order.shippingDetails.country}
                </p>
              )}
              {order.shippingDetails.deliveryNote && (
                <p>
                  <strong>Delivery Note:</strong>{" "}
                  {order.shippingDetails.deliveryNote}
                </p>
              )}
            </div>
          </div>

          <div className="mb-6 border-b pb-4 flex flex-col md:flex-row justify-between items-start md:items-center">
            <div className="flex flex-col">
              <h2 className="text-xl font-semibold text-gray-800 mb-2">
                Order Summary
              </h2>
              <p>
                <strong>Order ID:</strong> {(order.id || order._id || orderId)?.slice(-6) || "N/A"}
              </p>
              <p>
                <strong>Order Date:</strong>{" "}
                {order.orderDate ? formatDate(order.orderDate) : "N/A"}
              </p>
              <div className="flex items-center gap-2 flex-wrap my-1">
                <strong>Status:</strong>
                {(() => {
                  const partiallyRefunded = isOrderPartiallyRefunded(order);
                  const effectiveStatus =
                    partiallyRefunded &&
                    (order.status === "Canceled" ||
                      order.status?.toLowerCase() === "cancelled")
                      ? "Partially Fulfilled"
                      : order.status;

                  return (
                    <>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          isOrderFullyRefunded(order)
                            ? "bg-purple-100 text-purple-700 border border-purple-200"
                            : (order.adminPaymentStatus || "").toLowerCase() === "refund_pending" ||
                              (order.adminPaymentStatus || "").toLowerCase() === "refund_pending_seller"
                            ? "bg-amber-100 text-amber-800 border border-amber-300"
                            : effectiveStatus === "Partially Fulfilled"
                            ? "bg-amber-100 text-amber-700 border border-amber-300"
                            : effectiveStatus === "Canceled"
                            ? "bg-red-100 text-red-700"
                            : effectiveStatus === "Delivered"
                            ? "bg-green-100 text-green-700"
                            : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {isOrderFullyRefunded(order)
                          ? "Refunded"
                          : (order.adminPaymentStatus || "").toLowerCase() === "refund_pending"
                          ? "Refund Pending"
                          : (order.adminPaymentStatus || "").toLowerCase() === "refund_pending_seller"
                          ? "Awaiting Seller Review"
                          : effectiveStatus}
                      </span>
                      {partiallyRefunded && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-300">
                          Partially Refunded (NEFT)
                        </span>
                      )}
                    </>
                  );
                })()}
                {(isOrderFullyRefunded(order) || isOrderPartiallyRefunded(order)) && (
                  <span className="text-xs font-medium text-purple-700">
                    (₹{getOrderFinancialSummary(order).refundAmount.toFixed(2)} refunded via {order.refundDetails?.method === "MANUAL" ? "NEFT" : "Online"})
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 mt-1">
                <TrackingStatus
                  status={order.status}
                  awbNumber={order.manualShippingDetails?.awbNumber || order.awbNumber}
                  onTrack={() => setShowTracking(true)}
                />
              </div>
              {(order.awbNumber || order.manualShippingDetails?.awbNumber || order.courierName || order.manualShippingDetails?.courierName) && (
                <p className="text-sm text-gray-600">
                  <strong>Courier:</strong> {order.manualShippingDetails?.courierName || order.courierName || "N/A"}
                  {(order.manualShippingDetails?.awbNumber || order.awbNumber) && (
                    <> · <strong>AWB:</strong> {order.manualShippingDetails?.awbNumber || order.awbNumber}</>
                  )}
                </p>
              )}
            </div>
            <div className="flex flex-col justify-center items-center md:items-end mt-4 md:mt-0 space-y-2">
              <p className="text-lg text-gray-600">
                <strong>Price:</strong> ₹{(order.totalAmount ?? 0).toFixed(2)}
              </p>
              {(order.shippingCost ?? 0) > 0 && (
                <p className="text-lg text-gray-600">
                  <strong>Shipping Cost:</strong> ₹{(order.shippingCost ?? 0).toFixed(2)}
                </p>
              )}
              {(order.taxAmount ?? 0) > 0 && (
                <div className="text-right">
                  <p className="text-lg text-gray-600">
                    <strong>Tax{order.gstRate ? ` (GST @ ${order.gstRate}%)` : ''}:</strong> ₹{(order.taxAmount ?? 0).toFixed(2)}
                  </p>
                  {order.taxType === "INTRASTATE" ? (
                    <>
                      <p className="text-sm text-gray-500">
                        CGST ({((order.gstRate ?? 0) / 2).toFixed(1)}%): ₹{(order.cgst ?? 0).toFixed(2)}
                      </p>
                      <p className="text-sm text-gray-500">
                        SGST ({((order.gstRate ?? 0) / 2).toFixed(1)}%): ₹{(order.sgst ?? 0).toFixed(2)}
                      </p>
                    </>
                  ) : (order.igst ?? 0) > 0 ? (
                    <p className="text-sm text-gray-500">
                      IGST ({order.gstRate ?? 0}%): ₹{(order.igst ?? 0).toFixed(2)}
                    </p>
                  ) : null}
                </div>
              )}
              {(() => {
                const fin = getOrderFinancialSummary(order);
                if (fin.hasRefund) {
                  return (
                    <div className="pt-2 border-t border-gray-200 w-full text-right space-y-1.5">
                      <p className="text-base text-gray-700">
                        <strong>Gross Order Total:</strong> ₹{fin.grossTotal.toFixed(2)}
                      </p>
                      <p className="text-base font-semibold text-rose-600 flex items-center justify-end gap-2 flex-wrap">
                        <span><strong>Refund Deducted:</strong> - ₹{fin.refundAmount.toFixed(2)}</span>
                        <span className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
                          {fin.isFullyRefunded ? "Full Refund" : "Partial Refund"}
                        </span>
                      </p>
                      <div className="pt-2 border-t-2 border-gray-300">
                        <p className="text-2xl font-extrabold text-gray-900">
                          <strong>Final Net Amount:</strong>{" "}
                          <span className={fin.netFinalAmount === 0 ? "text-purple-700" : "text-emerald-700"}>
                            ₹{fin.netFinalAmount.toFixed(2)}
                          </span>
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {fin.netFinalAmount === 0
                            ? "(Order fully settled / ₹0.00 retained)"
                            : `(Net retained amount after ₹${fin.refundAmount.toFixed(2)} refund)`}
                        </p>
                      </div>
                    </div>
                  );
                }

                return (
                  <p className="text-xl font-bold text-gray-900">
                    <strong>Total Amount:</strong> ₹{(order.grandTotal ?? order.totalPrice ?? 0).toFixed(2)}
                  </p>
                );
              })()}
            </div>
          </div>

          {((order.adminPaymentStatus || "").toLowerCase() === "refunded" ||
            (order.adminPaymentStatus || "").toLowerCase() === "partially_refunded" ||
            order.refundDetails) && (
            <div className="mb-6 p-4 rounded-xl bg-purple-50 border border-purple-200 shadow-xs">
              <div className="flex items-center justify-between flex-wrap gap-2 mb-3 pb-2 border-b border-purple-200">
                <div className="flex items-center gap-2">
                  <span className="text-lg">↩</span>
                  <h3 className="font-bold text-purple-900 text-sm sm:text-base">
                    {isOrderPartiallyRefunded(order) ? "Partial Refund Information" : "Refund Information"}
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                      isOrderPartiallyRefunded(order)
                        ? "bg-amber-100 text-amber-800 border border-amber-300"
                        : "bg-purple-200 text-purple-800"
                    }`}
                  >
                    {isOrderFullyRefunded(order)
                      ? "Full Refund Completed"
                      : isOrderPartiallyRefunded(order)
                      ? "Partial Refund Processed"
                      : "Pending"}
                  </span>
                </div>
                <Link
                  href="/dashboard/admin/return"
                  className="text-xs font-semibold text-purple-700 hover:text-purple-900 hover:underline inline-flex items-center gap-1"
                >
                  Manage in Returns Dashboard →
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div className="bg-white p-3 rounded-lg border border-purple-100 shadow-2xs">
                  <span className="text-gray-500 block mb-0.5">Refunded Amount</span>
                  <span className="font-bold text-gray-900 text-base">
                    ₹{getOrderFinancialSummary(order).refundAmount.toFixed(2)}
                  </span>
                  <span className="text-[10px] text-gray-500 block mt-0.5">
                    {isOrderFullyRefunded(order)
                      ? `Full refund of ₹${getOrderFinancialSummary(order).grossTotal.toFixed(2)} total (Net Final: ₹0.00)`
                      : `of ₹${getOrderFinancialSummary(order).grossTotal.toFixed(2)} total (Net Final: ₹${getOrderFinancialSummary(order).netFinalAmount.toFixed(2)})`}
                  </span>
                </div>

                <div className="bg-white p-3 rounded-lg border border-purple-100 shadow-2xs">
                  <span className="text-gray-500 block mb-0.5">Refund Method</span>
                  <span className="font-semibold text-gray-800">
                    {order.refundDetails?.method === "MANUAL" ? "Manual Bank Transfer (NEFT)" : "Payment Gateway (Online)"}
                  </span>
                </div>

                <div className="bg-white p-3 rounded-lg border border-purple-100 shadow-2xs">
                  <span className="text-gray-500 block mb-0.5">Transaction ID / UTR</span>
                  <span className="font-mono text-gray-800 break-all">
                    {order.refundDetails?.transactionId || "N/A"}
                  </span>
                </div>

                <div className="bg-white p-3 rounded-lg border border-purple-100 shadow-2xs">
                  <span className="text-gray-500 block mb-0.5">Processed Date</span>
                  <span className="text-gray-800 font-medium">
                    {order.refundDetails?.processedAt ? formatDate(order.refundDetails.processedAt) : "N/A"}
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="mb-6">
            <h2 className="text-2xl font-semibold text-gray-800 mb-4">
              Items Ordered
            </h2>
            <ul className="space-y-4">
              {order.items.map((item, index) => {
                const itemKey = String((item as any).productId || (item as any)._id || index);
                const hasSpecificRefundList =
                  isOrderPartiallyRefunded(order) &&
                  Array.isArray(order.refundDetails?.items) &&
                  order.refundDetails.items.length > 0;

                const isItemRefunded = hasSpecificRefundList
                  ? order.refundDetails!.items!.some(
                      (it: any) => String(it.productId) === itemKey
                    )
                  : (item as any).isRefunded === true ||
                    (Array.isArray(order.refundDetails?.items) &&
                      order.refundDetails.items.some(
                        (it: any) => String(it.productId) === itemKey
                      ));
                const fin = getItemFinancials(item, order);
                const refundRecord = Array.isArray(order.refundDetails?.items)
                  ? order.refundDetails.items.find((it: any) => String(it.productId) === itemKey)
                  : null;
                const refundedAmount = Number(
                  refundRecord?.refundAmount ||
                  refundRecord?.totalWithTax ||
                  (item as any).refundAmount ||
                  fin.totalWithTax
                );

                return (
                  <li
                    key={index}
                    className={`flex flex-col md:flex-row items-center rounded-lg shadow-sm p-4 transition-all duration-300 ease-in-out border ${
                      isItemRefunded
                        ? "bg-rose-50/30 border-l-4 border-l-rose-500 border-rose-200"
                        : "bg-white border-l-4 border-l-emerald-500 border-gray-100 hover:shadow-md"
                    }`}
                  >
                    {item.productImage?.[0] ? (
                      <Image
                        src={item.productImage[0]}
                        alt={item.name}
                        width={120}
                        height={120}
                        className="object-cover rounded-md mr-4 shrink-0"
                        unoptimized
                      />
                    ) : (
                      <div className="w-24 h-24 bg-gray-200 flex items-center justify-center rounded-md mr-4 shrink-0 text-xs text-gray-400">
                        No Image
                      </div>
                    )}

                    <div className="flex flex-col justify-between space-y-2 flex-1 w-full mt-3 md:mt-0">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <h3 className="font-semibold text-lg text-gray-800">
                          {item.name || "Unknown Product"}
                        </h3>
                        {isItemRefunded ? (
                          <span className="px-2.5 py-1 text-xs font-bold bg-purple-100 text-purple-800 border border-purple-300 rounded-full inline-flex items-center gap-1 shadow-2xs">
                            <span>↩</span> Refunded via NEFT
                          </span>
                        ) : (item as any).itemStatus === "shipped" || (item as any).itemStatus === "delivered" ? (
                          <span className="px-2.5 py-1 text-xs font-bold bg-blue-100 text-blue-800 border border-blue-300 rounded-full inline-flex items-center gap-1 shadow-2xs">
                            <span>🚚</span> Dispatched {(item as any).itemAwbNumber ? `(AWB: ${(item as any).itemAwbNumber})` : ""}
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-300 rounded-full inline-flex items-center gap-1">
                            <span>⏳</span> Pending Dispatch
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-xs sm:text-sm text-gray-600 flex-wrap">
                        <p>
                          <strong>Unit Price:</strong> ₹{fin.unitPrice.toFixed(2)}
                        </p>
                        <p>
                          <strong>Quantity:</strong> {fin.quantity}
                        </p>
                        <p>
                          <strong>Base Price:</strong> ₹{fin.baseTotal.toFixed(2)}
                        </p>
                        {fin.taxAmount > 0 && (
                          <p className="text-blue-700 font-medium">
                            <strong>GST ({fin.gstRate}%):</strong> + ₹{fin.taxAmount.toFixed(2)}
                          </p>
                        )}
                        <p className="font-bold text-gray-900">
                          <strong>Total (Price + GST):</strong> ₹{fin.totalWithTax.toFixed(2)}
                        </p>
                      </div>
                      {isItemRefunded && (
                        <div className="text-xs text-rose-700 font-semibold bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-200 inline-flex items-center gap-2 flex-wrap">
                          <span>💸 <strong>Refunded via NEFT:</strong> ₹{refundedAmount.toFixed(2)}</span>
                          <span className="text-[11px] text-gray-600 font-normal">
                            (Base: ₹{fin.baseTotal.toFixed(2)} + GST: ₹{fin.taxAmount.toFixed(2)})
                          </span>
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}

      {order && (
        <OrderTrackingModal
          isOpen={showTracking}
          onClose={() => setShowTracking(false)}
          orderId={order.id || order._id || orderId}
          awbNumber={order.manualShippingDetails?.awbNumber || order.awbNumber}
          courierName={order.manualShippingDetails?.courierName || order.courierName}
          trackingLink={order.manualShippingDetails?.trackingLink || (order as any)?.trackingUrl}
        />
      )}

      {/* Manual NEFT Refund Modal */}
      <ManualRefundModal
        isOpen={showRefundModal}
        onClose={() => setShowRefundModal(false)}
        order={order}
        onSuccess={() => fetchOrderDetails(orderId)}
      />
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <OrderDetails />
    </WithAuth>
  );
}
