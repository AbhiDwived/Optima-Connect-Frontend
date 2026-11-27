"use client";

import React, { useEffect, useRef, useState } from "react";
import Axios from "axios";
import { useParams, useRouter } from "next/navigation";
import Loading from "@/app/components/ui/Loading";
import Image from "next/image";
import WithAuth from "@/app/lib/utils/withAuth";
import { RootState } from "@/app/lib/redux/store";
import { useAppSelector } from "@/app/lib/redux/hook";
import InvoiceSkeleton from "../../components/skeletons/InvoiceSkeleton";
import { formatDate } from "@/lib/utils/date";

interface ShippingDetails {
  fullName: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  district?: string;
  state?: string;
  pincode?: string;
  country?: string;
  deliveryNote?: string;
  gstin?: string;
  pan?: string;
  companyName?: string;
}

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  discountPrice?: number;
  finalPrice?: number;
  productImages: string[];
  variants?: Array<{
    color: string[];
    size: string[];
    baseprice: number;
    finalprice: number;
  }>;
}

interface OrderItem {
  productId: string;
  quantity: number;
  price: number;
  sellerEmail: string;
  sellerName: string;
  productImage: string[];
  name: string;
  color?: string;
  size?: string;
  product?: Product | null;
}

const getItemOriginalPrice = (item: OrderItem): number => {
  const variant = item.product?.variants?.find(
    (v) =>
      (!item.color || v.color?.includes(item.color)) &&
      (!item.size || v.size?.includes(item.size))
  );
  if (variant?.baseprice) return variant.baseprice;
  return item.product?.price ?? item.price;
};

interface Order {
  id: string;
  shippingDetails: ShippingDetails;
  orderDate: string;
  grandTotal: number;
  status: "Pending" | "Processing" | "Shipped" | "Delivered" | "Canceled" | "Partially Fulfilled" | "Partially Delivered";
  items: OrderItem[];
  totalAmount: number;
  originalAmount?: number;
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
  discount?: number;
  couponCode?: string;
  couponDiscount?: number;
  productDiscount?: number;
  isFirstOrderDiscountUsed: boolean;
  gstin?: string;
  companyName?: string;
  userGstin?: string;
}

