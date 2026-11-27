'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { RootState } from '@/app/lib/redux/store';
import ReturnRefundForm from '../components/ui/ReturnRefundForm';
import { formatDate } from '@/lib/utils/date';

interface RMARequest {
  _id: string;
  orderId: string;
  reason: string;
  status: string;
  requestType?: string;
  createdAt: string;
  refundDetails?: {
    amount: number;
    method: string;
  };
}

export default function ReturnPageClient() {
  const user = useSelector((state: RootState) => state.auth.user);
  const [rmaRequests, setRmaRequests] = useState<RMARequest[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const searchParams = useSearchParams();
  const orderIdFromUrl = searchParams.get('orderId');

  const handleSubmitRMA = async (data: any) => {
    try {
      const response = await fetch('/api/return/create', {
        method: 'POST',
        credentials: 'include',
        headers: { 
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
      });
      
      const result = await response.json();
      
      if (response.ok) {
        toast.success('Return request submitted successfully!');
        setShowForm(false);
        setSelectedOrderId('');
        fetchRMARequests();
      } else {
        toast.error(result.message || 'Failed to submit return request');
      }
    } catch (error) {
      console.error('Error submitting return request:', error);
      toast.error('Failed to submit return request');
    }
  };

  const fetchRMARequests = async () => {
    try {
      if (!user) {
        return;
      }
      
      const response = await fetch('/api/return/user', {
        credentials: 'include',
      });
      const data = await response.json();
      
      if (response.ok) {
        setRmaRequests(data.data || []);
      } else {
        toast.error(data.message || 'Failed to fetch return requests');
      }
    } catch (error) {
      console.error('Error fetching return requests:', error);
      toast.error('Failed to fetch return requests');
    }
  };

  useEffect(() => {
    fetchRMARequests();
    if (orderIdFromUrl) {
      setSelectedOrderId(orderIdFromUrl);
      setShowForm(true);
    }
  }, [orderIdFromUrl]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING_SELLER_REVIEW': return 'bg-amber-600';
      case 'APPROVED': return 'bg-green-700';
      case 'REJECTED': return 'bg-red-700';
      case 'REFUND_PROCESSED': return 'bg-blue-700';
      default: return 'bg-gray-700';
    }
  };

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Return & Refund Requests</h1>
        {!showForm && (
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="min-h-11 rounded-lg bg-blue-700 px-6 py-2 font-semibold text-white hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            Create New Return Request
          </button>
        )}
      </div>

      {showForm && (
        <section className="mb-6 rounded-xl border bg-white shadow-sm">
          <div className="p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Create Return Request</h2>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setSelectedOrderId('');
                }}
                className="min-h-11 rounded-lg border border-red-700 px-4 py-2 font-medium text-red-700 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
              >
                Cancel
              </button>
            </div>
            <ReturnRefundForm 
              orderId={selectedOrderId}
              onSubmit={handleSubmitRMA}
            />
          </div>
        </section>
      )}

      <div className="space-y-4">
        {rmaRequests.length === 0 ? (
          <section className="rounded-xl border bg-white shadow-sm">
            <div className="py-8 text-center">
              <p className="text-gray-700 text-lg">No return requests found.</p>
              <p className="text-gray-600 mt-2">
                You can create a return request from your order history for delivered orders.
              </p>
            </div>
          </section>
        ) : (
          rmaRequests.map((rma) => (
            <section key={rma._id} className="rounded-xl border bg-white shadow-sm">
              <div className="p-6">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="font-bold text-xl text-gray-900">Order #{rma.orderId}</h3>
                    <p className="text-gray-800 mt-2 text-base">
                      <span className="font-semibold text-gray-900">Reason:</span> {rma.reason.replace(/_/g, ' ')}
                    </p>
                    <p className="text-gray-700 mt-1">
                      <span className="font-semibold text-gray-900">Requested:</span> {formatDate(rma.createdAt)}
                    </p>
                    {rma.refundDetails && (
                      <div className="mt-3 p-3 bg-green-100 border border-green-200 rounded-lg">
                        <p className="text-green-800 font-semibold">
                          ✅ Refund: ₹{rma.refundDetails.amount} via {rma.refundDetails.method}
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="ml-6 flex flex-col items-end gap-2">
                    {rma.requestType === 'EXCHANGE' && (
                      <span className="inline-flex rounded-full bg-purple-700 px-2.5 py-1 text-xs font-medium text-white">
                        Exchange
                      </span>
                    )}
                    <span className={`inline-flex rounded-full px-3 py-1.5 text-sm font-medium text-white ${getStatusColor(rma.status)}`}>
                      {rma.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
