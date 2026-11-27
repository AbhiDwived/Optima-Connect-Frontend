"use client";

import React, { useState, useEffect } from 'react';
import { HiChevronDown, HiChevronUp, HiTag } from 'react-icons/hi';
import { Tag, Gift, Clock } from 'lucide-react';
import axios from 'axios';
import { formatPrice } from '@/lib/utils/productUtils';

interface Discount {
  _id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  isActive: boolean;
  usageLimit?: number;
  usedCount: number;
  startsAt?: Date;
  expiresAt?: Date;
}

interface AvailableOffersProps {
  productId?: string;
}

const AvailableOffers: React.FC<AvailableOffersProps> = ({ productId }) => {
  const [showOffers, setShowOffers] = useState(false);
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);
  const [countdowns, setCountdowns] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    if (!showOffers || hasFetched || !productId) return;
    setHasFetched(true);
    setLoading(true);

    const fetchDiscounts = async () => {
      try {
        const response = await axios.get(
          `${process.env.NEXT_PUBLIC_API_URL}/coupon/product/${productId}`
        );
        if (response.data.success) {
          setDiscounts(response.data.data);
        }
      } catch (error) {
      } finally {
        setLoading(false);
      }
    };

    fetchDiscounts();
  }, [showOffers, hasFetched, productId]);

  useEffect(() => {
    const updateCountdowns = () => {
      const newCountdowns: { [key: string]: string } = {};

      discounts.forEach(discount => {
        if (discount.expiresAt) {
          const now = new Date().getTime();
          const expiry = new Date(discount.expiresAt).getTime();
          const timeLeft = expiry - now;

          if (timeLeft > 0) {
            const hours = Math.floor(timeLeft / (1000 * 60 * 60));
            const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);
            newCountdowns[discount._id] = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
          } else {
            newCountdowns[discount._id] = 'Expired';
          }
        }
      });

      setCountdowns(newCountdowns);
    };

    if (discounts.length > 0) {
      updateCountdowns();
      const interval = setInterval(updateCountdowns, 1000);
      return () => clearInterval(interval);
    }
  }, [discounts]);

  const offers = [
    {
      discount: "₹200",
      minOrder: "₹7,000",
      condition: "Valid for NEW Business Users"
    },
    {
      discount: "₹100",
      minOrder: "₹5,000",
      condition: "Valid for NEW Business Users"
    },
    {
      discount: "₹500",
      minOrder: "₹15,000",
      condition: "Valid for NEW Business Users"
    },
    {
      discount: "₹400",
      minOrder: "₹10,000",
      condition: "Valid for Returning Users"
    }
  ];

  return (
    <>
      {productId && !loading && discounts.length > 0 && (
        <div className="border rounded-lg p-4 bg-gradient-to-r from-green-50 to-blue-50 border-green-200 mb-4">
          <div className="flex items-center gap-2 mb-3">
            <Gift className="text-green-600" size={20} />
            <h3 className="font-semibold text-green-800">Available Offers</h3>
          </div>

          <div className="space-y-3">
            {discounts.map((discount) => (
              <div key={discount._id} className="bg-white border border-green-200 rounded-lg p-3 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Tag className="text-green-600" size={16} />
                    <span className="font-bold text-green-800 text-lg">{discount.code}</span>
                    <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-sm font-medium">
                      {discount.discountType === 'percentage'
                        ? `${discount.discountValue}% OFF`
                        : `₹${formatPrice(discount.discountValue)} OFF`}
                    </span>
                  </div>
                </div>

                <div className="text-sm text-gray-600 space-y-1">
                  {discount.usageLimit && (
                    <div className="flex items-center gap-1">
                      <span>Limited offer:</span>
                      <span className="font-medium">
                        {discount.usageLimit - discount.usedCount} uses remaining
                      </span>
                    </div>
                  )}

                  {discount.expiresAt && countdowns[discount._id] && (
                    <div className="flex items-center gap-1 text-red-600">
                      <Clock size={14} />
                      <span className="font-medium">
                        {countdowns[discount._id] === 'Expired' ? 'Expired' : `Ends in: ${countdowns[discount._id]}`}
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-2 text-xs text-blue-600 font-medium">
                  💡 Apply this code at checkout to save money!
                </div>
              </div>
            ))}
          </div>

          <div className="mt-3 text-center text-sm text-gray-600">
            🛒 Add to cart and apply these codes during checkout
          </div>
        </div>
      )}

      <div className="bg-gradient-to-r from-orange-50 to-orange-100 border border-orange-200 rounded-xl p-4 mt-4">
        <div
          className="flex items-center justify-between cursor-pointer hover:bg-orange-50 rounded-lg p-2 transition-all duration-200"
          onClick={() => setShowOffers(!showOffers)}
        >
          <div className="flex items-center gap-2">
            <HiTag className="w-5 h-5 text-accent-orange-dark" />
            <h3 className="font-bold text-gray-800 text-sm uppercase tracking-wide">AVAILABLE OFFERS</h3>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-accent-orange-dark font-semibold">View Offers</span>
            {showOffers ? (
              <HiChevronUp className="w-4 h-4 text-accent-orange-dark transition-transform duration-200" />
            ) : (
              <HiChevronDown className="w-4 h-4 text-accent-orange-dark transition-transform duration-200" />
            )}
          </div>
        </div>

        {showOffers && (
          <div className="mt-3 space-y-2 animate-in slide-in-from-top-2 duration-300">
            {offers.map((offer, index) => (
              <div key={index} className="bg-white border border-orange-100 rounded-lg p-3 hover:border-orange-300 hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <p className="text-sm text-gray-700 leading-relaxed">
                      Flat <span className="font-bold text-accent-orange-dark">{offer.discount}</span> off on Order above{' '}
                      <span className="font-bold text-accent-orange-dark">{offer.minOrder}</span>
                    </p>
                    <p className="text-xs text-gray-500 mt-1">{offer.condition}</p>
                  </div>
                  <button className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white px-3 py-1.5 rounded-md text-xs font-semibold uppercase tracking-wide transition-all duration-200 hover:scale-105 hover:shadow-lg">
                    View
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
};

export default AvailableOffers;
