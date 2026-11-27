'use client';

import { useState, useEffect } from 'react';
import WithAuth from '@/lib/utils/withAuth';
import { formatDate } from '@/lib/utils/date';

interface ReturnRequest {
  _id: string;
  orderId: string;
  userId: string;
  reason: string;
  description: string;
  status: string;
  requestType?: string;
  exchangeDetails?: {
    requestedColor?: string;
    requestedSize?: string;
    note?: string;
  };
  createdAt: string;
  sellerResponse?: {
    decision: string;
    message: string;
  };
  reverseShipmentStatus?: string;
  qcDecision?: {
    decision: string;
    notes?: string;
    decidedByRole: string;
  };
}

const STATUS_STYLES: Record<string, string> = {
  PENDING_SELLER_REVIEW: 'bg-yellow-100 text-yellow-700',
  APPROVED: 'bg-green-100 text-green-700',
  REJECTED: 'bg-red-100 text-red-700',
  AWAITING_RECEIPT: 'bg-indigo-100 text-indigo-700',
  QC_PENDING: 'bg-orange-100 text-orange-700',
  QC_REJECTED: 'bg-red-100 text-red-700',
  REFUND_PROCESSED: 'bg-blue-100 text-blue-700',
  COMPLETED: 'bg-green-100 text-green-700',
};

