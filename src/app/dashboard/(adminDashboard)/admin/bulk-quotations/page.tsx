'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useSelector } from 'react-redux';
import { RootState } from '@/app/lib/redux/store';
import WithAuth from '@/lib/utils/withAuth';
import { formatDate } from '@/lib/utils/date';
import { formatPrice } from '@/lib/utils/productUtils';
import { FaWhatsapp } from 'react-icons/fa';
import {
  Search,
  Plus,
  FileSpreadsheet,
  RotateCcw,
  Eye,
  Trash2,
  CheckCircle,
  Clock,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  X,
  Download,
  Layers,
} from 'lucide-react';
import toast from 'react-hot-toast';
import QuotationDocument from '@/app/(commonLayout)/components/ui/QuotationDocument';

interface BulkQuotationRow {
  _id: string;
  bulkQuoteNumber: string;
  quoteDate: string;
  validUntil: string;
  validityDays: number;
  sourceFileName?: string;
  sourceFileType?: string;
  customer: {
    name: string;
    phone: string;
    email?: string;
    companyName?: string;
    gstin?: string;
    billingAddress: {
      address: string;
      city: string;
      state: string;
      pincode: string;
    };
    shippingAddress: {
      address: string;
      city: string;
      state: string;
      pincode: string;
    };
  };
  items: Array<any>;
  totalQuantity: number;
  totalGrossAmount: number;
  totalOriginalAmount?: number;
  totalProductDiscount?: number;
  orderDiscount?: number;
  orderCouponCode?: string;
  shippingCost?: number;
  totalTaxableValue: number;
  totalCgst: number;
  totalSgst: number;
  totalIgst: number;
  grandTotal: number;
  grandTotalWords?: string;
  status: 'draft' | 'sent' | 'viewed' | 'approved' | 'rejected' | 'expired' | 'converted';
  publicToken: string;
  paymentTerms?: string;
  deliveryTerms?: string;
  notes?: string;
  createdAt: string;
}

