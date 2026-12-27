"use client";

import React, { useState, useEffect, useMemo } from "react";
import Axios from "axios";
import toast from "@/app/lib/toast";
import { Check, CheckSquare, Square, AlertCircle, IndianRupee, X } from "lucide-react";

interface ManualRefundModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: any;
  onSuccess: () => void;
}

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

export interface ItemFinancials {
  quantity: number;
  unitPrice: number;
  baseTotal: number;
  gstRate: number;
  taxAmount: number;
  totalWithTax: number;
}

export const getItemFinancials = (item: any, order: any): ItemFinancials => {
  const quantity = Math.max(1, Number(item?.quantity || 1));
  const unitPrice = Number(item?.price || 0);
  const baseTotal = quantity * unitPrice;

  let taxAmount = 0;
  let gstRate = Number(item?.gstRate || 0);

  // 1. Check if item has explicit taxAmount
  if (typeof item?.taxAmount === "number" && item.taxAmount > 0) {
    taxAmount = Number(item.taxAmount);
    if (!gstRate && baseTotal > 0) {
      gstRate = Math.round((taxAmount / baseTotal) * 100);
    }
  } else if (gstRate > 0) {
    taxAmount = Number(((baseTotal * gstRate) / 100).toFixed(2));
  } else if (typeof order?.gstRate === "number" && order.gstRate > 0) {
    gstRate = Number(order.gstRate);
    taxAmount = Number(((baseTotal * gstRate) / 100).toFixed(2));
  } else if (typeof order?.taxAmount === "number" && order.taxAmount > 0) {
    const orderItems = Array.isArray(order?.items) ? order.items : [];
    const totalOrderBase = orderItems.reduce(
      (sum: number, it: any) => sum + Number(it.price || 0) * Number(it.quantity || 1),
      0
    );
    if (totalOrderBase > 0) {
      taxAmount = Number(((baseTotal / totalOrderBase) * Number(order.taxAmount)).toFixed(2));
      gstRate = Math.round((taxAmount / baseTotal) * 100);
    }
  } else {
    const orderItems = Array.isArray(order?.items) ? order.items : [];
    const totalOrderBase = orderItems.reduce(
      (sum: number, it: any) => sum + Number(it.price || 0) * Number(it.quantity || 1),
      0
    );
    const grandTotal = Number(order?.grandTotal || order?.totalPrice || 0);
    const diff = grandTotal - totalOrderBase;
    if (diff > 0 && totalOrderBase > 0) {
      taxAmount = Number(((baseTotal / totalOrderBase) * diff).toFixed(2));
      gstRate = Math.round((taxAmount / baseTotal) * 100);
    }
  }

  taxAmount = Math.round(taxAmount * 100) / 100;
  const totalWithTax = Math.round((baseTotal + taxAmount) * 100) / 100;

  return {
    quantity,
    unitPrice,
    baseTotal,
    gstRate,
    taxAmount,
    totalWithTax,
  };
};

export const isItemAlreadyRefunded = (item: any, order: any): boolean => {
  if (!item) return false;
  if (item.isRefunded === true) return true;
  const pId = String(item.productId || item._id || "");
  if (pId && Array.isArray(order?.refundDetails?.items)) {
    return order.refundDetails.items.some(
      (refItem: any) => String(refItem.productId) === pId
    );
  }
  return false;
};

