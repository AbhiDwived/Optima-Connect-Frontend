import axios from 'axios';

export interface DeliveryEstimate {
  sellerEmail: string;
  sellerName: string;
  items: number;
  estimatedDays: string;
  courierName: string;
  totalWeight?: number;
  shippingCharge?: number;
}

export interface OrderItem {
  productId: string;
  sellerEmail: string;
  sellerName: string;
  quantity: number;
  price: number;
  color?: string;
  size?: string;
  innerSlug?: string;
  innerSubSlug?: string;
}

export const calculateDeliveryCharges = async (
  orderItems: OrderItem[], 
  destinationPincode?: string,
  userState?: string,
  userDistrict?: string
): Promise<DeliveryEstimate[]> => {
  if (!orderItems || orderItems.length === 0) {
    return [];
  }
  
  try {
    const response = await axios.post('/api/delivery-time', {
      items: orderItems,
      userPincode: destinationPincode || null,
      userState: userState || null,
      userDistrict: userDistrict || null
    });

    if (response.data?.success && response.data?.data?.success) {
      const estimates = response.data.data.deliveryEstimates || [];
      return estimates;
    }
    return [];
  } catch (error) {
    return [];
  }
};

export const getTotalShippingCharges = (estimates: DeliveryEstimate[]): number => {
  if (!estimates || estimates.length === 0) {
    return 0;
  }
  
  const total = estimates.reduce((total, estimate) => {
    const charge = estimate.shippingCharge || 0;
    return total + charge;
  }, 0);
  
  return total;
};

export const getExpectedDeliveryTime = (estimates: DeliveryEstimate[]): string => {
  if (estimates.length === 0) return 'Delivery time unavailable';
  if (estimates.length === 1) return estimates[0].estimatedDays.replace(/\s*days?\b/i, '');

  const days = estimates.map(e => parseInt(e.estimatedDays.replace(/\D/g, '')));
  const maxDays = Math.max(...days.filter(d => !isNaN(d)));
  return maxDays > 0 ? `${maxDays}` : 'Delivery time unavailable';
};