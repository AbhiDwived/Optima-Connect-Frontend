"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Clock, Truck, Package, MapPin } from 'lucide-react';
import { calculateDeliveryCharges, DeliveryEstimate, OrderItem, getTotalShippingCharges, getExpectedDeliveryTime } from '@/lib/utils/deliveryCalculations';

interface DeliveryInfoProps {
  orderItems: OrderItem[];
  destinationPincode?: string;
  userState?: string;
  userDistrict?: string;
  onDeliveryMethodChange?: (method: 'self' | 'courier', charges: number) => void;
}

const DeliveryInfo: React.FC<DeliveryInfoProps> = React.memo(({
  orderItems,
  destinationPincode,
  userState,
  userDistrict,
  onDeliveryMethodChange
}) => {
  const [deliveryEstimates, setDeliveryEstimates] = useState<DeliveryEstimate[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<'self' | 'courier'>('courier');

  useEffect(() => {
    if (orderItems.length > 0 && destinationPincode) {
      fetchDeliveryInfo();
    }
  }, [orderItems.length, destinationPincode, userState, userDistrict]);

  const fetchDeliveryInfo = useCallback(async () => {
    if (!destinationPincode) {
      console.log('🚚 DeliveryInfo - No pincode provided, skipping delivery calculation');
      setDeliveryEstimates([]);
      return;
    }
    
    setLoading(true);
    console.log('🚚 DeliveryInfo - Fetching with params:', {
      itemsCount: orderItems.length,
      destinationPincode,
      userState,
      userDistrict
    });
    
    try {
      const estimates = await calculateDeliveryCharges(orderItems, destinationPincode, userState, userDistrict);
      console.log('🚚 DeliveryInfo - Received estimates:', estimates);
      setDeliveryEstimates(estimates);
    } catch (error) {
      console.error('🚚 DeliveryInfo - Error fetching delivery info:', error);
      setDeliveryEstimates([]);
    } finally {
      setLoading(false);
    }
  }, [orderItems, destinationPincode, userState, userDistrict]);

  const handleMethodChange = (method: 'self' | 'courier') => {
    setSelectedMethod(method);
    const charges = method === 'courier' ? getTotalShippingCharges(deliveryEstimates) : 0;
    onDeliveryMethodChange?.(method, charges);
  };

  const totalCharges = useMemo(() => getTotalShippingCharges(deliveryEstimates), [deliveryEstimates]);
  const expectedTime = useMemo(() => getExpectedDeliveryTime(deliveryEstimates), [deliveryEstimates]);

  if (orderItems.length === 0) {
    return null;
  }

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
      <div className="flex items-center gap-2 mb-2">
        <Truck className="w-4 h-4 text-blue-600" />
        <h4 className="text-sm font-semibold text-blue-800">Delivery Information</h4>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-blue-600 text-xs">
          <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-600"></div>
          <span>Loading...</span>
        </div>
      ) : (
        <div className="space-y-2">
          {deliveryEstimates.length > 0 ? (
            <>
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3 text-green-600" />
                  <span className="text-green-600 font-medium">{expectedTime}</span>
                </div>
                <div className="text-blue-600 font-medium">
                  {totalCharges === 0 ? 'No delivery charge' : `₹${totalCharges}`}
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleMethodChange('self')}
                  className={`flex-1 px-2 py-1 text-xs rounded ${
                    selectedMethod === 'self'
                      ? 'bg-green-500 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  Self Delivery (FREE)
                </button>
                <button
                  onClick={() => handleMethodChange('courier')}
                  className={`flex-1 px-2 py-1 text-xs rounded ${
                    selectedMethod === 'courier'
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  Courier (₹{totalCharges})
                </button>
              </div>
            </>
          ) : (
            <div className="text-xs text-gray-500">
              {!destinationPincode ? 'No delivery address available' : 'Delivery info unavailable'}
            </div>
          )}
        </div>
      )}
    </div>
  );
});

DeliveryInfo.displayName = 'DeliveryInfo';

export default DeliveryInfo;