export const ManualRefundModal: React.FC<ManualRefundModalProps> = ({
  isOpen,
  onClose,
  order,
  onSuccess,
}) => {
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [refundAmount, setRefundAmount] = useState<number | string>("");
  const [refundTxnId, setRefundTxnId] = useState<string>("");
  const [refundReason, setRefundReason] = useState<string>("");
  const [refundCancelOrder, setRefundCancelOrder] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const orderItems: any[] = useMemo(() => {
    return Array.isArray(order?.items) ? order.items : [];
  }, [order]);

  // Unrefunded items that can still be refunded
  const eligibleItems = useMemo(() => {
    return orderItems.filter((item) => !isItemAlreadyRefunded(item, order));
  }, [orderItems, order]);

  // Already refunded items
  const alreadyRefundedItems = useMemo(() => {
    return orderItems.filter((item) => isItemAlreadyRefunded(item, order));
  }, [orderItems, order]);

  // Selected items breakdown (Base, GST, Total)
  const selectedFinancials = useMemo(() => {
    let baseTotal = 0;
    let taxTotal = 0;
    let grandWithTax = 0;

    orderItems.forEach((item, idx) => {
      const key = String(item.productId || item._id || idx);
      if (selectedProductIds.includes(key)) {
        const fin = getItemFinancials(item, order);
        baseTotal += fin.baseTotal;
        taxTotal += fin.taxAmount;
        grandWithTax += fin.totalWithTax;
      }
    });

    return {
      baseTotal: Math.round(baseTotal * 100) / 100,
      taxTotal: Math.round(taxTotal * 100) / 100,
      totalWithTax: Math.round(grandWithTax * 100) / 100,
    };
  }, [orderItems, selectedProductIds, order]);

  // Initialize modal state when order changes or modal opens
  useEffect(() => {
    if (!order || !isOpen) return;

    // Default: Select all eligible (not yet refunded) products
    const eligibleIds = eligibleItems.map((item, idx) =>
      String(item.productId || item._id || idx)
    );
    setSelectedProductIds(eligibleIds);

    const grandTotal = Number(order.grandTotal || order.totalPrice || order.totalAmount || 0);

    if (eligibleItems.length === orderItems.length && orderItems.length > 0) {
      // No prior refunds: default to grandTotal
      setRefundAmount(grandTotal);
      setRefundCancelOrder(order.status !== "Delivered" && order.status !== "Canceled");
    } else if (eligibleItems.length > 0) {
      // Partial items remaining: default to sum of remaining eligible items WITH GST
      const remainingTotalWithTax = eligibleItems.reduce((sum, it) => {
        return sum + getItemFinancials(it, order).totalWithTax;
      }, 0);
      setRefundAmount(Math.round(remainingTotalWithTax * 100) / 100);
      setRefundCancelOrder(false);
    } else {
      // All items were already refunded
      setRefundAmount(order.refundDetails?.amount || grandTotal);
      setRefundCancelOrder(false);
    }

    setRefundTxnId("");
    setRefundReason("");
    setIsSubmitting(false);
  }, [order, isOpen, eligibleItems, orderItems]);

  if (!isOpen || !order) return null;

  const orderIdStr = String(order._id || order.id || "");
  const orderRef = `#${orderIdStr.slice(-6).toUpperCase()}`;
  const grandTotal = Number(order.grandTotal || order.totalPrice || order.totalAmount || 0);

  const handleToggleProduct = (itemKey: string) => {
    let nextSelected: string[];
    if (selectedProductIds.includes(itemKey)) {
      nextSelected = selectedProductIds.filter((id) => id !== itemKey);
    } else {
      nextSelected = [...selectedProductIds, itemKey];
    }
    setSelectedProductIds(nextSelected);

    // Calculate sum of selected items WITH GST
    const selectedTotalWithTax = orderItems.reduce((sum, item, idx) => {
      const key = String(item.productId || item._id || idx);
      if (nextSelected.includes(key)) {
        return sum + getItemFinancials(item, order).totalWithTax;
      }
      return sum;
    }, 0);

    const willAllItemsBeRefunded =
      alreadyRefundedItems.length + nextSelected.length === orderItems.length;

    if (nextSelected.length === 0) {
      setRefundAmount(0);
      setRefundCancelOrder(false);
    } else if (willAllItemsBeRefunded && alreadyRefundedItems.length === 0) {
      // Truly full refund of fresh order
      setRefundAmount(grandTotal);
      setRefundCancelOrder(order.status !== "Delivered" && order.status !== "Canceled");
    } else {
      setRefundAmount(Math.round(selectedTotalWithTax * 100) / 100);
      setRefundCancelOrder(willAllItemsBeRefunded && order.status !== "Delivered" && order.status !== "Canceled");
    }
  };

  const handleSelectAllEligible = (select: boolean) => {
    if (select) {
      const eligibleIds = eligibleItems.map((item, idx) =>
        String(item.productId || item._id || idx)
      );
      setSelectedProductIds(eligibleIds);

      const willAllItemsBeRefunded =
        alreadyRefundedItems.length + eligibleIds.length === orderItems.length;

      if (willAllItemsBeRefunded && alreadyRefundedItems.length === 0) {
        setRefundAmount(grandTotal);
        setRefundCancelOrder(order.status !== "Delivered" && order.status !== "Canceled");
      } else {
        const totalWithTax = eligibleItems.reduce((sum, it) => {
          return sum + getItemFinancials(it, order).totalWithTax;
        }, 0);
        setRefundAmount(Math.round(totalWithTax * 100) / 100);
        setRefundCancelOrder(willAllItemsBeRefunded && order.status !== "Delivered" && order.status !== "Canceled");
      }
    } else {
      setSelectedProductIds([]);
      setRefundAmount(0);
      setRefundCancelOrder(false);
    }
  };

  const willAllItemsBeRefunded =
    orderItems.length > 0 &&
    alreadyRefundedItems.length + selectedProductIds.length >= orderItems.length;

  const handleSubmitRefund = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedProductIds.length === 0) {
      toast.error("Please select at least one product to refund");
      return;
    }

    const numAmount = Number(refundAmount);
    if (isNaN(numAmount) || numAmount <= 0) {
      toast.error("Please enter a valid refund amount (greater than 0)");
      return;
    }

    // Selected items payload with full Price + GST breakdown
    const newlyRefundedItems = orderItems
      .filter((item, idx) => {
        const key = String(item.productId || item._id || idx);
        return selectedProductIds.includes(key);
      })
      .map((item) => {
        const fin = getItemFinancials(item, order);
        return {
          productId: String(item.productId || item._id || ""),
          name: item.name || item.productName || "Product",
          quantity: fin.quantity,
          price: fin.unitPrice,
          taxAmount: fin.taxAmount,
          gstRate: fin.gstRate,
          totalWithTax: fin.totalWithTax,
          refundAmount: fin.totalWithTax,
        };
      });

    const refundedProductIds = newlyRefundedItems.map((it) => it.productId).filter(Boolean);

    try {
      setIsSubmitting(true);
      const loadingToastId = toast.loading("Updating database with NEFT refund...");

      await Axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout/manual-refund/${orderIdStr}`,
        {
          amount: numAmount,
          transactionId: refundTxnId.trim() || undefined,
          remarks: refundReason.trim() || undefined,
          updateStatusToCanceled: willAllItemsBeRefunded ? refundCancelOrder : false,
          refundedProductIds,
          refundedItems: newlyRefundedItems,
        },
        { withCredentials: true }
      );

      toast.dismiss(loadingToastId);
      toast.success(
        willAllItemsBeRefunded
          ? "✅ Full NEFT refund recorded in database successfully!"
          : "✅ Partial NEFT refund recorded in database successfully! Remaining items stay active."
      );
      onClose();
      onSuccess();
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || "Failed to record refund. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const allEligibleSelected =
    eligibleItems.length > 0 && selectedProductIds.length === eligibleItems.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        className="bg-white rounded-xl shadow-2xl w-full max-w-xl border border-gray-200 overflow-hidden transform transition-all my-6 animate-in fade-in zoom-in-95 text-left"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-rose-600 via-rose-700 to-rose-800 px-6 py-4 text-white flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <span className="text-2xl p-1.5 bg-white/10 rounded-lg">💸</span>
            <div>
              <h3 className="text-base font-bold flex items-center gap-2">
                Record NEFT Refund
                <span className="text-[10px] bg-rose-500/80 px-2 py-0.5 rounded-full font-mono font-medium uppercase tracking-wide">
                  Offline Mode
                </span>
              </h3>
              <p className="text-xs text-rose-100">
                Direct DB update • No payment gateway API called • Payout via NEFT
              </p>
            </div>
          </div>
          <button
            type="button"
            className="text-white/80 hover:text-white text-xl font-bold p-1 leading-none rounded hover:bg-white/10 transition"
            onClick={() => !isSubmitting && onClose()}
            disabled={isSubmitting}
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmitRefund} className="p-6 space-y-4 text-sm text-gray-700 max-h-[80vh] overflow-y-auto">
          {/* Order Summary Box */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3.5 space-y-2 text-xs">
            <div className="flex justify-between items-center text-gray-500">
              <span>Order Reference:</span>
              <span className="font-mono font-semibold text-gray-900">{orderRef}</span>
            </div>
            <div className="flex justify-between items-center text-gray-500">
              <span>Customer:</span>
              <span className="font-medium text-gray-800">
                {order.shippingDetails?.fullName || "Customer"} {order.shippingDetails?.phone ? `(${order.shippingDetails.phone})` : ""}
              </span>
            </div>
            <div className="flex justify-between items-center text-gray-500">
              <span>Order Grand Total:</span>
              <span className="font-bold text-gray-900">₹{grandTotal.toFixed(2)}</span>
            </div>
            {order.refundDetails?.amount && (
              <>
                <div className="flex justify-between items-center text-xs text-purple-700 bg-purple-50 p-1.5 rounded border border-purple-200">
                  <span className="font-medium">Previously Refunded:</span>
                  <span className="font-bold">₹{Number(order.refundDetails.amount).toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-xs text-emerald-800 bg-emerald-50 p-1.5 rounded border border-emerald-200">
                  <span className="font-medium">Net Retained Amount:</span>
                  <span className="font-bold">₹{Math.max(0, grandTotal - Number(order.refundDetails.amount)).toFixed(2)}</span>
                </div>
              </>
            )}
            <div className="flex justify-between items-center text-gray-500">
              <span>Current Payment Status:</span>
              <span className="font-semibold text-amber-700 uppercase">
                {order.adminPaymentStatus || "received"}
              </span>
            </div>
          </div>

          {/* Mode Highlight Banner */}
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-900 flex items-start gap-2.5">
            <span className="text-base leading-none mt-0.5">ℹ️</span>
            <div>
              <span className="font-semibold">Offline / NEFT Refund Mode:</span>
              <p className="mt-0.5 text-rose-800 leading-relaxed">
                This refund will be updated directly in the database without touching the HDFC payment gateway or external processors. Transfer the amount to the customer via corporate bank NEFT.
              </p>
            </div>
          </div>

          {/* Product Selection Section */}
          <div className="border border-gray-200 rounded-lg p-3.5 space-y-3 bg-white">
            <div className="flex items-center justify-between border-b border-gray-100 pb-2">
              <div className="flex items-center gap-1.5 font-semibold text-xs text-gray-800">
                <span>Check product(s) to refund:</span>
                <span className="text-[11px] font-normal text-gray-500">
                  ({selectedProductIds.length} of {eligibleItems.length} active items selected)
                </span>
              </div>
              {eligibleItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleSelectAllEligible(!allEligibleSelected)}
                  className="text-xs text-rose-600 hover:text-rose-700 font-medium hover:underline"
                >
                  {allEligibleSelected ? "Deselect All" : "Select All Active"}
                </button>
              )}
            </div>

            {orderItems.length === 0 ? (
              <p className="text-xs text-gray-500 italic">No line items found for this order.</p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1 divide-y divide-gray-100">
                {orderItems.map((item, idx) => {
                  const itemKey = String(item.productId || item._id || idx);
                  const isRefunded = isItemAlreadyRefunded(item, order);
                  const isChecked = selectedProductIds.includes(itemKey);
                  const itemImg = getOrderItemImage(item);
                  const itemName = item.name || item.productName || "Product";
                  const fin = getItemFinancials(item, order);

                  if (isRefunded) {
                    return (
                      <div
                        key={itemKey}
                        className="flex items-start gap-3 p-2.5 rounded-lg bg-gray-50 border border-dashed border-gray-200 opacity-75"
                      >
                        <div className="mt-1 w-4 h-4 rounded bg-purple-100 border border-purple-300 flex items-center justify-center text-[10px] text-purple-700 font-bold shrink-0">
                          ✓
                        </div>

                        {itemImg ? (
                          <img
                            src={itemImg}
                            alt={itemName}
                            className="w-11 h-11 object-cover rounded border border-gray-200 shrink-0 bg-white"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded bg-gray-100 border border-gray-200 flex items-center justify-center text-xs text-gray-400 shrink-0">
                            📦
                          </div>
                        )}

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-xs font-semibold text-gray-700 line-clamp-1" title={itemName}>
                              {itemName}
                            </p>
                            <span className="text-[10px] bg-purple-100 text-purple-800 font-semibold px-2 py-0.5 rounded-full border border-purple-200">
                              Already Refunded
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-gray-500 mt-1 flex-wrap gap-1">
                            <span>
                              Qty: {fin.quantity} × ₹{fin.unitPrice.toFixed(2)}
                              {fin.taxAmount > 0 && (
                                <span className="text-purple-700 font-medium ml-1">
                                  + ₹{fin.taxAmount.toFixed(2)} ({fin.gstRate}% GST)
                                </span>
                              )}
                            </span>
                            <span className="font-semibold text-purple-800">₹{fin.totalWithTax.toFixed(2)} (Refunded)</span>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <label
                      key={itemKey}
                      className={`flex items-start gap-3 p-2.5 rounded-lg cursor-pointer transition ${
                        isChecked ? "bg-rose-50/70 border border-rose-300 shadow-2xs" : "hover:bg-gray-50 border border-transparent"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleToggleProduct(itemKey)}
                        className="mt-1 w-4 h-4 text-rose-600 rounded border-gray-300 focus:ring-rose-500"
                      />

                      {itemImg ? (
                        <img
                          src={itemImg}
                          alt={itemName}
                          className="w-11 h-11 object-cover rounded border border-gray-200 shrink-0 bg-white"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded bg-gray-100 border border-gray-200 flex items-center justify-center text-xs text-gray-400 shrink-0">
                          📦
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-gray-800 line-clamp-1" title={itemName}>
                          {itemName}
                        </p>
                        <div className="flex items-center justify-between text-[11px] text-gray-500 mt-1 flex-wrap gap-1">
                          <span>
                            Qty: {fin.quantity} × ₹{fin.unitPrice.toFixed(2)} = ₹{fin.baseTotal.toFixed(2)}
                            {fin.taxAmount > 0 && (
                              <span className="text-blue-700 font-medium ml-1">
                                + ₹{fin.taxAmount.toFixed(2)} ({fin.gstRate}% GST)
                              </span>
                            )}
                          </span>
                          <span className="font-bold text-gray-900">
                            ₹{fin.totalWithTax.toFixed(2)} <span className="text-[10px] text-gray-500 font-normal">(incl. GST)</span>
                          </span>
                        </div>
                        {item.sellerName && (
                          <p className="text-[10px] text-gray-400 mt-0.5">
                            Seller: {item.sellerName}
                          </p>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Base Price + GST Breakdown Box for Selected Items */}
          {selectedProductIds.length > 0 && (
            <div className="p-3.5 bg-rose-50/70 border border-rose-200 rounded-lg text-xs space-y-1.5 shadow-2xs">
              <div className="flex justify-between items-center text-gray-600">
                <span>Base Price Subtotal ({selectedProductIds.length} item{selectedProductIds.length !== 1 ? "s" : ""}):</span>
                <span className="font-semibold text-gray-800">₹{selectedFinancials.baseTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center text-blue-700">
                <span>Applicable GST Tax ({selectedFinancials.taxTotal > 0 ? "Included" : "0%"}):</span>
                <span className="font-semibold">+ ₹{selectedFinancials.taxTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center text-gray-900 font-bold border-t border-rose-200 pt-2 text-xs sm:text-sm">
                <span className="flex items-center gap-1">
                  <span>Total Refund to Customer</span>
                  <span className="text-[11px] text-gray-500 font-normal">(Base Price + GST)</span>:
                </span>
                <span className="text-rose-700 text-base font-extrabold">₹{selectedFinancials.totalWithTax.toFixed(2)}</span>
              </div>
            </div>
          )}

          {/* Refund Amount Input */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Refund Amount (₹) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2 text-gray-500 font-bold">₹</span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                className="w-full pl-7 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-rose-500 outline-none font-semibold text-gray-900 text-sm"
                placeholder="Enter refund amount"
              />
            </div>
            <p className="text-[11px] text-gray-500 mt-1 flex items-center gap-1.5">
              <span className="text-emerald-600 font-bold">✓</span>
              <span>Calculated with full product base price + GST tax paid by customer. Editable if needed.</span>
            </p>
          </div>

          {/* NEFT Reference / UTR */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              NEFT Reference / UTR Number <span className="text-gray-400 font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              value={refundTxnId}
              onChange={(e) => setRefundTxnId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-rose-500 outline-none text-gray-800 font-mono text-xs"
              placeholder="e.g. UTR202611100019284 / Bank NEFT reference"
            />
            <p className="text-[11px] text-gray-400 mt-0.5">
              Leave blank to auto-generate a system reference.
            </p>
          </div>

          {/* Reason / Remarks */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Reason / Internal Notes <span className="text-gray-400 font-normal">(Optional)</span>
            </label>
            <textarea
              rows={2}
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-rose-500 outline-none text-gray-800 text-xs"
              placeholder="e.g. Refunded to customer via NEFT for selected items upon return/cancellation"
            />
          </div>

          {/* Order Cancellation Checkbox (Only if all items are refunded) */}
          {willAllItemsBeRefunded ? (
            order.status !== "Canceled" && (
              <label className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer pt-1 bg-gray-50 p-2.5 rounded-lg border border-gray-200">
                <input
                  type="checkbox"
                  checked={refundCancelOrder}
                  onChange={(e) => setRefundCancelOrder(e.target.checked)}
                  className="w-4 h-4 text-rose-600 rounded border-gray-300 focus:ring-rose-500"
                />
                <span>
                  All items are being refunded. Also mark Order Status as <strong>Canceled</strong> (and release inventory stock)
                </span>
              </label>
            )
          ) : (
            <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-center gap-2">
              <span>⚠️</span>
              <span>
                <strong>Partial Refund:</strong> The order will remain active for the remaining unrefunded product(s).
              </span>
            </div>
          )}

          {/* Modal Actions */}
          <div className="pt-3 flex items-center justify-end gap-2 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 text-xs font-medium transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || selectedProductIds.length === 0 || Number(refundAmount) <= 0}
              className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting
                ? "Updating DB..."
                : willAllItemsBeRefunded
                ? "💸 Confirm Full NEFT Refund"
                : "💸 Confirm Partial NEFT Refund"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ManualRefundModal;
