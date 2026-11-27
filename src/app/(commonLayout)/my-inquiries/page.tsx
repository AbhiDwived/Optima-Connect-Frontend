"use client";

import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '@/app/lib/redux/store';
import { MessageSquare, RefreshCw } from 'lucide-react';
import { formatDate } from '@/lib/utils/date';
import axios from 'axios';

interface Inquiry {
  _id: string;
  name: string;
  email: string;
  phone: string;
  quantity: number;
  message?: string;
  productName: string;
  productCategory?: string;
  status: 'pending' | 'contacted' | 'resolved';
  createdAt: string;
}

export default function MyInquiriesPage() {
  const user = useSelector((state: RootState) => state.auth.user);
  const isInitialized = useSelector((state: RootState) => state.auth.isInitialized);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isInitialized) return;
    if (user?.email) {
      fetchInquiries();
    } else {
      setLoading(false);
    }
  }, [isInitialized, user?.email]);

  const fetchInquiries = async () => {
    if (!user?.email) return;
    setLoading(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || '/api';
      const response = await axios.get(`${apiUrl}/inquiry/user/${encodeURIComponent(user.email)}`, {
        withCredentials: true,
      });
      if (response.data?.success) {
        setInquiries(response.data.data || []);
      }
    } catch (error) {
      console.error('Error fetching inquiries:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#F6550C] mx-auto mb-2"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-800 mb-4">Please Login</h1>
          <a href="/login" className="text-blue-600 hover:underline">
            Go to Login
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">My Bulk Inquiries</h1>
            <p className="text-gray-600 mt-2">Track your bulk order inquiries and their status</p>
          </div>
          <button
            onClick={fetchInquiries}
            disabled={loading}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading your inquiries...</p>
          </div>
        ) : inquiries.length > 0 ? (
          <div className="grid gap-6">
            {inquiries.map((inquiry) => (
              <div key={inquiry._id} className="bg-white rounded-lg shadow-sm border p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-semibold text-gray-800">{inquiry.productName}</h3>
                    {inquiry.productCategory && (
                      <p className="text-gray-600 mt-1">{inquiry.productCategory}</p>
                    )}
                  </div>
                  <span className={`px-3 py-1 text-sm font-medium rounded-full ${
                    inquiry.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                    inquiry.status === 'contacted' ? 'bg-blue-100 text-blue-800' :
                    'bg-green-100 text-green-800'
                  }`}>
                    {inquiry.status.charAt(0).toUpperCase() + inquiry.status.slice(1)}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div className="bg-gray-50 p-3 rounded">
                    <p className="text-sm text-gray-600">Quantity Requested</p>
                    <p className="font-semibold text-gray-800">{inquiry.quantity.toLocaleString()}</p>
                  </div>
                  <div className="bg-gray-50 p-3 rounded">
                    <p className="text-sm text-gray-600">Contact Phone</p>
                    <p className="font-semibold text-gray-800">{inquiry.phone}</p>
                  </div>
                  <div className="bg-gray-50 p-3 rounded">
                    <p className="text-sm text-gray-600">Inquiry Date</p>
                    <p className="font-semibold text-gray-800">
                      {formatDate(inquiry.createdAt)}
                    </p>
                  </div>
                </div>

                {inquiry.message && (
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <p className="text-sm font-medium text-blue-800 mb-2">Your Message:</p>
                    <p className="text-blue-700">{inquiry.message}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <MessageSquare className="w-24 h-24 mx-auto text-gray-300 mb-6" />
            <h3 className="text-2xl font-semibold text-gray-600 mb-4">No Inquiries Yet</h3>
            <p className="text-gray-500 mb-8 max-w-md mx-auto">
              You haven't made any bulk inquiries yet. Start exploring products and make bulk inquiries for better deals.
            </p>
            <a
              href="/products"
              className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Browse Products
            </a>
          </div>
        )}
      </div>
    </div>
  );
}