function SellerReturnPage() {
  const [returnRequests, setReturnRequests] = useState<ReturnRequest[]>([]);
  const [selectedReturn, setSelectedReturn] = useState<string | null>(null);
  const [response, setResponse] = useState({ decision: '', message: '' });
  const [selectedQc, setSelectedQc] = useState<string | null>(null);
  const [qc, setQc] = useState({ decision: '', notes: '' });

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || '/api';

  const fetchReturnRequests = async () => {
    try {
      const res = await fetch(`${apiUrl}/return/seller`, {
        credentials: 'include',
      });
      const data = await res.json();
      setReturnRequests(data.data || []);
    } catch (error) {
      console.error('Error fetching return requests:', error);
    }
  };

  const handleSellerResponse = async (returnId: string) => {
    try {
      const res = await fetch(`${apiUrl}/return/seller/${returnId}/response`, {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(response)
      });

      if (res.ok) {
        setSelectedReturn(null);
        setResponse({ decision: '', message: '' });
        fetchReturnRequests();
      }
    } catch (error) {
      console.error('Error submitting response:', error);
    }
  };

  const handleQcDecision = async (returnId: string) => {
    try {
      const res = await fetch(`${apiUrl}/return/seller/${returnId}/qc-decision`, {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(qc)
      });

      if (res.ok) {
        setSelectedQc(null);
        setQc({ decision: '', notes: '' });
        fetchReturnRequests();
      }
    } catch (error) {
      console.error('Error submitting quality-check decision:', error);
    }
  };

  useEffect(() => {
    fetchReturnRequests();
  }, []);

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-semibold mb-6 text-center">Return & Refund Management</h1>
      
      <div className="space-y-4">
        {returnRequests.length === 0 ? (
          <div className="bg-white shadow-md rounded-lg p-8 text-center">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Return Requests</h3>
            <p className="text-gray-500">Customer return requests will appear here when submitted.</p>
          </div>
        ) : (
          returnRequests.map((returnReq) => (
            <div key={returnReq._id} className="bg-white shadow-md rounded-lg p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-bold text-gray-900">Order #{returnReq.orderId}</h3>
                  {returnReq.requestType === 'EXCHANGE' && (
                    <span className="inline-block py-1 px-3 rounded-full text-xs font-semibold bg-purple-100 text-purple-700">
                      Exchange
                    </span>
                  )}
                </div>
                <span className={`inline-block py-1 px-3 rounded-full text-xs font-semibold ${
                  STATUS_STYLES[returnReq.status] || 'bg-gray-100 text-gray-700'
                }`}>
                  {returnReq.status.replace(/_/g, ' ')}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <p className="text-sm font-medium text-gray-700">{returnReq.requestType === 'EXCHANGE' ? 'Exchange' : 'Return'} Reason</p>
                  <p className="text-gray-900 capitalize">{returnReq.reason.replace(/_/g, ' ')}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-700">Request Date</p>
                  <p className="text-gray-900">{formatDate(returnReq.createdAt)}</p>
                </div>
              </div>

              {returnReq.reverseShipmentStatus && (
                <p className="text-xs text-gray-500 mb-4">
                  Reverse shipment status: <span className="font-medium">{returnReq.reverseShipmentStatus.replace(/_/g, ' ')}</span>
                </p>
              )}

              {returnReq.requestType === 'EXCHANGE' && returnReq.exchangeDetails &&
                (returnReq.exchangeDetails.requestedColor || returnReq.exchangeDetails.requestedSize || returnReq.exchangeDetails.note) && (
                <div className="mb-4 bg-purple-50 border border-purple-200 rounded p-3">
                  <p className="text-sm font-medium text-purple-900 mb-1">Requested Replacement</p>
                  {returnReq.exchangeDetails.requestedColor && (
                    <p className="text-sm text-purple-800">Color: {returnReq.exchangeDetails.requestedColor}</p>
                  )}
                  {returnReq.exchangeDetails.requestedSize && (
                    <p className="text-sm text-purple-800">Size: {returnReq.exchangeDetails.requestedSize}</p>
                  )}
                  {returnReq.exchangeDetails.note && (
                    <p className="text-sm text-purple-800">Note: {returnReq.exchangeDetails.note}</p>
                  )}
                </div>
              )}

              {returnReq.description && (
                <div className="mb-4">
                  <p className="text-sm font-medium text-gray-700 mb-1">Customer Description</p>
                  <p className="text-gray-900 bg-gray-50 p-3 rounded">{returnReq.description}</p>
                </div>
              )}

              {returnReq.status === 'PENDING_SELLER_REVIEW' && (
                <div className="border-t pt-4">
                  {selectedReturn === returnReq._id ? (
                    <div className="space-y-3">
                      <h4 className="font-semibold">Respond to Return Request</h4>
                      <div className="flex gap-2">
                        <button 
                          className={`px-4 py-2 rounded text-sm ${
                            response.decision === 'APPROVED' 
                              ? 'bg-green-600 text-white' 
                              : 'border border-green-600 text-green-600 hover:bg-green-50'
                          }`}
                          onClick={() => setResponse({...response, decision: 'APPROVED'})}
                        >
                          ✓ Approve
                        </button>
                        <button 
                          className={`px-4 py-2 rounded text-sm ${
                            response.decision === 'REJECTED' 
                              ? 'bg-red-600 text-white' 
                              : 'border border-red-600 text-red-600 hover:bg-red-50'
                          }`}
                          onClick={() => setResponse({...response, decision: 'REJECTED'})}
                        >
                          ✗ Reject
                        </button>
                      </div>
                      <textarea
                        placeholder="Add a message (optional)"
                        value={response.message}
                        onChange={(e) => setResponse({...response, message: e.target.value})}
                        className="w-full px-3 py-2 border rounded"
                        rows={3}
                      />
                      <div className="flex gap-2">
                        <button 
                          className="bg-blue-500 text-white px-4 py-2 rounded text-sm hover:bg-blue-600 disabled:opacity-50"
                          onClick={() => handleSellerResponse(returnReq._id)}
                          disabled={!response.decision}
                        >
                          Submit Response
                        </button>
                        <button 
                          className="border border-gray-300 px-4 py-2 rounded text-sm hover:bg-gray-50"
                          onClick={() => setSelectedReturn(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button 
                      className="bg-blue-500 text-white px-4 py-2 rounded text-sm hover:bg-blue-600"
                      onClick={() => setSelectedReturn(returnReq._id)}
                    >
                      Review & Respond
                    </button>
                  )}
                </div>
              )}

              {returnReq.sellerResponse && (
                <div className="border-t pt-4">
                  <div className="bg-blue-50 border border-blue-200 rounded p-3">
                    <h4 className="font-semibold text-blue-900 mb-1">Your Response</h4>
                    <p className="text-blue-800 font-medium">
                      Decision: <span className="capitalize">{returnReq.sellerResponse.decision}</span>
                    </p>
                    {returnReq.sellerResponse.message && (
                      <p className="text-blue-700 text-sm">
                        Message: {returnReq.sellerResponse.message}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {returnReq.status === 'QC_PENDING' && (
                <div className="border-t pt-4 mt-4">
                  {selectedQc === returnReq._id ? (
                    <div className="space-y-3">
                      <h4 className="font-semibold">Quality Check</h4>
                      <div className="flex gap-2">
                        <button
                          className={`px-4 py-2 rounded text-sm ${
                            qc.decision === 'PASS'
                              ? 'bg-green-600 text-white'
                              : 'border border-green-600 text-green-600 hover:bg-green-50'
                          }`}
                          onClick={() => setQc({ ...qc, decision: 'PASS' })}
                        >
                          ✓ Pass
                        </button>
                        <button
                          className={`px-4 py-2 rounded text-sm ${
                            qc.decision === 'FAIL'
                              ? 'bg-red-600 text-white'
                              : 'border border-red-600 text-red-600 hover:bg-red-50'
                          }`}
                          onClick={() => setQc({ ...qc, decision: 'FAIL' })}
                        >
                          ✗ Fail
                        </button>
                      </div>
                      <textarea
                        placeholder="Inspection notes (optional)"
                        value={qc.notes}
                        onChange={(e) => setQc({ ...qc, notes: e.target.value })}
                        className="w-full px-3 py-2 border rounded"
                        rows={3}
                      />
                      <div className="flex gap-2">
                        <button
                          className="bg-blue-500 text-white px-4 py-2 rounded text-sm hover:bg-blue-600 disabled:opacity-50"
                          onClick={() => handleQcDecision(returnReq._id)}
                          disabled={!qc.decision}
                        >
                          Submit Quality Check
                        </button>
                        <button
                          className="border border-gray-300 px-4 py-2 rounded text-sm hover:bg-gray-50"
                          onClick={() => setSelectedQc(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      className="bg-orange-500 text-white px-4 py-2 rounded text-sm hover:bg-orange-600"
                      onClick={() => setSelectedQc(returnReq._id)}
                    >
                      Complete Quality Check
                    </button>
                  )}
                </div>
              )}

              {returnReq.qcDecision && (
                <div className="border-t pt-4 mt-4">
                  <div className={`rounded p-3 border ${returnReq.qcDecision.decision === 'PASS' ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                    <h4 className="font-semibold mb-1">Quality Check Result</h4>
                    <p className="font-medium">
                      Decision: <span className="capitalize">{returnReq.qcDecision.decision.toLowerCase()}</span>
                      {' '}<span className="text-xs text-gray-500">(by {returnReq.qcDecision.decidedByRole})</span>
                    </p>
                    {returnReq.qcDecision.notes && (
                      <p className="text-sm text-gray-700">Notes: {returnReq.qcDecision.notes}</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default function ProtectedReturnPage() {
  return (
    <WithAuth requiredRoles={['seller']}>
      <SellerReturnPage />
    </WithAuth>
  );
}