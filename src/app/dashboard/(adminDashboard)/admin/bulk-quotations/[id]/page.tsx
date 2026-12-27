'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import { RootState } from '@/app/lib/redux/store';
import WithAuth from '@/lib/utils/withAuth';
import { ArrowLeft, Trash2, CheckCircle, Layers } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatDate } from '@/lib/utils/date';
import QuotationDocument from '@/app/(commonLayout)/components/ui/QuotationDocument';

function BulkQuotationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [quote, setQuote] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);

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

  useEffect(() => {
    const fetchQuote = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${apiUrl}/bulk-quotation/${id}`, {
          credentials: 'include',
          headers: getAuthHeaders(),
        });
        const json = await res.json();
        if (res.ok && json.success) {
          setQuote(json.data);
        } else {
          toast.error(json.message || 'Bulk quotation not found');
        }
      } catch {
        toast.error('Failed to load bulk quotation');
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchQuote();
  }, [id]);

  const handleStatusChange = async (newStatus: string) => {
    try {
      setUpdatingStatus(true);
      const res = await fetch(`${apiUrl}/bulk-quotation/${id}/status`, {
        method: 'PATCH',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: newStatus }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setQuote(json.data);
        toast.success(`Status updated to ${newStatus}`);
      } else {
        toast.error(json.message || 'Failed to update status');
      }
    } catch {
      toast.error('Error updating status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Delete this bulk quotation permanently?')) return;
    try {
      const res = await fetch(`${apiUrl}/bulk-quotation/${id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        toast.success('Bulk quotation deleted');
        router.push('/dashboard/admin/bulk-quotations');
      } else {
        toast.error('Failed to delete');
      }
    } catch {
      toast.error('Error deleting bulk quotation');
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500">
        Loading bulk quotation...
      </div>
    );
  }

  if (!quote) {
    return (
      <div className="p-8 text-center space-y-3">
        <p className="text-slate-600">Bulk quotation not found.</p>
        <Link
          href="/dashboard/admin/bulk-quotations"
          className="inline-flex items-center gap-2 text-indigo-600 font-medium"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Bulk Quotations
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/70 p-4 md:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/admin/bulk-quotations"
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-600" />
              <h1 className="text-xl font-bold text-slate-900">
                {quote.bulkQuoteNumber}
              </h1>
            </div>
            <p className="text-xs text-slate-500">
              {quote.sourceFileName
                ? `Source: ${quote.sourceFileName} (${quote.sourceFileType})`
                : 'Bulk Quotation'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            disabled={updatingStatus}
            value={quote.status}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white font-medium"
          >
            <option value="draft">Draft</option>
            <option value="sent">Sent</option>
            <option value="viewed">Viewed</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="converted">Converted</option>
          </select>

          <button
            onClick={() => handleStatusChange('approved')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700"
          >
            <CheckCircle className="w-4 h-4" />
            Approve
          </button>

          <button
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 text-red-600 text-sm font-medium hover:bg-red-100"
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </button>
        </div>
      </div>

      <QuotationDocument
        quoteNumber={quote.bulkQuoteNumber}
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
        billingAddress={quote.customer?.billingAddress}
        shippingAddress={quote.customer?.shippingAddress || quote.customer?.billingAddress}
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
        paymentTerms={quote.paymentTerms}
        deliveryTerms={quote.deliveryTerms}
        notes={quote.notes}
      />
    </div>
  );
}

export default function ProtectedBulkQuotationDetailPage() {
  return (
    <WithAuth requiredRoles={['admin']}>
      <BulkQuotationDetailPage />
    </WithAuth>
  );
}
