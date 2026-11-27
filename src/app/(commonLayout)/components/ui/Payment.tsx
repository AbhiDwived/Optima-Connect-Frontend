"use client";

import React, { useState } from 'react';
import axios from 'axios';
import { CreditCard, Smartphone, QrCode } from 'lucide-react';
import { formatPrice } from '@/lib/utils/productUtils';

interface PaymentProps {
  amount: number;
  currency?: string;
  onSuccess: (paymentData: any) => void;
  onError: (error: any) => void;
  customerDetails: {
    name: string;
    email: string;
    phone: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };
  orderDetails: {
    orderId: string;
    description: string;
  };
  createPendingOrder?: () => Promise<{ orderId: string; additionalOrderIds?: string[]; serverAmount?: number } | null>;
  validateBeforePay?: () => string | null | undefined;
}

const Payment: React.FC<PaymentProps> = ({
  amount,
  currency = 'INR',
  onSuccess,
  onError,
  customerDetails,
  orderDetails,
  createPendingOrder,
  validateBeforePay
}) => {
  const [loading, setLoading] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<'card' | 'upi' | 'netbanking'>('card');

  const handlePayment = async () => {
    if (validateBeforePay) {
      const validationError = validateBeforePay();
      if (validationError) {
        onError(new Error(validationError));
        return;
      }
    }

    setLoading(true);

    try {
      let pendingResult: { orderId: string; additionalOrderIds?: string[]; serverAmount?: number } | null = null;
      if (createPendingOrder) {
        pendingResult = await createPendingOrder();
      }

      // Prioritize the server-verified grandTotal from the newly created database order(s)
      const finalPaymentAmount = (pendingResult?.serverAmount && pendingResult.serverAmount > 0)
        ? pendingResult.serverAmount
        : amount;

      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/payment/create-order`,
        {
          amount: finalPaymentAmount,
          currency,
          customer_id: customerDetails.email || 'customer@optimaconnect.in',
          customer_email: customerDetails.email,
          customer_phone: customerDetails.phone,
          customer_name: customerDetails.name,
          customer_address: customerDetails.address,
          customer_city: customerDetails.city,
          customer_state: customerDetails.state,
          customer_pincode: customerDetails.pincode,
          description: orderDetails.description,
          receipt: pendingResult?.orderId,
          additionalReceipts: pendingResult?.additionalOrderIds,
        },
        {
          withCredentials: true,
        }
      );

      const orderData = response.data;

      if (!orderData?.success) {
        throw new Error(orderData?.message || 'Failed to create order');
      }

      if (orderData.data?.payment_links?.web) {
        window.location.href = orderData.data.payment_links.web;
      } else {
        throw new Error('Payment link not received');
      }
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Payment failed. Please try again.';
      onError(new Error(message));
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-700 mb-4">
        Choose Payment Method
      </h3>

      <div className="grid grid-cols-3 gap-3 mb-6">
        <button
          onClick={() => setSelectedMethod('card')}
          className={`p-4 border-2 rounded-lg flex flex-col items-center gap-2 transition-all ${selectedMethod === 'card'
            ? 'border-blue-500 bg-blue-50 text-blue-700'
            : 'border-gray-200 hover:border-gray-300'
            }`}
        >
          <CreditCard size={24} />
          <span className="text-sm font-medium">Card Payment</span>
        </button>

        <button
          onClick={() => setSelectedMethod('upi')}
          className={`p-4 border-2 rounded-lg flex flex-col items-center gap-2 transition-all ${selectedMethod === 'upi'
            ? 'border-blue-500 bg-blue-50 text-blue-700'
            : 'border-gray-200 hover:border-gray-300'
            }`}
        >
          <Smartphone size={24} />
          <span className="text-sm font-medium">UPI Payment</span>
        </button>

        <button
          onClick={() => setSelectedMethod('netbanking')}
          className={`p-4 border-2 rounded-lg flex flex-col items-center gap-2 transition-all ${selectedMethod === 'netbanking'
            ? 'border-blue-500 bg-blue-50 text-blue-700'
            : 'border-gray-200 hover:border-gray-300'
            }`}
        >
          <QrCode size={24} />
          <span className="text-sm font-medium">Net Banking</span>
        </button>
      </div>

      <div className="bg-gray-50 p-4 rounded-lg">
        <h4 className="font-medium text-gray-800 mb-2">Secure Payment</h4>
        <p className="text-sm text-gray-600">
          Secure payment processing. Supports all major payment methods including cards, UPI, and net banking.
        </p>
      </div>

      <button
        onClick={handlePayment}
        disabled={loading}
        className="w-full py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
      >
        {loading ? (
          <div className="flex items-center justify-center gap-2">
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            Processing...
          </div>
        ) : (
          `Pay ₹${formatPrice(amount)}`
        )}
      </button>
    </div>
  );
};

export default Payment;