function BulkQuotationsPage() {
  const [quotes, setQuotes] = useState<BulkQuotationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(15);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [selectedQuote, setSelectedQuote] = useState<BulkQuotationRow | null>(null);
  const [downloadingQuote, setDownloadingQuote] = useState<BulkQuotationRow | null>(null);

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

  const fetchBulkQuotations = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams({
        page: String(currentPage),
        limit: String(itemsPerPage),
        ...(statusFilter !== 'all' && { status: statusFilter }),
        ...(searchTerm.trim() && { search: searchTerm.trim() }),
      });

      const res = await fetch(`${apiUrl}/bulk-quotation?${queryParams.toString()}`, {
        credentials: 'include',
        headers: getAuthHeaders(),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        setQuotes(json.data || []);
        if (json.meta) {
          setTotalPages(json.meta.totalPages || 1);
          setTotalCount(json.meta.total || 0);
        }
      } else {
        toast.error(json.message || 'Failed to fetch bulk quotations');
      }
    } catch (err: any) {
      toast.error(err.message || 'Error connecting to bulk quotation service');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBulkQuotations();
  }, [currentPage, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchBulkQuotations();
  };

  const handleDelete = async (id: string, quoteNo: string) => {
    if (!confirm(`Delete bulk quotation ${quoteNo}?`)) return;
    try {
      const res = await fetch(`${apiUrl}/bulk-quotation/${id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success('Bulk quotation deleted');
        fetchBulkQuotations();
      } else {
        toast.error(json.message || 'Failed to delete');
      }
    } catch {
      toast.error('Error deleting bulk quotation');
    }
  };

  const handleDownloadPdf = (quote: BulkQuotationRow) => {
    setSelectedQuote(null);
    setDownloadingQuote(quote);
    setTimeout(() => setDownloadingQuote(null), 6000);
  };

  const handleWhatsAppShare = (quote: BulkQuotationRow) => {
    const cleanPhone = (quote.customer?.phone || '').replace(/\D/g, '');
    const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const msg = `Namaste ${quote.customer.name},\n\nAapka Bulk Quotation *${quote.bulkQuoteNumber}* (${quote.items?.length || 0} items, Total Qty: ${quote.totalQuantity}) ready hai.\n\n*Grand Total:* ₹${formatPrice(quote.grandTotal)}\n*Valid Until:* ${formatDate(quote.validUntil)}\n\nPlease review and confirm. — Team IndustryGuru`;
    window.open(
      `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const stats = useMemo(() => {
    const totalVal = quotes.reduce((acc, q) => acc + (q.grandTotal || 0), 0);
    const totalQty = quotes.reduce((acc, q) => acc + (q.totalQuantity || 0), 0);
    const approvedCount = quotes.filter((q) => q.status === 'approved').length;
    return { totalVal, totalQty, approvedCount };
  }, [quotes]);

  const toDocFormat = (q: BulkQuotationRow) => ({
    ...q,
    quoteNumber: q.bulkQuoteNumber,
  });

  return (
    <div className="min-h-screen bg-slate-50/70 p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-6 h-6 text-indigo-600" />
            <h1 className="text-2xl font-bold text-slate-900">
              Bulk Quotations (Excel / PDF)
            </h1>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Separate bulk quotation system — upload customer Excel/CSV/PDF, auto-match model numbers, and apply Brand & Category extra discounts.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/admin/bulk-quotations/create"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            New Bulk Quotation
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Total Bulk Quotes</span>
            <FileSpreadsheet className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{totalCount}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Page Quote Value</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            ₹{formatPrice(stats.totalVal)}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Total Units Quoted</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{stats.totalQty}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Approved</span>
            <CheckCircle className="w-4 h-4 text-green-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{stats.approvedCount}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search quote no, customer, company, source file..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium bg-slate-900 text-white rounded-xl hover:bg-slate-800"
          >
            Search
          </button>
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setStatusFilter('all');
              setCurrentPage(1);
              fetchBulkQuotations();
            }}
            className="p-2 text-slate-500 hover:text-slate-700 border border-slate-200 rounded-xl"
            title="Reset"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </form>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
        >
          <option value="all">All Status</option>
          <option value="draft">Draft</option>
          <option value="sent">Sent</option>
          <option value="viewed">Viewed</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="converted">Converted</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Bulk Quote #</th>
                <th className="px-4 py-3">Customer / Company</th>
                <th className="px-4 py-3">Source File</th>
                <th className="px-4 py-3">Items / Qty</th>
                <th className="px-4 py-3">Grand Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    Loading bulk quotations...
                  </td>
                </tr>
              ) : quotes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <p className="text-slate-500 mb-3">No bulk quotations found yet.</p>
                    <Link
                      href="/dashboard/admin/bulk-quotations/create"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium"
                    >
                      <Plus className="w-4 h-4" />
                      Create First Bulk Quotation
                    </Link>
                  </td>
                </tr>
              ) : (
                quotes.map((q) => (
                  <tr key={q._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-indigo-700">
                      <Link href={`/dashboard/admin/bulk-quotations/${q._id}`}>
                        {q.bulkQuoteNumber}
                      </Link>
                      <div className="text-xs text-slate-400 font-normal">
                        {formatDate(q.quoteDate)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">
                        {q.customer?.companyName || q.customer?.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {q.customer?.name} · {q.customer?.phone}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {q.sourceFileName ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-100">
                          <FileSpreadsheet className="w-3.5 h-3.5 text-indigo-600" />
                          {q.sourceFileName}
                        </span>
                      ) : (
                        <span className="text-slate-400">Manual / Paste</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-slate-800">
                        {q.items?.length || 0} SKUs
                      </span>
                      <div className="text-xs text-slate-500">{q.totalQuantity} units</div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      ₹{formatPrice(q.grandTotal)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2.5 py-1 rounded-full text-xs font-medium capitalize bg-indigo-50 text-indigo-700">
                        {q.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setSelectedQuote(q)}
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
                          title="Preview"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDownloadPdf(q)}
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-indigo-600"
                          title="Download PDF"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleWhatsAppShare(q)}
                          className="p-1.5 rounded-lg hover:bg-green-50 text-green-600"
                          title="Share on WhatsApp"
                        >
                          <FaWhatsapp className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(q._id, q.bulkQuoteNumber)}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-sm">
            <span className="text-slate-500">
              Page {currentPage} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => p - 1)}
                className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => p + 1)}
                className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Preview Modal */}
      {selectedQuote && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto p-4">
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="font-bold text-slate-900">
                Preview: {selectedQuote.bulkQuoteNumber}
              </h3>
              <button
                onClick={() => setSelectedQuote(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <QuotationDocument
              quoteNumber={selectedQuote.bulkQuoteNumber}
              quoteDate={formatDate(selectedQuote.quoteDate || selectedQuote.createdAt)}
              validUntil={formatDate(selectedQuote.validUntil)}
              validityDays={selectedQuote.validityDays}
              status={selectedQuote.status}
              publicToken={selectedQuote.publicToken}
              customerName={selectedQuote.customer?.name}
              customerPhone={selectedQuote.customer?.phone}
              customerEmail={selectedQuote.customer?.email}
              companyTitle={selectedQuote.customer?.companyName}
              customerGstin={selectedQuote.customer?.gstin}
              billingAddress={selectedQuote.customer?.billingAddress}
              shippingAddress={
                selectedQuote.customer?.shippingAddress ||
                selectedQuote.customer?.billingAddress
              }
              items={selectedQuote.items || []}
              totalQuantity={selectedQuote.totalQuantity}
              totalGrossAmount={selectedQuote.totalGrossAmount}
              totalOriginalAmount={selectedQuote.totalOriginalAmount}
              totalProductDiscount={selectedQuote.totalProductDiscount}
              orderDiscount={selectedQuote.orderDiscount}
              orderCouponCode={selectedQuote.orderCouponCode}
              shippingCost={selectedQuote.shippingCost}
              totalTaxableValue={selectedQuote.totalTaxableValue}
              totalCgst={selectedQuote.totalCgst}
              totalSgst={selectedQuote.totalSgst}
              totalIgst={selectedQuote.totalIgst}
              grandTotal={selectedQuote.grandTotal}
              grandTotalWords={selectedQuote.grandTotalWords}
              paymentTerms={selectedQuote.paymentTerms}
              deliveryTerms={selectedQuote.deliveryTerms}
              notes={selectedQuote.notes}
            />
          </div>
        </div>
      )}

      {/* Off-screen PDF download container */}
      {downloadingQuote && (
        <div className="fixed -left-[9999px] top-0 opacity-0 pointer-events-none">
          <QuotationDocument
            quoteNumber={downloadingQuote.bulkQuoteNumber}
            quoteDate={formatDate(downloadingQuote.quoteDate || downloadingQuote.createdAt)}
            validUntil={formatDate(downloadingQuote.validUntil)}
            validityDays={downloadingQuote.validityDays}
            status={downloadingQuote.status}
            publicToken={downloadingQuote.publicToken}
            customerName={downloadingQuote.customer?.name}
            customerPhone={downloadingQuote.customer?.phone}
            customerEmail={downloadingQuote.customer?.email}
            companyTitle={downloadingQuote.customer?.companyName}
            customerGstin={downloadingQuote.customer?.gstin}
            billingAddress={downloadingQuote.customer?.billingAddress}
            shippingAddress={
              downloadingQuote.customer?.shippingAddress ||
              downloadingQuote.customer?.billingAddress
            }
            items={downloadingQuote.items || []}
            totalQuantity={downloadingQuote.totalQuantity}
            totalGrossAmount={downloadingQuote.totalGrossAmount}
            totalOriginalAmount={downloadingQuote.totalOriginalAmount}
            totalProductDiscount={downloadingQuote.totalProductDiscount}
            orderDiscount={downloadingQuote.orderDiscount}
            orderCouponCode={downloadingQuote.orderCouponCode}
            shippingCost={downloadingQuote.shippingCost}
            totalTaxableValue={downloadingQuote.totalTaxableValue}
            totalCgst={downloadingQuote.totalCgst}
            totalSgst={downloadingQuote.totalSgst}
            totalIgst={downloadingQuote.totalIgst}
            grandTotal={downloadingQuote.grandTotal}
            grandTotalWords={downloadingQuote.grandTotalWords}
            paymentTerms={downloadingQuote.paymentTerms}
            deliveryTerms={downloadingQuote.deliveryTerms}
            notes={downloadingQuote.notes}
            autoSave={true}
          />
        </div>
      )}
    </div>
  );
}

export default function ProtectedBulkQuotationsPage() {
  return (
    <WithAuth requiredRoles={['admin']}>
      <BulkQuotationsPage />
    </WithAuth>
  );
}
