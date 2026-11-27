"use client";

import React, { useState, useEffect } from 'react';
import { Percent, Tag, Gift, X } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { formatPrice } from '@/lib/utils/productUtils';
import { formatDate } from '@/lib/utils/date';

interface CartItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
}

interface Discount {
  _id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  productId: string;
  productName: string;
  isActive: boolean;
  usageLimit?: number;
  usedCount: number;
  startsAt?: Date;
  expiresAt?: Date;
}

interface AppliedCoupon {
  _id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  productName: string;
}

interface DiscountSectionProps {
  cartItems: CartItem[];
  onDiscountChange: (totalDiscount: number, appliedCoupons: { [key: string]: AppliedCoupon }) => void;
}

export default function DiscountSection({ cartItems, onDiscountChange }: DiscountSectionProps) {
  const [availableDiscounts, setAvailableDiscounts] = useState<Discount[]>([]);
  const [appliedCoupons, setAppliedCoupons] = useState<{ [key: string]: AppliedCoupon }>({});
  const [couponCode, setCouponCode] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [showAllDiscounts, setShowAllDiscounts] = useState(false);

  useEffect(() => {
    const fetchDiscounts = async () => {
      if (cartItems.length === 0) return;

      try {
        const discounts: Discount[] = [];
        for (const item of cartItems) {
          try {
            const response = await axios.get(
              `${process.env.NEXT_PUBLIC_API_URL}/coupon/product/${item.productId}`
            );
            if (response.data.success && response.data.data.length > 0) {
              discounts.push(...response.data.data.map((coupon: any) => ({
                ...coupon,
                productName: item.name,
                productId: item.productId
              })));
            }
          } catch (error) {
          }
        }
        setAvailableDiscounts(discounts);
      } catch (error) {

      }
    };

    fetchDiscounts();
  }, [cartItems]);

  useEffect(() => {
    const calculateTotalDiscount = () => {
      let totalDiscount = 0;

      Object.entries(appliedCoupons).forEach(([productId, coupon]) => {
        const cartItem = cartItems.find(item => item.productId === productId);
        if (cartItem) {
          if (coupon.discountType === 'percentage') {
            totalDiscount += (cartItem.price * cartItem.quantity * coupon.discountValue) / 100;
          } else {
            totalDiscount += Math.min(coupon.discountValue, cartItem.price * cartItem.quantity);
          }
        }
      });

      onDiscountChange(totalDiscount, appliedCoupons);
    };

    calculateTotalDiscount();
  }, [appliedCoupons, cartItems, onDiscountChange]);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      toast.error('Please enter a coupon code');
      return;
    }

    setCouponLoading(true);
    try {
      let couponApplied = false;

      for (const item of cartItems) {
        if (appliedCoupons[item.productId]) continue;

        try {
          const response = await axios.post(
            `${process.env.NEXT_PUBLIC_API_URL}/coupon/apply`,
            {
              code: couponCode.toUpperCase(),
              productId: item.productId
            }
          );

          if (response.data.success) {
            setAppliedCoupons(prev => ({
              ...prev,
              [item.productId]: {
                ...response.data.data,
                productName: item.name
              }
            }));
            couponApplied = true;
            toast.success(`Coupon applied to ${item.name}!`);
            setCouponCode('');
            break;
          }
        } catch (error) {
        }
      }

      if (!couponApplied) {
        toast.error('Invalid coupon code or not applicable to cart items');
      }
    } catch (error) {
      toast.error('Error applying coupon');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = (productId: string) => {
    const updatedCoupons = { ...appliedCoupons };
    delete updatedCoupons[productId];
    setAppliedCoupons(updatedCoupons);
    toast.success('Coupon removed');
  };

  const handleApplyAvailableDiscount = async (discount: Discount) => {
    if (appliedCoupons[discount.productId]) {
      toast.error('A coupon is already applied to this product');
      return;
    }

    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/coupon/apply`,
        {
          code: discount.code,
          productId: discount.productId
        }
      );

      if (response.data.success) {
        setAppliedCoupons(prev => ({
          ...prev,
          [discount.productId]: {
            ...response.data.data,
            productName: discount.productName
          }
        }));
        toast.success(`${discount.code} applied to ${discount.productName}!`);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error applying discount');
    }
  };

  return (
    <div className="border-t pt-4">
      <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2">
        <Gift className="text-orange-500" size={20} />
        Discounts & Offers
      </h3>

      {availableDiscounts.length > 0 && (
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-medium text-gray-600">Available Discounts:</h4>
            {availableDiscounts.length > 3 && (
              <button
                onClick={() => setShowAllDiscounts(!showAllDiscounts)}
                className="text-xs text-blue-600 hover:text-blue-800"
              >
                {showAllDiscounts ? 'Show Less' : `Show All (${availableDiscounts.length})`}
              </button>
            )}
          </div>
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {(showAllDiscounts ? availableDiscounts : availableDiscounts.slice(0, 3)).map((discount, index) => (
              <div key={index} className="bg-green-50 border border-green-200 rounded-lg p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Tag className="text-green-600" size={14} />
                    <span className="font-medium text-green-800">{discount.code}</span>
                    <span className="text-green-600 text-sm">
                      {discount.discountType === 'percentage'
                        ? `${discount.discountValue}% OFF`
                        : `₹${formatPrice(discount.discountValue)} OFF`}
                    </span>
                  </div>
                  {!appliedCoupons[discount.productId] && (
                    <button
                      onClick={() => handleApplyAvailableDiscount(discount)}
                      className="text-xs bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700"
                    >
                      Apply
                    </button>
                  )}
                </div>
                <p className="text-green-700 text-xs mt-1">On {discount.productName}</p>
                {discount.expiresAt && (
                  <p className="text-green-600 text-xs">
                    Expires: {formatDate(discount.expiresAt)}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-4">
        <div className="flex items-center gap-2 mb-3">
          <Percent className="text-accent-orange-dark" size={16} />
          <span className="font-medium text-orange-800">Apply Coupon Code</span>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
            placeholder="Enter coupon code"
            className="flex-1 px-3 py-2 border border-orange-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
            onKeyPress={(e) => e.key === 'Enter' && handleApplyCoupon()}
          />
          <button
            onClick={handleApplyCoupon}
            disabled={couponLoading || !couponCode.trim()}
            className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
          >
            {couponLoading ? 'Applying...' : 'Apply'}
          </button>
        </div>
      </div>

      {Object.keys(appliedCoupons).length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-gray-600 mb-2">Applied Coupons:</h4>
          <div className="space-y-2">
            {Object.entries(appliedCoupons).map(([productId, coupon]: [string, AppliedCoupon]) => {
              const cartItem = cartItems.find(item => item.productId === productId);
              const discountAmount = cartItem ? (
                coupon.discountType === 'percentage'
                  ? (cartItem.price * cartItem.quantity * coupon.discountValue) / 100
                  : Math.min(coupon.discountValue, cartItem.price * cartItem.quantity)
              ) : 0;

              return (
                <div key={productId} className="bg-green-50 border border-green-200 rounded-lg p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Tag className="text-green-600" size={14} />
                      <span className="font-medium text-green-800">{coupon.code}</span>
                      <span className="text-green-600 text-sm">
                        {coupon.discountType === 'percentage'
                          ? `${coupon.discountValue}% OFF`
                          : `₹${formatPrice(coupon.discountValue)} OFF`}
                      </span>
                    </div>
                    <button
                      onClick={() => handleRemoveCoupon(productId)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <div className="flex justify-between items-center mt-1">
                    <p className="text-green-700 text-xs">Applied to {coupon.productName}</p>
                    <p className="text-green-600 text-sm font-medium">
                      Save ₹{formatPrice(discountAmount)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}