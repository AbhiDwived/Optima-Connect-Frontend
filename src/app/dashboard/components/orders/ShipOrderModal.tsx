"use client";

import React, { useState, useEffect, useMemo } from "react";
import toast from "@/app/lib/toast";
import Axios from "axios";
import OrderTrackingModal from "./OrderTrackingModal";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import Image from "next/image";
import { CheckSquare, Square, Package } from "lucide-react";

interface Order {
  id: string;
  _id?: string;
  status: string;
  totalPrice?: number;
  grandTotal?: number;
  totalAmount?: number;
  originalAmount?: number;
  discount?: number;
  discountApplied?: number;
  paymentMethod?: string;
  shippingCost?: number;
  deliveryCharges?: number;
  taxAmount?: number;
  cgst?: number;
  sgst?: number;
  igst?: number;
  awbNumber?: string;
  courierName?: string;
  shippingDetails: {
    fullName: string;
  };
  items?: any[];
}

interface ShipOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: Order | null;
  onShipSuccess: () => void;
  initialDeliveryMode?: "shiprocket" | "self";
}

const ShipOrderModal: React.FC<ShipOrderModalProps> = ({
  isOpen,
  onClose,
  order,
  onShipSuccess,
  initialDeliveryMode = "shiprocket",
}) => {
  const authUser = useSelector((state: RootState) => state.auth.user);
  const [deliveryMode, setDeliveryMode] = useState<"shiprocket" | "self">("shiprocket");
  const [courierName, setCourierName] = useState("");
  const [awbNumber, setAwbNumber] = useState("");
  const [trackingLink, setTrackingLink] = useState("");
  const [loading, setLoading] = useState(false);
  const [ratesLoading, setRatesLoading] = useState(false);

  // ── Item-level dispatch selection ───────────────────────────────────────
  const allItems: any[] = useMemo(() => order?.items || [], [order]);

  const dispatchableItems = useMemo(
    () => allItems.filter((it) => !it.isRefunded && it.itemStatus !== "shipped" && it.itemStatus !== "delivered"),
    [allItems]
  );

  const getItemId = (item: any) => String(item?.id || item?._id || "");

  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);

  // Pre-select all dispatchable items whenever modal opens or order changes
  useEffect(() => {
    if (isOpen) {
      setSelectedItemIds(dispatchableItems.map(getItemId).filter(Boolean));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, order?._id, order?.id]);

  const allSelected =
    dispatchableItems.length > 0 &&
    dispatchableItems.every((it) => selectedItemIds.includes(getItemId(it)));

  const toggleItem = (itemId: string) => {
    setSelectedItemIds((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  };

  const toggleAll = () => {
    if (allSelected) setSelectedItemIds([]);
    else setSelectedItemIds(dispatchableItems.map(getItemId).filter(Boolean));
  };

  const getItemImage = (item: any): string | null => {
    if (Array.isArray(item?.productImage) && item.productImage.length > 0)
      return item.productImage[0];
    if (typeof item?.productImage === "string" && item.productImage) return item.productImage;
    return null;
  };
  // ────────────────────────────────────────────────────────────────────────

  const WEIGHT_SLABS: { label: string; value: number }[] = [
    { label: "250g", value: 0.25 },
    { label: "500g", value: 0.5 },
    { label: "1kg", value: 1 },
    { label: "2kg", value: 2 },
    { label: "5kg", value: 5 },
  ];
  const [selectedWeight, setSelectedWeight] = useState<number>(0.5);

  interface CourierOption {
    id: number;
    courierName: string;
    rate: number;
    estimatedDays: string;
    isSurface?: boolean;
    cod?: boolean;
    recommended?: boolean;
  }
  const [couriers, setCouriers] = useState<CourierOption[]>([]);
  const [selectedCourierId, setSelectedCourierId] = useState<number | null>(null);
  const [showTracking, setShowTracking] = useState(false);

  useEffect(() => {
    if (isOpen && order && deliveryMode === "shiprocket") {
      setCouriers([]);
      setSelectedCourierId(null);
      fetchCourierRates(selectedWeight);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, order, deliveryMode]);

  useEffect(() => {
    if (isOpen && order && deliveryMode === "shiprocket") {
      fetchCourierRates(selectedWeight);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedWeight]);

  const fetchCourierRates = async (weight: number) => {
    if (!order) return;

    setRatesLoading(true);
    try {
      const response = await Axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/courier/serviceability/${order.id || order._id}`,
        {
          params: { weight },
          withCredentials: true,
        }
      );

      if (response.data.success) {
        const list: CourierOption[] = response.data.data?.couriers || [];
        setCouriers(list);
        const recommended = list.find((c) => c.recommended);
        setSelectedCourierId(recommended?.id ?? (list.length > 0 ? list[0].id : null));
      }
    } catch (error) {
      console.error("Failed to fetch courier rates:", error);
      setCouriers([]);
      setSelectedCourierId(null);
    } finally {
      setRatesLoading(false);
    }
  };

  const handleShiprocketRequest = async () => {
    if (!order) return;
    
    setLoading(true);
    try {
      const sellerEmail = authUser?.email || "";
      const [orderResponse, sellerResponse] = await Promise.all([
        Axios.get(
          `${process.env.NEXT_PUBLIC_API_URL}/checkout/${order.id || order._id}`,
          {
            withCredentials: true,
          }
        ),
        Axios.get(
          `${process.env.NEXT_PUBLIC_API_URL}/seller/profile/${sellerEmail}`,
          {
            withCredentials: true,
          }
        ),
      ]);

      const orderData = orderResponse.data.data;
      if (!orderData) {
        throw new Error("Order details not found");
      }

      const seller = sellerResponse.data.data;
      
      if (!seller?.brand?.address) {
        throw new Error("Seller address not found. Please update your profile with complete address details.");
      }
      
      const extractPincode = (address: string) => {
        const pincodeMatch = address.match(/\b\d{6}\b/);
        return pincodeMatch ? pincodeMatch[0] : null;
      };
      
      const customerPincode = orderData.shippingDetails.pincode || 
                            orderData.shippingDetails.postalCode || 
                            extractPincode(orderData.shippingDetails.address || "");
      
      const sellerPincode = seller.brand.address.postalCode;
      
      if (!customerPincode) {
        throw new Error("Customer pincode not found in shipping details");
      }
      
      if (!sellerPincode) {
        throw new Error("Seller pincode not found. Please update your address with pincode.");
      }
      
      const courierPayload = {
        orderId: orderData.id || orderData._id,
        customer: {
          fullName: orderData.shippingDetails.fullName,
          phone: orderData.shippingDetails.phone,
          email: orderData.shippingDetails.email || orderData.userEmail,
          address: orderData.shippingDetails.address,
          city: orderData.shippingDetails.city,
          district: orderData.shippingDetails.district || orderData.shippingDetails.city || "Unknown",
          country: orderData.shippingDetails.country || "India",
          pincode: customerPincode,
          deliveryNote: orderData.shippingDetails.deliveryNote || "",
        },
        seller: {
          name: seller?.brand?.name || "Seller",
          email: seller?.userEmail || authUser?.email || "",
          phone: seller?.brand?.phone || "",
          address: seller?.brand?.address?.streetAddress || "",
          city: seller?.brand?.address?.city || "Unknown",
          state: seller?.brand?.address?.state || "Unknown",
          country: "India",
          pincode: sellerPincode,
          location: seller?.brand?.address?.streetAddress || "",
          whatsapp: seller?.brand?.whatsapp || "",
          socialLinks: {
            facebook: seller?.brand?.socialLinks?.facebook || "",
            instagram: seller?.brand?.socialLinks?.instagram || "",
          },
        },
        codAmount: Number(
          orderData.grandTotal ?? orderData.totalAmount ?? orderData.totalPrice ?? 0
        ),
        orderItems: orderData.items
          .filter((item: any) => selectedItemIds.includes(String(item._id || item.id)))
          .map((item: any) => ({
            productName: item?.name || "Unknown Product",
            quantity: item?.quantity || 1,
            price: item?.price || 0,
            color: item?.color || "Not specified",
            size: item?.size || "Not specified",
            productImage: Array.isArray(item.productImage)
              ? item.productImage
              : [item.productImage || "No image available"],
          })),
        weight: selectedWeight,
        courierId: selectedCourierId || undefined,
        courierRate: couriers.find((c) => c.id === selectedCourierId)?.rate || undefined,
        courierName: couriers.find((c) => c.id === selectedCourierId)?.courierName || undefined,
      };
      
      const response = await Axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/courier/request`,
        courierPayload,
        {
          withCredentials: true,
        }
      );

      const trackingLinked = Boolean(response.data?.trackingLinked);

      if (trackingLinked) {
        try {
          const courierData = response.data?.data;
          const awbNumber = courierData?.trackingId || courierData?.responsePayload?.awb_code;
          const shiprocketId = courierData?.responsePayload?.order_id;
          const chosenCourier = couriers.find((c) => c.id === selectedCourierId);

          await Axios.patch(
            `${process.env.NEXT_PUBLIC_API_URL}/checkout/partial-dispatch/${order.id || order._id}`,
            {
              itemIds: selectedItemIds,
              awbNumber,
              shiprocketOrderId: shiprocketId,
              courierName: chosenCourier?.courierName || courierData?.courierName,
              deliveryCost: chosenCourier?.rate,
            },
            {
              withCredentials: true,
            }
          );
        } catch (updateError) {
          console.error('Failed to update order with Shiprocket info:', updateError);
        }

        toast.success("Courier requested successfully!");
      } else {
        toast.info(
          response.data?.message ||
            "Courier request sent, but tracking details haven't come back yet. Check back shortly."
        );
      }

      onShipSuccess();
      onClose();
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || error?.message || "Failed to request courier";
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleSelfDelivery = async () => {
    if (!order || !courierName.trim() || !awbNumber.trim()) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (selectedItemIds.length === 0) {
      toast.error("Please select at least 1 product to dispatch");
      return;
    }
    
    setLoading(true);
    try {
      await Axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout/partial-dispatch/${order.id || order._id}`,
        {
          itemIds: selectedItemIds,
          courierName: courierName.trim(),
          awbNumber: awbNumber.trim(),
          trackingLink: trackingLink.trim() || undefined,
        },
        {
          withCredentials: true,
        }
      );
      
      const isAll = dispatchableItems.length > 0 && selectedItemIds.length === dispatchableItems.length;
      toast.success(
        isAll
          ? "All selected products marked as shipped successfully!"
          : `${selectedItemIds.length} product(s) marked as shipped! (Remaining products stay pending)`
      );
      onShipSuccess();
      onClose();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to ship order");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setCourierName("");
    setAwbNumber("");
    setTrackingLink("");
    setDeliveryMode(initialDeliveryMode);
    setSelectedWeight(0.5);
    setCouriers([]);
    setSelectedCourierId(null);
  };

  useEffect(() => {
    if (isOpen) {
      setDeliveryMode(initialDeliveryMode);
    }
  }, [isOpen, initialDeliveryMode]);

  const handleClose = () => {
    resetForm();
    onClose();
  };

  if (!isOpen || !order) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-3 sm:p-4">
      <div className="bg-white rounded-xl p-5 sm:p-6 w-full max-w-lg mx-auto max-h-[92vh] overflow-y-auto shadow-2xl">
        <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-100">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-gray-900">Ship Order #{(order.id || order._id || 'N/A').toString().slice(-6)}</h2>
            <p className="text-xs text-gray-500">Select which products to dispatch in this shipment</p>
          </div>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 p-1 text-lg leading-none"
          >
            ✕
          </button>
        </div>

        {/* ── Products to Dispatch Checklist ── */}
        <div className="mb-4 bg-slate-50 p-3.5 rounded-lg border border-slate-200">
          <div className="flex justify-between items-center mb-2.5">
            <div className="flex items-center gap-1.5">
              <Package className="w-4 h-4 text-blue-600" />
              <span className="text-xs sm:text-sm font-bold text-gray-800">
                Products to Dispatch ({selectedItemIds.length}/{dispatchableItems.length} selected)
              </span>
            </div>
            {dispatchableItems.length > 1 && (
              <button
                type="button"
                onClick={toggleAll}
                className="text-xs text-blue-600 hover:text-blue-800 font-semibold"
              >
                {allSelected ? "Deselect All" : "Select All"}
              </button>
            )}
          </div>

          <div className="divide-y divide-gray-200 max-h-56 overflow-y-auto bg-white rounded-md border border-gray-200 shadow-2xs">
            {allItems.length === 0 ? (
              <p className="text-xs text-gray-500 p-3 text-center">No products found in this order.</p>
            ) : (
              allItems.map((item: any, idx: number) => {
                const id = getItemId(item);
                const isShipped = item.itemStatus === "shipped" || item.itemStatus === "delivered";
                const isRefunded = item.isRefunded === true;
                const isSelected = selectedItemIds.includes(id);
                const isSelectable = !isShipped && !isRefunded;
                const img = getItemImage(item);

                return (
                  <div
                    key={id || idx}
                    onClick={() => isSelectable && toggleItem(id)}
                    className={`p-2.5 flex items-center gap-3 transition select-none ${
                      isSelectable ? "cursor-pointer hover:bg-blue-50/60" : "opacity-60 bg-gray-50 cursor-not-allowed"
                    } ${isSelected && isSelectable ? "bg-blue-50/40" : ""}`}
                  >
                    {isSelectable ? (
                      <div className="shrink-0">
                        {isSelected ? (
                          <CheckSquare className="w-5 h-5 text-blue-600" />
                        ) : (
                          <Square className="w-5 h-5 text-gray-300 hover:text-gray-400" />
                        )}
                      </div>
                    ) : (
                      <div className="shrink-0 w-5 h-5" />
                    )}

                    {img ? (
                      <Image
                        src={img}
                        alt={item.name || ""}
                        width={36}
                        height={36}
                        className="rounded object-cover border border-gray-200 shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded bg-gray-100 flex items-center justify-center shrink-0">
                        <Package className="w-4 h-4 text-gray-400" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-900 truncate">
                        {item.name || item.productName || "Product"}
                      </p>
                      <p className="text-[11px] text-gray-500">
                        Qty: <strong className="text-gray-700">{item.quantity || 1}</strong> · ₹{Number(item.price || 0).toFixed(2)}
                        {item.color ? ` · ${item.color}` : ""}
                        {item.size ? ` · Size: ${item.size}` : ""}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      {isShipped ? (
                        <span className="text-[10px] bg-green-100 text-green-700 border border-green-200 px-2 py-0.5 rounded-full font-semibold">
                          ✓ Already Shipped
                        </span>
                      ) : isRefunded ? (
                        <span className="text-[10px] bg-purple-100 text-purple-700 border border-purple-200 px-2 py-0.5 rounded-full font-semibold">
                          Refunded
                        </span>
                      ) : isSelected ? (
                        <span className="text-[10px] bg-blue-100 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full font-bold">
                          ✓ Dispatched Now
                        </span>
                      ) : (
                        <span className="text-[10px] bg-amber-100 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full font-semibold">
                          ⏳ Keep Pending
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {dispatchableItems.length > 0 && selectedItemIds.length < dispatchableItems.length && (
            <div className="text-[11px] text-amber-800 mt-2 font-medium bg-amber-50 p-2 rounded-md border border-amber-200 flex items-center gap-1.5">
              <span>⚠️</span>
              <span>
                <strong>Partial Dispatch:</strong> Only {selectedItemIds.length} product(s) will be shipped now. The remaining {dispatchableItems.length - selectedItemIds.length} product(s) will stay pending for later dispatch.
              </span>
            </div>
          )}
          {dispatchableItems.length > 0 && selectedItemIds.length === 0 && (
            <p className="text-[11px] text-rose-600 mt-1.5 font-semibold">
              * Please select at least 1 product to dispatch.
            </p>
          )}
        </div>

        <div className="mb-4 bg-gray-50 p-3.5 rounded-lg border border-gray-200">
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-xs text-gray-500">Customer:</span>
            <span className="text-sm font-medium text-gray-900">{order.shippingDetails?.fullName || "Customer"}</span>
          </div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs text-gray-500">Payment Mode:</span>
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
              (order.paymentMethod || "").toLowerCase() === "cod"
                ? "bg-amber-100 text-amber-800"
                : "bg-green-100 text-green-800"
            }`}>
              {(order.paymentMethod || "").toLowerCase() === "cod" ? "Cash on Delivery (COD)" : (order.paymentMethod || "Prepaid")}
            </span>
          </div>

          <div className="bg-white p-2.5 rounded border border-gray-200 space-y-1 mb-2 text-xs">
            <div className="flex justify-between text-gray-600">
              <span>Items Subtotal:</span>
              <span>₹{(order.totalAmount || order.totalPrice || 0).toFixed(2)}</span>
            </div>
            {Boolean(order.discount || order.discountApplied) && (
              <div className="flex justify-between text-green-600">
                <span>Discount:</span>
                <span>-₹{(order.discount || order.discountApplied || 0).toFixed(2)}</span>
              </div>
            )}
            {Boolean(order.taxAmount || order.igst || (order.cgst || 0) + (order.sgst || 0)) && (
              <div className="flex justify-between text-gray-600">
                <span>GST / Taxes:</span>
                <span>+₹{(order.taxAmount || order.igst || ((order.cgst || 0) + (order.sgst || 0)) || 0).toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-gray-600">
              <span>Shipping Charges:</span>
              <span className={(order.shippingCost || order.deliveryCharges) ? "font-medium text-gray-900" : "text-green-600 font-medium"}>
                {(order.shippingCost || order.deliveryCharges) ? `+₹${(order.shippingCost || order.deliveryCharges || 0).toFixed(2)}` : "FREE"}
              </span>
            </div>
          </div>

          <div className="flex justify-between items-center pt-1.5 border-t border-gray-200">
            <span className="text-sm font-semibold text-gray-800">
              {(order.paymentMethod || "").toLowerCase() === "cod" ? "Collectible COD Amount:" : "Final Total Amount:"}
            </span>
            <span className="text-base font-bold text-orange-600">
              ₹{(order.grandTotal ?? order.totalAmount ?? order.totalPrice ?? 0).toFixed(2)}
            </span>
          </div>
          {(order.awbNumber || order.status === "shipped") && (
            <button
              onClick={() => setShowTracking(true)}
              className="mt-2.5 text-xs bg-blue-100 hover:bg-blue-200 text-blue-800 px-3 py-1.5 rounded-md font-medium w-full"
            >
              📦 Track Order
            </button>
          )}
        </div>

        {initialDeliveryMode === "shiprocket" ? (
          <div className="mb-6">
            <label className="block text-sm font-medium mb-2">Choose Delivery Method</label>
            <div className="flex gap-4">
              <label className="flex items-center">
                <input
                  type="radio"
                  value="shiprocket"
                  checked={deliveryMode === "shiprocket"}
                  onChange={(e) => setDeliveryMode(e.target.value as "shiprocket")}
                  className="mr-2"
                />
                Shiprocket (Recommended)
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  value="self"
                  checked={deliveryMode === "self"}
                  onChange={(e) => setDeliveryMode(e.target.value as "self")}
                  className="mr-2"
                />
                Self Delivery
              </label>
            </div>
            <p className="text-xs text-gray-500 mt-1">Shiprocket provides automated tracking and customer notifications</p>
          </div>
        ) : (
          <div className="mb-6">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <p className="text-sm font-medium text-yellow-800">⚠️ Self Delivery Mode</p>
              <p className="text-xs text-yellow-600">Manual tracking required. Consider Shiprocket for better customer experience.</p>
            </div>
          </div>
        )}

        {deliveryMode === "shiprocket" ? (
          <div className="mb-6">
            <label className="block text-sm font-medium mb-2">Package Weight</label>
            <div className="flex flex-wrap gap-2 mb-4">
              {WEIGHT_SLABS.map((slab) => (
                <button
                  key={slab.value}
                  type="button"
                  onClick={() => setSelectedWeight(slab.value)}
                  className={`px-3 py-1 rounded-md text-sm border ${
                    selectedWeight === slab.value
                      ? "bg-orange-500 text-white border-orange-500"
                      : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  {slab.label}
                </button>
              ))}
            </div>

            <label className="block text-sm font-medium mb-2">Choose Courier</label>
            {ratesLoading ? (
              <div className="bg-gray-50 p-3 rounded-md mb-4">
                <p className="text-sm text-gray-500">Loading courier rates...</p>
              </div>
            ) : couriers.length > 0 ? (
              <div className="space-y-2 mb-4 max-h-56 overflow-y-auto">
                {couriers.map((c) => (
                  <label
                    key={c.id}
                    className={`flex items-center justify-between p-3 rounded-md border cursor-pointer ${
                      selectedCourierId === c.id ? "border-orange-500 bg-orange-50" : "border-gray-200 bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="courier"
                        checked={selectedCourierId === c.id}
                        onChange={() => setSelectedCourierId(c.id)}
                      />
                      <div>
                        <p className="text-sm font-medium flex items-center gap-1.5">
                          {c.courierName}
                          {c.recommended && (
                            <span className="text-[10px] font-semibold uppercase tracking-wide bg-green-100 text-green-700 px-1.5 py-0.5 rounded">
                              Recommended
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-gray-500">
                          ETD: {c.estimatedDays}{c.isSurface ? " · Surface" : ""}
                        </p>
                      </div>
                    </div>
                    <p className="text-sm font-semibold">₹{c.rate}</p>
                  </label>
                ))}
              </div>
            ) : (
              <div className="bg-gray-50 p-3 rounded-md mb-4">
                <p className="text-sm text-gray-500">No couriers serviceable for this weight/route.</p>
              </div>
            )}
            <button
              onClick={handleShiprocketRequest}
              disabled={loading || ratesLoading || selectedCourierId === null || selectedItemIds.length === 0}
              className="w-full bg-orange-500 text-white py-2.5 px-4 rounded-md hover:bg-orange-600 disabled:opacity-50 font-semibold text-sm transition"
            >
              {loading
                ? "Requesting..."
                : selectedItemIds.length === dispatchableItems.length
                ? "Request Courier (All Products)"
                : `Request Courier (${selectedItemIds.length} of ${dispatchableItems.length} Products)`}
            </button>
          </div>
        ) : (
          <div className="mb-6 space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                Courier Partner Name *
              </label>
              <input
                type="text"
                value={courierName}
                onChange={(e) => setCourierName(e.target.value)}
                placeholder="e.g., DTDC, Blue Dart, Delhivery"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                AWB / Tracking Number *
              </label>
              <input
                type="text"
                value={awbNumber}
                onChange={(e) => setAwbNumber(e.target.value)}
                placeholder="Enter tracking number"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Tracking Link (Optional)
              </label>
              <input
                type="url"
                value={trackingLink}
                onChange={(e) => setTrackingLink(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <button
              onClick={handleSelfDelivery}
              disabled={loading || !courierName.trim() || !awbNumber.trim() || selectedItemIds.length === 0}
              className="w-full bg-purple-600 text-white py-2.5 px-4 rounded-md hover:bg-purple-700 disabled:opacity-50 font-semibold text-sm transition"
            >
              {loading
                ? "Processing..."
                : selectedItemIds.length === dispatchableItems.length
                ? "Mark as Shipped (All Products)"
                : `Dispatch ${selectedItemIds.length} of ${dispatchableItems.length} Products`}
            </button>
          </div>
        )}

        <button
          onClick={handleClose}
          className="w-full bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400"
        >
          Cancel
        </button>
      </div>
      
      <OrderTrackingModal
        isOpen={showTracking}
        onClose={() => setShowTracking(false)}
        orderId={order.id || order._id || ""}
        awbNumber={order.awbNumber}
      />
    </div>
  );
};

export default ShipOrderModal;