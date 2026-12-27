"use client";

import React, { useState, useEffect, useMemo } from "react";
import Axios from "axios";
import toast from "@/app/lib/toast";
import { X, Package, Truck, CheckSquare, Square, AlertCircle, ChevronDown, ChevronUp } from "lucide-react";
import Image from "next/image";

interface PartialDispatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: any;
  onSuccess: () => void;
}

const getItemImage = (item: any): string | null => {
  if (Array.isArray(item?.productImage) && item.productImage.length > 0)
    return item.productImage[0];
  if (typeof item?.productImage === "string" && item.productImage) return item.productImage;
  if (Array.isArray(item?.productImages) && item.productImages.length > 0)
    return item.productImages[0];
  return null;
};

const getItemId = (item: any): string =>
  String(item?.id || item?._id || "");

const isItemAlreadyShipped = (item: any): boolean =>
  item?.itemStatus === "shipped" || item?.itemStatus === "delivered";

const isItemAlreadyRefunded = (item: any): boolean =>
  item?.isRefunded === true;

const isItemDispatchable = (item: any): boolean =>
  !isItemAlreadyShipped(item) && !isItemAlreadyRefunded(item);

export default function PartialDispatchModal({
  isOpen,
  onClose,
  order,
  onSuccess,
}: PartialDispatchModalProps) {
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [courierName, setCourierName] = useState("");
  const [awbNumber, setAwbNumber] = useState("");
  const [trackingLink, setTrackingLink] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPrevious, setShowPrevious] = useState(false);

  // Reset state when modal opens/order changes
  useEffect(() => {
    if (isOpen) {
      setSelectedItemIds([]);
      setCourierName("");
      setAwbNumber("");
      setTrackingLink("");
      setSubmitting(false);
      setShowPrevious(false);
    }
  }, [isOpen, order?._id, order?.id]);

  const items: any[] = useMemo(() => order?.items || [], [order]);

  const dispatchableItems = useMemo(
    () => items.filter(isItemDispatchable),
    [items]
  );
  const previouslyShippedItems = useMemo(
    () => items.filter(isItemAlreadyShipped),
    [items]
  );
  const refundedItems = useMemo(
    () => items.filter(isItemAlreadyRefunded),
    [items]
  );

  const allSelected =
    dispatchableItems.length > 0 &&
    dispatchableItems.every((it) => selectedItemIds.includes(getItemId(it)));

  const toggleItem = (itemId: string) => {
    setSelectedItemIds((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  };

  const toggleAll = () => {
    if (allSelected) {
      setSelectedItemIds([]);
    } else {
      setSelectedItemIds(dispatchableItems.map(getItemId).filter(Boolean));
    }
  };

  const handleSubmit = async () => {
    if (selectedItemIds.length === 0) {
      toast.error("Kam se kam ek item select karo dispatch ke liye");
      return;
    }
    if (!courierName.trim()) {
      toast.error("Courier name required hai");
      return;
    }
    if (!awbNumber.trim()) {
      toast.error("AWB number required hai");
      return;
    }

    const orderId = order?.id || order?._id;
    if (!orderId) {
      toast.error("Order ID not found");
      return;
    }

    setSubmitting(true);
    const loadingId = toast.loading(
      `${selectedItemIds.length} item(s) dispatch kar rahe hain...`
    );

    try {
      await Axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout/partial-dispatch/${orderId}`,
        {
          itemIds: selectedItemIds,
          courierName: courierName.trim(),
          awbNumber: awbNumber.trim(),
          trackingLink: trackingLink.trim() || undefined,
        },
        { withCredentials: true }
      );

      toast.update(loadingId, {
        render: `✅ ${selectedItemIds.length} item(s) successfully dispatched!`,
        type: "success",
        isLoading: false,
        autoClose: 3000,
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Dispatch fail ho gaya";
      toast.update(loadingId, {
        render: `❌ ${msg}`,
        type: "error",
        isLoading: false,
        autoClose: 4000,
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen || !order) return null;

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col z-10">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center">
              <Truck className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">
                Partial Dispatch
              </h2>
              <p className="text-xs text-gray-500">
                Order #{String(order.id || order._id || "").slice(-6)} ·{" "}
                {items.length} item{items.length !== 1 ? "s" : ""} total
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">

          {/* Info banner */}
          <div className="flex items-start gap-2 bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-800">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-blue-500" />
            <span>
              Jo items abhi ship kar sako unhe select karo. Baaki items{" "}
              <strong>pending</strong> rahenge — jab ready hon tab dobara
              dispatch kar sakte ho same order pe.
            </span>
          </div>

          {/* Previously shipped items (collapsed) */}
          {previouslyShippedItems.length > 0 && (
            <div className="border border-green-200 rounded-xl bg-green-50 overflow-hidden">
              <button
                className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-semibold text-green-800"
                onClick={() => setShowPrevious((p) => !p)}
              >
                <span className="flex items-center gap-2">
                  <Package className="w-3.5 h-3.5" />
                  {previouslyShippedItems.length} item(s) already dispatched
                </span>
                {showPrevious ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
              {showPrevious && (
                <div className="divide-y divide-green-100 border-t border-green-200">
                  {previouslyShippedItems.map((item, idx) => {
                    const img = getItemImage(item);
                    return (
                      <div
                        key={idx}
                        className="flex items-center gap-3 px-4 py-2.5"
                      >
                        {img ? (
                          <Image
                            src={img}
                            alt={item.name || ""}
                            width={36}
                            height={36}
                            className="rounded-md object-cover border border-green-200 shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 bg-green-100 rounded-md flex items-center justify-center shrink-0">
                            <Package className="w-4 h-4 text-green-500" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-gray-800 truncate">
                            {item.name || item.productName || "Product"}
                          </p>
                          <p className="text-[11px] text-gray-500">
                            Qty: {item.quantity} · AWB:{" "}
                            {item.itemAwbNumber || "—"} ·{" "}
                            {item.itemCourierName || "—"}
                          </p>
                        </div>
                        <span className="text-[10px] font-semibold text-green-700 bg-green-100 px-2 py-0.5 rounded-full border border-green-200 capitalize">
                          {item.itemStatus || "shipped"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Dispatchable items list */}
          {dispatchableItems.length === 0 ? (
            <div className="text-center py-8 text-sm text-gray-500">
              {refundedItems.length === items.length
                ? "Sab items refunded hain — dispatch nahi ho sakta."
                : "Koi item dispatch ke liye available nahi hai."}
            </div>
          ) : (
            <div className="border border-gray-200 rounded-xl overflow-hidden">
              {/* Select all row */}
              <div className="flex items-center gap-3 px-4 py-2.5 bg-gray-50 border-b border-gray-200">
                <button
                  type="button"
                  onClick={toggleAll}
                  className="flex items-center gap-2 text-xs font-semibold text-gray-700 hover:text-blue-600 transition"
                >
                  {allSelected ? (
                    <CheckSquare className="w-4 h-4 text-blue-600" />
                  ) : (
                    <Square className="w-4 h-4 text-gray-400" />
                  )}
                  {allSelected ? "Deselect All" : "Select All"} (
                  {dispatchableItems.length} items)
                </button>
                <span className="ml-auto text-[11px] text-gray-500">
                  {selectedItemIds.length} selected
                </span>
              </div>

              {/* Item rows */}
              <div className="divide-y divide-gray-100">
                {dispatchableItems.map((item, idx) => {
                  const id = getItemId(item);
                  const selected = selectedItemIds.includes(id);
                  const img = getItemImage(item);

                  return (
                    <label
                      key={id || idx}
                      className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition ${
                        selected
                          ? "bg-blue-50 hover:bg-blue-50"
                          : "hover:bg-gray-50"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => id && toggleItem(id)}
                        className="sr-only"
                      />
                      {selected ? (
                        <CheckSquare className="w-5 h-5 text-blue-600 shrink-0" />
                      ) : (
                        <Square className="w-5 h-5 text-gray-300 shrink-0" />
                      )}

                      {img ? (
                        <Image
                          src={img}
                          alt={item.name || ""}
                          width={40}
                          height={40}
                          className="rounded-lg object-cover border border-gray-200 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center shrink-0">
                          <Package className="w-4 h-4 text-gray-400" />
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {item.name || item.productName || "Product"}
                        </p>
                        <p className="text-xs text-gray-500">
                          Qty: {item.quantity}
                          {item.color ? ` · ${item.color}` : ""}
                          {item.size ? ` · Size: ${item.size}` : ""}
                        </p>
                        {item.sellerName && (
                          <p className="text-[11px] text-gray-400 truncate">
                            Seller: {item.sellerName}
                          </p>
                        )}
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-sm font-semibold text-gray-900">
                          ₹{(Number(item.price || 0) * Number(item.quantity || 1)).toFixed(2)}
                        </p>
                        <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-full capitalize">
                          {item.itemStatus || "pending"}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Refunded items note */}
          {refundedItems.length > 0 && (
            <p className="text-[11px] text-gray-400 text-center">
              {refundedItems.length} item(s) refunded hain — dispatch list mein show nahi ho rahe.
            </p>
          )}

          {/* Courier Details */}
          {dispatchableItems.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                <Truck className="w-4 h-4 text-gray-500" />
                Shipment Details
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Courier Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={courierName}
                    onChange={(e) => setCourierName(e.target.value)}
                    placeholder="e.g. Delhivery, BlueDart, DTDC"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    AWB / Tracking Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={awbNumber}
                    onChange={(e) => setAwbNumber(e.target.value)}
                    placeholder="e.g. 123456789012"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Tracking Link{" "}
                  <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <input
                  type="url"
                  value={trackingLink}
                  onChange={(e) => setTrackingLink(e.target.value)}
                  placeholder="https://track.delhivery.com/..."
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Summary */}
              {selectedItemIds.length > 0 && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-900 space-y-1">
                  <p className="font-semibold">Dispatch Summary:</p>
                  <p>
                    ✅ <strong>{selectedItemIds.length}</strong> item(s) ab ship honge
                    {courierName && ` via ${courierName}`}
                    {awbNumber && ` (AWB: ${awbNumber})`}
                  </p>
                  {selectedItemIds.length < dispatchableItems.length && (
                    <p>
                      ⏳{" "}
                      <strong>
                        {dispatchableItems.length - selectedItemIds.length}
                      </strong>{" "}
                      item(s) <strong>pending</strong> rahenge — baad mein
                      dispatch kar sakte ho
                    </p>
                  )}
                  {selectedItemIds.length === dispatchableItems.length &&
                    previouslyShippedItems.length === 0 && (
                      <p>
                        📦 Sab items ship honge → Order status:{" "}
                        <strong>Shipped</strong>
                      </p>
                    )}
                  {selectedItemIds.length === dispatchableItems.length &&
                    previouslyShippedItems.length > 0 && (
                      <p>
                        📦 Remaining sab items ship honge → Order status:{" "}
                        <strong>Shipped</strong>
                      </p>
                    )}
                  {selectedItemIds.length < dispatchableItems.length && (
                    <p>
                      📋 Order status:{" "}
                      <strong>Partially Fulfilled</strong>
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-t border-gray-200 shrink-0 bg-gray-50 rounded-b-2xl">
          <button
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            onClick={handleSubmit}
            disabled={
              submitting ||
              selectedItemIds.length === 0 ||
              !courierName.trim() ||
              !awbNumber.trim()
            }
            className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2 shadow-sm"
          >
            <Truck className="w-4 h-4" />
            {submitting
              ? "Dispatching..."
              : `Dispatch ${selectedItemIds.length > 0 ? selectedItemIds.length : ""} Item${selectedItemIds.length !== 1 ? "s" : ""}`}
          </button>
        </div>
      </div>
    </div>
  );
}
