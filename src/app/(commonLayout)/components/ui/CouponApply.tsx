"use client";

import { useState } from "react";
import { Percent, Check, X } from "lucide-react";
import axios from "axios";
import { formatPrice } from "@/lib/utils/productUtils";

interface CouponApplyProps {
  productId: string;
  originalPrice: number;
  onDiscountApplied: (discountedPrice: number, couponCode: string) => void;
  onDiscountRemoved: () => void;
}

interface AppliedCoupon {
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
}

export default function CouponApply({
  productId,
  originalPrice,
  onDiscountApplied,
  onDiscountRemoved
}: CouponApplyProps) {
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const calculateDiscountedPrice = (coupon: AppliedCoupon) => {
    if (coupon.discountType === "percentage") {
      return originalPrice - (originalPrice * coupon.discountValue) / 100;
    } else {
      return originalPrice - coupon.discountValue;
    }
  };

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;

    setLoading(true);
    setError("");

    try {
      const response = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/coupon/apply`, {
        code: couponCode.toUpperCase(),
        productId
      });

      const coupon = response.data.data;
      const discountedPrice = calculateDiscountedPrice(coupon);

      setAppliedCoupon(coupon);
      onDiscountApplied(discountedPrice, coupon.code);
      setCouponCode("");
    } catch (error: any) {
      setError(error.response?.data?.message || "Invalid coupon code");
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    onDiscountRemoved();
    setError("");
  };

  return (
    <div className="border rounded-lg p-4 bg-gray-50">
      <div className="flex items-center gap-2 mb-3">
        <Percent className="text-[#F6550C]" size={20} />
        <h3 className="font-semibold">Apply Discount Coupon</h3>
      </div>

      {!appliedCoupon ? (
        <div className="space-y-3">
          <div className="flex gap-2">
            <input
              id="coupon-code-input"
              name="couponCode"
              type="text"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              placeholder="Enter coupon code"
              className="flex-1 px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#F6550C]"
            />
            <button
              onClick={handleApplyCoupon}
              disabled={loading || !couponCode.trim()}
              className="px-4 py-2 bg-[#F6550C] text-white rounded-lg hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Applying..." : "Apply"}
            </button>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-red-600 text-sm">
              <X size={16} />
              {error}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between bg-green-50 p-3 rounded-lg border border-green-200">
            <div className="flex items-center gap-2">
              <Check className="text-green-600" size={16} />
              <span className="font-medium text-green-800">
                Coupon "{appliedCoupon.code}" applied!
              </span>
            </div>
            <button
              onClick={handleRemoveCoupon}
              aria-label="Remove coupon"
              className="text-red-600 hover:text-red-800"
            >
              <X size={16} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-600">Original Price:</p>
              <p className="font-semibold">₹{formatPrice(originalPrice)}</p>
            </div>
            <div>
              <p className="text-gray-600">Discount:</p>
              <p className="font-semibold text-[#F6550C]">
                {appliedCoupon.discountType === "percentage"
                  ? `${appliedCoupon.discountValue}%`
                  : `₹${formatPrice(appliedCoupon.discountValue)}`}
              </p>
            </div>
            <div className="col-span-2">
              <p className="text-gray-600">Final Price:</p>
              <p className="font-bold text-green-600 text-lg">
                ₹{formatPrice(calculateDiscountedPrice(appliedCoupon))}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}