"use client";

import React, { useState, useEffect } from 'react';
import { Clock, Truck, MapPin, Package } from 'lucide-react';
import axios from 'axios';

interface DeliveryEstimate {
  sellerEmail: string;
  sellerName: string;
  items: number;
  estimatedDays: string;
  courierName: string;
  totalWeight?: number;
  shippingCharge?: number;
}

interface DeliveryTimeEstimatorProps {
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
  userPincode: string;
  onShippingChargesUpdate?: (charges: number) => void;
}

const DeliveryTimeEstimator: React.FC<DeliveryTimeEstimatorProps> = ({
  cartItems,
  userPincode,
  onShippingChargesUpdate
}) => {
  const [deliveryEstimates, setDeliveryEstimates] = useState<DeliveryEstimate[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (cartItems.length > 0 && userPincode) {
      calculateDeliveryTime();
    }
  }, [cartItems, userPincode]);

  const calculateDeliveryTime = async () => {
    if (!userPincode || userPincode.length !== 6) {
      setError('Please provide a valid 6-digit pincode');
      return;
    }

    setLoading(true);
    setError('');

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
          userPincode: userPincode
        }
      );

      if (response.data.success && response.data.data.success) {
        setDeliveryEstimates(response.data.data.deliveryEstimates);
        
        const totalShippingCharges = response.data.data.deliveryEstimates.reduce(
          (total: number, estimate: DeliveryEstimate) => total + (estimate.shippingCharge || 0), 0
        );
        onShippingChargesUpdate?.(totalShippingCharges);
      } else {
        setError('Unable to calculate delivery time');
      }
    } catch (error) {
      setError('Error calculating delivery time');
    } finally {
      setLoading(false);
    }
  };

  if (!userPincode || cartItems.length === 0) {
    return null;
  }

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
      <div className="flex items-center gap-2 mb-3">
        <Truck className="w-5 h-5 text-blue-600" />
        <h3 className="text-lg font-semibold text-blue-800">Expected Delivery Time</h3>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-blue-600">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
          <span className="text-sm">Calculating delivery time...</span>
        </div>
      )}

      {error && (
        <div className="text-red-600 text-sm bg-red-50 border border-red-200 rounded p-2">
          {error}
        </div>
      )}

      {!loading && !error && deliveryEstimates.length > 0 && (
        <div className="space-y-3">
          {deliveryEstimates.map((estimate, index) => (
            <div key={index} className="bg-white rounded-lg p-3 border border-blue-100">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <MapPin className="w-4 h-4 text-gray-500" />
                    <span className="font-medium text-gray-800">{estimate.sellerName}</span>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-gray-600">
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
                  {estimate.shippingCharge !== undefined && (
                    <div className="text-sm text-blue-600 font-medium mt-1">
                      Delivery Charges: {estimate.shippingCharge === 0 ? 'FREE' : `₹${estimate.shippingCharge}`}
                    </div>
                  )}
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-1 text-green-600">
                    <Clock className="w-4 h-4" />
                    <span className="font-semibold">{estimate.estimatedDays}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
          
          {deliveryEstimates.length > 1 && (
            <div className="bg-yellow-50 border border-yellow-200 rounded p-2 mt-2">
              <p className="text-sm text-yellow-800">
                <strong>Note:</strong> Large orders may be delivered in more than one shipment.
              </p>
            </div>
          )}
        </div>
      )}

      {!loading && !error && deliveryEstimates.length === 0 && userPincode && (
        <div className="text-gray-600 text-sm">
          Delivery time information not available for this location.
        </div>
      )}
    </div>
  );
};

export default DeliveryTimeEstimator;