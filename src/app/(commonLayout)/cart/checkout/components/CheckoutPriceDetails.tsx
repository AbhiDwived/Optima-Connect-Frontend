"use client";

import React from "react";
import { Tag } from "lucide-react";
import { formatPrice, roundOff } from "@/lib/utils/productUtils";

interface CartItemSummary {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  sellerEmail: string;
  originalPrice?: number;
}

interface ProductTaxInfo {
  _id: string | { $oid: string };
  gstRate?: number;
}

interface CheckoutPriceDetailsProps {
  cartItems: CartItemSummary[];
  totalAmount: number;
  discountedTotal: number;
  totalDiscount: number;
  taxAmount: number;
  shippingCost: number;
  shiprocketCharges: number;
  buyerState?: string;
  sellerStates: Record<string, string>;
  fetchedProducts: ProductTaxInfo[];
}

export const CheckoutPriceDetails: React.FC<CheckoutPriceDetailsProps> = ({
  cartItems,
  totalAmount,
  discountedTotal,
  totalDiscount,
  taxAmount,
  shippingCost,
  shiprocketCharges,
  buyerState,
  sellerStates,
  fetchedProducts,
}) => {
  const originalTotal = cartItems.reduce(
    (total, item) => total + (item.originalPrice || item.price) * item.quantity,
    0
  );
  const totalItemCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const productDiscount = originalTotal - totalAmount;
  // Taxable value is the pre-coupon product subtotal + delivery; coupon reduces the
  // final payable directly so GST is not recalculated on the reduced amount.
  const taxableAmount = totalAmount + shippingCost + shiprocketCharges;
  const finalPayable = roundOff(discountedTotal + taxAmount + shippingCost + shiprocketCharges);
  const totalSavings = productDiscount + totalDiscount;

  // GST derived so: taxableAmount + displayedGst - couponDiscount = finalPayable
  // → displayedGst = finalPayable + totalDiscount - roundedTaxable
  const roundedTaxable = Math.round(taxableAmount);
  const displayedGst = Math.max(0, finalPayable + totalDiscount - roundedTaxable);
  const displayedCgst = Math.round(displayedGst / 2);
  const displayedSgst = displayedGst - displayedCgst;

  return (
    <div className="mt-6 border-t pt-4">
      <h3 className="text-lg font-semibold text-gray-700 mb-4">Price Details</h3>

      <div className="space-y-3 text-sm">
        <div className="flex justify-between items-center">
          <span className="text-gray-600">Original Price ({totalItemCount} items)</span>
          <span className="font-medium">₹{formatPrice(originalTotal)}</span>
        </div>

        {productDiscount > 0 && (
          <div className="flex justify-between items-center text-red-600">
            <span>Product Discount</span>
            <span>-₹{formatPrice(productDiscount)}</span>
          </div>
        )}

        <div className="flex justify-between items-center font-medium border-t pt-2">
          <span>Subtotal</span>
          <span>₹{formatPrice(totalAmount)}</span>
        </div>

        <div className="flex justify-between items-center">
          <div className="flex flex-col">
            <span className="text-gray-600">Delivery Charges</span>
            {shippingCost > 0 && (
              <span className="text-[11px] text-gray-500">Taxable (+18% GST below)</span>
            )}
          </div>
          <span className={shippingCost === 0 ? "text-green-600 font-medium" : "font-medium"}>
            {shippingCost === 0 ? "FREE" : `₹${formatPrice(shippingCost)}`}
          </span>
        </div>

        <div className="flex justify-between items-center font-medium bg-gray-50 px-2 py-1 rounded">
          <span>Taxable Value (Incl. Delivery)</span>
          <span>₹{formatPrice(taxableAmount)}</span>
        </div>

        {taxAmount > 0 && (
          <div className="space-y-1">
            {(() => {
              const firstItem = cartItems[0];
              const sellerState = firstItem ? sellerStates[firstItem.sellerEmail] : null;
              const isIntrastate = buyerState && sellerState && buyerState === sellerState;

              if (!buyerState) {
                return (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">GST (18%)</span>
                    <span>₹{formatPrice(displayedGst)}</span>
                  </div>
                );
              }

              let totalGstRate = 0;
              let validItems = 0;

              cartItems.forEach((item) => {
                const product = fetchedProducts.find((p) => {
                  const productId =
                    typeof p._id === "object" && "$oid" in p._id ? p._id.$oid : p._id;
                  return productId === item.productId;
                });

                if (product && product.gstRate !== undefined) {
                  totalGstRate += product.gstRate;
                  validItems++;
                }
              });

              const avgGstRate = validItems > 0 ? Math.round(totalGstRate / validItems) : 18;
              const halfRate = avgGstRate / 2;

              if (!isIntrastate || !sellerState) {
                return (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">IGST ({avgGstRate}%)</span>
                    <span>₹{formatPrice(displayedGst)}</span>
                  </div>
                );
              } else {
                return (
                  <>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">CGST ({halfRate}%)</span>
                      <span>₹{formatPrice(displayedCgst)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">SGST ({halfRate}%)</span>
                      <span>₹{formatPrice(displayedSgst)}</span>
                    </div>
                  </>
                );
              }
            })()}
          </div>
        )}

        {totalDiscount > 0 && (
          <div className="flex justify-between items-center text-green-600">
            <span className="flex items-center gap-2">
              <Tag size={14} />
              Coupon Discount
            </span>
            <span>-₹{formatPrice(totalDiscount)}</span>
          </div>
        )}

        {totalSavings > 0 && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-3 mt-3">
            <div className="text-center">
              <p className="text-green-800 font-semibold">
                🎉 You saved ₹{formatPrice(totalSavings)} on this order!
              </p>
              <p className="text-green-600 text-xs mt-1">
                Original: ₹{formatPrice(originalTotal + shippingCost + shiprocketCharges)} → Final: ₹
                {formatPrice(finalPayable)}
              </p>
              {productDiscount > 0 && totalDiscount > 0 && (
                <p className="text-green-600 text-xs mt-1">
                  Product savings: ₹{formatPrice(productDiscount)} + Coupon savings: ₹
                  {formatPrice(totalDiscount)}
                </p>
              )}
            </div>
          </div>
        )}

        <div className="flex justify-between items-center font-bold text-lg border-t-2 border-gray-300 pt-3 mt-3 bg-blue-50 px-3 py-2 rounded">
          <span>Final Amount Payable</span>
          <span className="text-blue-600">₹{formatPrice(finalPayable)}</span>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPriceDetails;
