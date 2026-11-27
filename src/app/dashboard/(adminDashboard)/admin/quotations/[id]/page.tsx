'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useSelector } from 'react-redux';
import { RootState } from '@/app/lib/redux/store';
import WithAuth from '@/lib/utils/withAuth';
import { formatDate } from '@/lib/utils/date';
import { ArrowLeft, Edit, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import QuotationDocument from '@/app/(commonLayout)/components/ui/QuotationDocument';

function QuotationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [quote, setQuote] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const token = useSelector((state: RootState) => state.auth.token);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || '/api/v1';

  const getAuthHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token && token !== 'cookie-session') {
      headers['Authorization'] = `Bearer ${token}`;
    }
    if (typeof document !== 'undefined') {
      const csrf = document.cookie
        .split('; ')
        .find((part) => part.startsWith('ig_csrf='))
        ?.split('=')
        .slice(1)
        .join('=');
      if (csrf) {
        headers['X-CSRF-Token'] = decodeURIComponent(csrf);
      }
    }
    return headers;
  };

  const fetchQuote = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const res = await fetch(`${apiUrl}/quotation/${id}`, {
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setQuote(json.data);
      } else {
        toast.error(json.message || 'Quotation not found');
      }
    } catch (err: any) {
      toast.error(err.message || 'Error fetching quotation');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuote();
  }, [id]);

  const handleStatusChange = async (newStatus: string) => {
    try {
      const res = await fetch(`${apiUrl}/quotation/${id}/status`, {
        method: 'PATCH',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(`Quotation marked as ${newStatus}`);
        setQuote((prev: any) => ({ ...prev, status: newStatus }));
      } else {
        toast.error(data.message || 'Failed to update status');
      }
    } catch {
      toast.error('Error updating quotation status');
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this quotation permanently?')) {
      return;
    }
    try {
      const res = await fetch(`${apiUrl}/quotation/${id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success('Quotation deleted');
        router.push('/dashboard/admin/quotations');
      } else {
        toast.error(data.message || 'Failed to delete');
      }
    } catch {
      toast.error('Error deleting quotation');
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  if (!quote) {
    return (
      <div className="min-h-screen bg-gray-50 p-8 text-center">
        <h2 className="text-lg font-bold text-gray-800">Quotation not found</h2>
        <Link
          href="/dashboard/admin/quotations"
          className="mt-4 inline-block rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
        >
          Back to Quotations List
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100/80 p-4 sm:p-6 lg:p-8">
      {/* Top Controls */}
      <div className="no-print mx-auto mb-6 flex max-w-4xl flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/admin/quotations"
            className="rounded-lg border border-gray-300 bg-white p-2 text-gray-600 shadow-sm hover:bg-gray-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-gray-900 sm:text-xl">
              Quotation: <span className="font-mono text-[#F6550C]">{quote.quoteNumber}</span>
            </h1>
            <p className="text-xs text-gray-500">
              Created on {formatDate(quote.quoteDate || quote.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status Quick Select */}
          <div className="flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 shadow-sm text-xs">
            <span className="font-medium text-gray-500">Change Status:</span>
            <select
              value={quote.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="bg-transparent font-semibold uppercase text-[#F6550C] focus:outline-none cursor-pointer"
            >
              <option value="draft">Draft</option>
              <option value="sent">Sent</option>
              <option value="approved">Approved</option>
              <option value="converted">Converted</option>
              <option value="rejected">Rejected</option>
              <option value="expired">Expired</option>
            </select>
          </div>

          <button
            onClick={handleDelete}
            className="rounded-lg border border-gray-300 bg-white p-2 text-gray-500 shadow-sm hover:bg-red-50 hover:text-red-600"
            title="Delete Quotation"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Actual Rendered Quotation Document */}
      <div className="mx-auto max-w-4xl">
        <QuotationDocument
          quoteNumber={quote.quoteNumber}
          quoteDate={formatDate(quote.quoteDate || quote.createdAt)}
          validUntil={formatDate(quote.validUntil)}
          validityDays={quote.validityDays}
          status={quote.status}
          publicToken={quote.publicToken}
          customerName={quote.customer?.name}
          customerPhone={quote.customer?.phone}
          customerEmail={quote.customer?.email}
          companyTitle={quote.customer?.companyName}
          customerGstin={quote.customer?.gstin}
          customerCin={quote.customer?.cin}
          billingAddress={quote.customer?.billingAddress}
          shippingAddress={
            quote.customer?.shippingAddress || quote.customer?.billingAddress
          }
          items={quote.items || []}
          totalQuantity={quote.totalQuantity}
          totalGrossAmount={quote.totalGrossAmount}
          totalOriginalAmount={quote.totalOriginalAmount}
          totalProductDiscount={quote.totalProductDiscount}
          orderDiscount={quote.orderDiscount}
          orderCouponCode={quote.orderCouponCode}
          shippingCost={quote.shippingCost}
          totalTaxableValue={quote.totalTaxableValue}
          totalCgst={quote.totalCgst}
          totalSgst={quote.totalSgst}
          totalIgst={quote.totalIgst}
          grandTotal={quote.grandTotal}
          grandTotalWords={quote.grandTotalWords}
          showDiscountBreakdown={quote.showDiscountBreakdown}
          paymentTerms={quote.paymentTerms}
          deliveryTerms={quote.deliveryTerms}
          notes={quote.notes}
        />
      </div>
    </div>
  );
}

export default function ProtectedQuotationDetailPage() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <QuotationDetailPage />
    </WithAuth>
  );
}
