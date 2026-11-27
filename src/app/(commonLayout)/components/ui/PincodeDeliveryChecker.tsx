"use client";

import React, { useState } from 'react';
import { MapPin, Clock, Truck, Check, Package } from 'lucide-react';
import axios from 'axios';

interface DeliveryEstimate {
  sellerEmail: string;
  sellerName: string;
  items: number;
  estimatedDays: string;
  courierName: string;
  totalWeight?: number;
}

interface PincodeDeliveryCheckerProps {
  cartItems: Array<{
    productId: string;
    sellerEmail: string;
    sellerName: string;
    quantity: number;
    color?: string;
    size?: string;
    innerSlug?: string;
    innerSubSlug?: string;
  }>;
  className?: string;
}

const PincodeDeliveryChecker: React.FC<PincodeDeliveryCheckerProps> = ({
  cartItems,
  className = ""
}) => {
  const [pincode, setPincode] = useState('');
  const [deliveryEstimates, setDeliveryEstimates] = useState<DeliveryEstimate[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [checked, setChecked] = useState(false);

  const checkDelivery = async () => {
    if (!pincode || pincode.length !== 6) {
      setError('Please enter a valid 6-digit pincode');
      return;
    }

    setLoading(true);
    setError('');
    setChecked(false);

    try {
      const response = await axios.post(
        '/api/delivery-time',
        {
          items: cartItems.map(item => ({
            productId: item.productId,
            sellerEmail: item.sellerEmail,
            sellerName: item.sellerName,
            quantity: item.quantity,
            color: item.color,
            size: item.size,
            innerSlug: item.innerSlug,
            innerSubSlug: item.innerSubSlug
          })),
          userPincode: pincode
        }
      );

      if (response.data.success && response.data.data.success) {
        setDeliveryEstimates(response.data.data.deliveryEstimates);
        setChecked(true);
      } else {
        setError('Unable to calculate delivery time for this pincode');
      }
    } catch (error) {
      setError('Error checking delivery. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePincodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
    setPincode(value);
    if (checked) {
      setChecked(false);
      setDeliveryEstimates([]);
      setError('');
    }
  };

  return (
    <div className={`bg-gray-50 border border-gray-200 rounded-lg p-4 ${className}`}>
      <div className="flex items-center gap-2 mb-3">
        <MapPin className="w-5 h-5 text-blue-600" />
        <h3 className="text-lg font-semibold text-gray-800">Check Delivery Time</h3>
      </div>

      <div className="flex gap-2 mb-3">
        <input
          id="pincode-delivery-input"
          name="pincode"
          type="text"
          value={pincode}
          onChange={handlePincodeChange}
          placeholder="Enter pincode"
          className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          maxLength={6}
        />
        <button
          onClick={checkDelivery}
          disabled={loading || pincode.length !== 6}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {loading ? (
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
          ) : (
            <Check className="w-4 h-4" />
          )}
          Check
        </button>
      </div>

      {error && (
        <div className="text-red-600 text-sm bg-red-50 border border-red-200 rounded p-2 mb-3">
          {error}
        </div>
      )}

      {checked && deliveryEstimates.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-green-600 mb-2">
            <Check className="w-4 h-4" />
            <span className="text-sm font-medium">Delivery available to {pincode}</span>
          </div>
          
          {deliveryEstimates.map((estimate, index) => (
            <div key={index} className="bg-white rounded-lg p-3 border border-gray-100">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-gray-500" />
                  <div>
                    <span className="font-medium text-gray-800">{estimate.sellerName}</span>
                    <div className="flex items-center gap-2 text-xs text-gray-600">
                      <span>{estimate.items} item{estimate.items > 1 ? 's' : ''}</span>
                      <span>•</span>
                      <span>{estimate.courierName.replace(/\s*\d+g?m?\s*/g, '').replace(/Surface\s*/g, '').trim()}</span>
                      {estimate.totalWeight && (
                        <>
                          <span>•</span>
                          <div className="flex items-center gap-1">
                            <Package className="w-3 h-3" />
                            <span>{estimate.totalWeight >= 1 ? `${estimate.totalWeight}kg` : `${(estimate.totalWeight * 1000).toFixed(0)}g`}</span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-green-600">
                  <Clock className="w-4 h-4" />
                  <span className="font-semibold text-sm">{estimate.estimatedDays}</span>
                </div>
              </div>
            </div>
          ))}
          
          {deliveryEstimates.length > 1 && (
            <div className="bg-blue-50 border border-blue-200 rounded p-2 mt-2">
              <p className="text-xs text-blue-800">
                Large orders may be delivered in more than one shipment.
              </p>
            </div>
          )}
        </div>
      )}

      {checked && deliveryEstimates.length === 0 && !error && (
        <div className="text-gray-600 text-sm bg-gray-100 rounded p-2">
          Delivery information not available for this pincode.
        </div>
      )}
    </div>
  );
};

export default PincodeDeliveryChecker;