const OrderDetails: React.FC = () => {
  const params = useParams();
  const router = useRouter();
  const orderId = params.orderId as string;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [accessDenied, setAccessDenied] = useState<boolean>(false);

  const invoiceRef = useRef<HTMLDivElement>(null);
  const authUser = useAppSelector((state: RootState) => state.auth.user);
  const isInitialized = useAppSelector((state: RootState) => state.auth.isInitialized);

  useEffect(() => {
    if (!isInitialized) return;
    if (!authUser || authUser.role !== "seller") {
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId, isInitialized, authUser]);

  const fetchOrderDetails = async (orderId: string) => {
    try {
      setLoading(true);
      setError(null);
      setAccessDenied(false);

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

      if (orderData.status?.toLowerCase() === 'canceled' || orderData.status?.toLowerCase() === 'cancelled') {
        setError("This order has been canceled. Tax invoice is not available for canceled orders.");
        setLoading(false);
        return;
      }

      setOrder({ ...orderData, items: updatedItems });
      setLoading(false);
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 403 || status === 401 || status === 404) {
        setAccessDenied(true);
        setError("You don't have access to this order.");
      } else {
        setError("Failed to fetch order details. Please try again.");
      }
      setLoading(false);
    }
  };

  const handleDownloadInvoice = async () => {
    if (!invoiceRef.current) return;

    const style = document.createElement("style");
    style.innerHTML = `
      * {
        color: #000000 !important;
        background-color: #ffffff !important;
        border-color: #cccccc !important;
      }
      .text-red-600 { color: #dc2626 !important; }
      .text-green-600 { color: #16a34a !important; }
      .text-blue-600 { color: #2563eb !important; }
      .text-gray-600 { color: #4b5563 !important; }
      .bg-gray-100 { background-color: #f3f4f6 !important; }
      .bg-gray-50 { background-color: #f9fafb !important; }
    `;
    document.head.appendChild(style);

    try {
      const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
        import("html2canvas"),
        import("jspdf"),
      ]);

      const canvas = await html2canvas(invoiceRef.current, {
        scale: 1,
        backgroundColor: "#ffffff",
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Invoice_${order?.id.slice(-6)}.pdf`);
    } catch (err) {

      setError("Invoice download failed. Please try again.");
    } finally {
      document.head.removeChild(style);
    }
  };

  const [downloadingLabel, setDownloadingLabel] = useState(false);

  const handleDownloadShippingLabel = async () => {
    if (!order?.id) return;
    setDownloadingLabel(true);
    try {
      const response = await Axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout/shipping-label-pdf/${order.id}`,
        {
          responseType: "blob",
          withCredentials: true,
        }
      );

      const url = window.URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `OptimaConnect-Shipping-Label-A4-${order.id.slice(-6)}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch {
      window.open(`${process.env.NEXT_PUBLIC_API_URL}/checkout/shipping-label-html/${order.id}`, "_blank");
    } finally {
      setDownloadingLabel(false);
    }
  };

  if (loading) return <InvoiceSkeleton></InvoiceSkeleton>;
  if (error)
    return (
      <div className="text-center text-red-500 mt-6">
        {error}
        <br />
        <button
          onClick={() => router.push("/dashboard/seller/orders")}
          className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-md"
        >
          {accessDenied ? "Back to Orders" : "Go Back"}
        </button>
      </div>
    );

  return (
    <div className="max-w-5xl mx-auto my-8 px-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Invoice</h1>
        <div className="flex gap-3 items-center">
          <button
            onClick={handleDownloadShippingLabel}
            disabled={downloadingLabel}
            className="px-5 py-2 bg-orange-600 text-white rounded hover:bg-orange-700 transition flex items-center gap-2 font-medium text-sm disabled:opacity-50"
          >
            🏷️ {downloadingLabel ? "Generating A4 Label..." : "Download Label (A4 Size)"}
          </button>
          <button
            onClick={handleDownloadInvoice}
            className="px-6 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition text-sm font-medium"
          >
            Download PDF
          </button>
        </div>
      </div>

      {order && (
        <div
          ref={invoiceRef}
          className="bg-white p-8 shadow-xl rounded-md text-gray-800 border border-gray-200"
        >
          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="text-xl font-semibold mb-2">Optima Connect</h2>
              <p className="text-sm">www.optimaconnect.in</p>
              <p className="text-sm">✉️ info@optimaconnect.in</p>
              <p className="text-sm">✉️ support@optimaconnect.in</p>
            </div>
            <div className="text-sm text-right space-y-1">
              <p>
                <strong>Invoice ID:</strong> #{order.id.slice(-6)}
              </p>
              <p>
                <strong>Date:</strong>{" "}
                {formatDate(order.orderDate)}
              </p>
              <p>
                <strong>Status:</strong> {order.status}
              </p>
            </div>
          </div>

          <div className="mb-8 grid grid-cols-1 md:grid-cols-2 gap-6 border-t pt-6">
            <div>
              <h3 className="text-lg font-semibold mb-2">Customer &amp; Shipping Details:</h3>
              <p className="font-medium text-gray-900">{order.shippingDetails.fullName}</p>
              {(order.shippingDetails.companyName || order.companyName) && (
                <p className="text-gray-700">
                  <span className="font-semibold">Company:</span> {order.shippingDetails.companyName || order.companyName}
                </p>
              )}
              {(order.shippingDetails.gstin || order.gstin || order.userGstin || (order as any).buyerGstin) && (
                <p className="my-1">
                  <span className="font-semibold text-gray-800">GSTIN / GST No:</span>{" "}
                  <span className="font-mono bg-blue-50 text-blue-700 font-semibold px-2 py-0.5 rounded border border-blue-200 text-xs inline-block">
                    {order.shippingDetails.gstin || order.gstin || order.userGstin || (order as any).buyerGstin}
                  </span>
                </p>
              )}
              {(order.shippingDetails.pan || (order as any).pan) && (
                <p className="text-gray-700">
                  <span className="font-semibold">PAN:</span>{" "}
                  <span className="font-mono text-xs">{order.shippingDetails.pan || (order as any).pan}</span>
                </p>
              )}
              {order.shippingDetails.email && (
                <p className="text-gray-600">✉️ {order.shippingDetails.email}</p>
              )}
              {order.shippingDetails.phone && (
                <p className="text-gray-600">📞 {order.shippingDetails.phone}</p>
              )}
              {order.shippingDetails.address && (
                <p className="text-gray-700">{order.shippingDetails.address}</p>
              )}
              <p className="text-gray-700">
                {[
                  order.shippingDetails.city,
                  order.shippingDetails.district,
                  order.shippingDetails.state,
                  order.shippingDetails.pincode,
                  order.shippingDetails.country,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            </div>

            <div className="text-sm text-right md:text-left">
              <h3 className="text-lg font-semibold mb-2">Price Details:</h3>
              <div className="space-y-2">
                {(() => {
                  const originalAmount = order.originalAmount ?? order.totalAmount;
                  const discount = order.discount ?? Math.max(0, originalAmount - order.totalAmount);

                  return (
                    <>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Original Total Price ({order.items.reduce((acc, item) => acc + item.quantity, 0)} items)</span>
                        <span className="font-medium">₹{originalAmount.toFixed(2)}</span>
                      </div>

                      {discount > 0 && (
                        <div className="flex justify-between items-center text-red-600">
                          <span>Discount {originalAmount > 0 ? `(${Math.round((discount / originalAmount) * 100)}% off)` : ""}</span>
                          <span>-₹{discount.toFixed(2)}</span>
                        </div>
                      )}
                    </>
                  );
                })()}
                
                <div className="flex justify-between items-center font-medium border-t pt-2 mt-2">
                  <span>Subtotal after discount</span>
                  <span>₹{order.totalAmount.toFixed(2)}</span>
                </div>

                {(order.taxAmount ?? 0) > 0 && (
                  <>
                    {order.taxType === "INTERSTATE" ? (
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">
                          IGST {order.gstRate ? `(${order.gstRate}%)` : ""}
                        </span>
                        <span>₹{(order.igst ?? order.taxAmount ?? 0).toFixed(2)}</span>
                      </div>
                    ) : (
                      <>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600">
                            CGST {order.gstRate ? `(${(order.gstRate / 2).toFixed(1)}%)` : ""}
                          </span>
                          <span>₹{(order.cgst ?? (order.taxAmount ?? 0) / 2).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600">
                            SGST {order.gstRate ? `(${(order.gstRate / 2).toFixed(1)}%)` : ""}
                          </span>
                          <span>₹{(order.sgst ?? (order.taxAmount ?? 0) / 2).toFixed(2)}</span>
                        </div>
                      </>
                    )}
                  </>
                )}

                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Shipping Charges</span>
                  <span className={order.shippingCost === 0 ? "text-green-600 font-medium" : ""}>
                    {order.shippingCost === 0 ? 'FREE' : `₹${order.shippingCost.toFixed(2)}`}
                  </span>
                </div>
                
                <div className="flex justify-between items-center font-bold text-lg border-t-2 border-gray-300 pt-3 mt-3">
                  <span>Final Amount</span>
                  <span className="text-blue-600">₹{(order.grandTotal || order.totalPrice).toFixed(2)}</span>
                </div>

              </div>
            </div>
          </div>

          <h3 className="text-lg font-semibold mb-3">Order Items</h3>
          
          <div className="block md:hidden space-y-4">
            {order.items.map((item, i) => {
              const originalPrice = getItemOriginalPrice(item);
              const perUnitDiscount = Math.max(0, originalPrice - item.price);
              const discountPct = originalPrice > 0 ? Math.round((perUnitDiscount / originalPrice) * 100) : 0;

              return (
                <div key={i} className="bg-gray-50 p-4 rounded-lg border">
                  <div className="flex items-start gap-3 mb-3">
                    {item.productImage?.[0] ? (
                      <Image
                        src={item.productImage[0]}
                        alt={item.name}
                        width={60}
                        height={60}
                        className="rounded object-cover"
                        unoptimized
                      />
                    ) : (
                      <div className="w-15 h-15 bg-gray-300 flex items-center justify-center text-xs rounded">
                        No Image
                      </div>
                    )}
                    <div className="flex-1">
                      <h4 className="font-medium text-sm">{item.name}</h4>
                      <p className="text-xs text-gray-600">
                        Qty: {item.quantity}
                        {item.color ? ` · ${item.color}` : ""}
                        {item.size ? ` · ${item.size}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2 text-sm">
                    {perUnitDiscount > 0 && (
                      <div className="flex justify-between text-gray-500">
                        <span>MRP:</span>
                        <span className="line-through">₹{originalPrice.toFixed(2)}</span>
                      </div>
                    )}
                    {perUnitDiscount > 0 && (
                      <div className="flex justify-between text-red-600">
                        <span>Discount ({discountPct}% off)</span>
                        <span>-₹{perUnitDiscount.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-medium">
                      <span>Selling Price:</span>
                      <span>₹{item.price.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between font-medium border-t pt-2">
                      <span>Item Total:</span>
                      <span>₹{(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="md:hidden text-xs text-gray-500 -mt-2 mb-2">
            See Price Details above for order-level discount, tax, shipping and the final total.
          </p>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead className="bg-gray-100 text-left">
                <tr>
                  <th className="p-2 border">Image</th>
                  <th className="p-2 border">Product</th>
                  <th className="p-2 border">MRP</th>
                  <th className="p-2 border">Discount</th>
                  <th className="p-2 border">Selling Price</th>
                  <th className="p-2 border">Qty</th>
                  <th className="p-2 border">Item Total</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item, i) => {
                  const originalPrice = getItemOriginalPrice(item);
                  const perUnitDiscount = Math.max(0, originalPrice - item.price);
                  const discountPct = originalPrice > 0 ? Math.round((perUnitDiscount / originalPrice) * 100) : 0;

                  return (
                    <tr key={i} className="border-t hover:bg-gray-50">
                      <td className="p-2 border">
                        {item.productImage?.[0] ? (
                          <Image
                            src={item.productImage[0]}
                            alt={item.name}
                            width={50}
                            height={50}
                            className="rounded object-cover"
                            unoptimized
                          />
                        ) : (
                          <div className="w-12 h-12 bg-gray-300 flex items-center justify-center text-xs">
                            No Image
                          </div>
                        )}
                      </td>
                      <td className="p-2 border">
                        {item.name}
                        {(item.color || item.size) && (
                          <div className="text-xs text-gray-500">
                            {[item.color, item.size].filter(Boolean).join(" · ")}
                          </div>
                        )}
                      </td>
                      <td className="p-2 border text-gray-500">
                        {perUnitDiscount > 0 ? <span className="line-through">₹{originalPrice.toFixed(2)}</span> : "-"}
                      </td>
                      <td className="p-2 border text-red-600">
                        {perUnitDiscount > 0 ? `-₹${perUnitDiscount.toFixed(2)} (${discountPct}%)` : "-"}
                      </td>
                      <td className="p-2 border font-medium">₹{item.price.toFixed(2)}</td>
                      <td className="p-2 border">{item.quantity}</td>
                      <td className="p-2 border font-medium">₹{(item.price * item.quantity).toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="text-xs text-gray-500 mt-2">
              See Price Details above for order-level discount, tax, shipping and the final total.
            </p>
          </div>

          {order.shippingDetails.deliveryNote && (
            <div className="mt-6">
              <h4 className="font-semibold">Delivery Note:</h4>
              <p className="text-sm text-gray-700">
                {order.shippingDetails.deliveryNote}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["seller"]}>
      <OrderDetails />
    </WithAuth>
  );
}
