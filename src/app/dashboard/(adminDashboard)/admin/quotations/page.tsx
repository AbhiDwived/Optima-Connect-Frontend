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
  FileText,
  RotateCcw,
  Eye,
  Trash2,
  Share2,
  CheckCircle,
  Clock,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  X,
  ExternalLink,
  Download,
  Layers,
} from 'lucide-react';
import toast from 'react-hot-toast';
import QuotationDocument from '@/app/(commonLayout)/components/ui/QuotationDocument';

interface QuotationRow {
  _id: string;
  quoteNumber: string;
  quoteDate: string;
  validUntil: string;
  validityDays: number;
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

function QuotationsPage() {
  const [quotations, setQuotations] = useState<QuotationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(15);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Quick preview modal
  const [selectedQuote, setSelectedQuote] = useState<QuotationRow | null>(null);

  // Off-screen download trigger
  const [downloadingQuote, setDownloadingQuote] = useState<QuotationRow | null>(null);

  const handleDownloadPdf = (quote: QuotationRow) => {
    setSelectedQuote(null); // close preview if open to avoid querySelector collision
    setDownloadingQuote(quote);
    setTimeout(() => setDownloadingQuote(null), 6000);
  };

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

  const fetchQuotations = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams({
        page: String(currentPage),
        limit: String(itemsPerPage),
        ...(statusFilter !== 'all' && { status: statusFilter }),
        ...(searchTerm.trim() && { search: searchTerm.trim() }),
      });

      const res = await fetch(`${apiUrl}/quotation?${queryParams.toString()}`, {
        credentials: 'include',
        headers: getAuthHeaders(),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        setQuotations(json.data || []);
        if (json.meta) {
          setTotalPages(json.meta.totalPages || 1);
          setTotalCount(json.meta.total || 0);
        }
      } else {
        toast.error(json.message || 'Failed to fetch quotations');
      }
    } catch (err: any) {
      toast.error(err.message || 'Error connecting to quotation service');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuotations();
  }, [currentPage, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchQuotations();
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      const res = await fetch(`${apiUrl}/quotation/${id}/status`, {
        method: 'PATCH',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(`Status updated to ${newStatus}`);
        setQuotations((prev) =>
          prev.map((q) => (q._id === id ? { ...q, status: newStatus as any } : q))
        );
        if (selectedQuote && selectedQuote._id === id) {
          setSelectedQuote({ ...selectedQuote, status: newStatus as any });
        }
      } else {
        toast.error(data.message || 'Failed to update status');
      }
    } catch (err: any) {
      toast.error(err.message || 'Error updating status');
    }
  };

  const handleDelete = async (id: string, quoteNum: string) => {
    if (!confirm(`Are you sure you want to delete quotation ${quoteNum}?`)) {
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
        toast.success('Quotation deleted successfully');
        setQuotations((prev) => prev.filter((q) => q._id !== id));
        if (selectedQuote && selectedQuote._id === id) {
          setSelectedQuote(null);
        }
      } else {
        toast.error(data.message || 'Failed to delete quotation');
      }
    } catch (err: any) {
      toast.error(err.message || 'Error deleting quotation');
    }
  };

  const stats = useMemo(() => {
    const total = quotations.length;
    const totalVal = quotations.reduce((acc, q) => acc + (q.grandTotal || 0), 0);
    const approved = quotations.filter(
      (q) => q.status === 'approved' || q.status === 'converted'
    ).length;
    const pending = quotations.filter((q) => q.status === 'draft' || q.status === 'sent').length;
    return { total, totalVal, approved, pending };
  }, [quotations]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
      case 'converted':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'sent':
      case 'viewed':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'rejected':
      case 'expired':
        return 'bg-red-100 text-red-800 border-red-300';
      default:
        return 'bg-amber-100 text-amber-800 border-amber-300';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50/60 p-4 sm:p-6 lg:p-8">
      {/* Top Banner / Breadcrumb */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
            Commercial Quotations
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Generate customized B2B price quotes with dynamic rates, GST invoices, and instant
            WhatsApp sharing.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => fetchQuotations()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50"
            title="Refresh list"
          >
            <RotateCcw className="h-4 w-4" /> Refresh
          </button>
          <Link
            href="/dashboard/admin/bulk-quotations"
            className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-semibold text-indigo-700 shadow-sm hover:bg-indigo-100"
          >
            <Layers className="h-4 w-4" /> Bulk Quotations
          </Link>
          <Link
            href="/dashboard/admin/bulk-quotations/create"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" /> New Bulk Quotation
          </Link>
          <Link
            href="/dashboard/admin/quotations/create"
            className="inline-flex items-center gap-2 rounded-lg bg-[#F6550C] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#d94806]"
          >
            <Plus className="h-4 w-4" /> Create Quotation
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase">Total Quotes</span>
            <FileText className="h-5 w-5 text-[#F6550C]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-gray-900">{totalCount || stats.total}</p>
          <span className="text-xs text-gray-400">All-time generated</span>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase">Drafts & Sent</span>
            <Clock className="h-5 w-5 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-600">{stats.pending}</p>
          <span className="text-xs text-gray-400">In negotiation</span>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase">Approved / Done</span>
            <CheckCircle className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-600">{stats.approved}</p>
          <span className="text-xs text-gray-400">Converted deals</span>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase">Total Quoted</span>
            <TrendingUp className="h-5 w-5 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-gray-900">₹{formatPrice(stats.totalVal)}</p>
          <span className="text-xs text-gray-400">Current page value</span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="mb-6 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Status Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {['all', 'draft', 'sent', 'approved', 'converted', 'expired'].map((tab) => (
              <button
                key={tab}
                onClick={() => {
                  setStatusFilter(tab);
                  setCurrentPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  statusFilter === tab
                    ? 'bg-[#F6550C] text-white shadow-sm'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {tab === 'all' ? 'All Quotes' : tab}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search quote #, customer, phone, company, GSTIN..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white py-1.5 pl-9 pr-20 text-xs focus:border-[#F6550C] focus:outline-none focus:ring-1 focus:ring-[#F6550C]"
            />
            <button
              type="submit"
              className="absolute right-1 top-1/2 -translate-y-1/2 rounded-md bg-gray-100 px-2 py-1 text-[11px] font-medium text-gray-700 hover:bg-gray-200"
            >
              Search
            </button>
          </form>
        </div>
      </div>

      {/* Quotation Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#F6550C] border-t-transparent"></div>
          </div>
        ) : quotations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <FileText className="h-12 w-12 text-gray-300" />
            <h3 className="mt-3 text-sm font-semibold text-gray-900">No Quotations Found</h3>
            <p className="mt-1 text-xs text-gray-500">
              Get started by creating a new customized quotation for your customer.
            </p>
            <Link
              href="/dashboard/admin/quotations/create"
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#F6550C] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#d94806]"
            >
              <Plus className="h-4 w-4" /> Create First Quotation
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-left text-xs">
              <thead className="bg-gray-50 text-gray-600 font-semibold uppercase">
                <tr>
                  <th className="px-4 py-3">Quote # & Date</th>
                  <th className="px-4 py-3">Customer / Company</th>
                  <th className="px-4 py-3 text-center">Items</th>
                  <th className="px-4 py-3 text-right">Grand Total (₹)</th>
                  <th className="px-4 py-3">Valid Till</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {quotations.map((quote) => {
                  const isExpired = new Date(quote.validUntil) < new Date();
                  return (
                    <tr key={quote._id} className="hover:bg-gray-50/80 transition-colors">
                      {/* Quote # */}
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="font-mono font-bold text-[#F6550C]">
                          {quote.quoteNumber}
                        </span>
                        <div className="text-[11px] text-gray-500">
                          {formatDate(quote.quoteDate || quote.createdAt)}
                        </div>
                      </td>

                      {/* Customer Info */}
                      <td className="px-4 py-3">
                        <div className="font-semibold text-gray-900">
                          {quote.customer?.companyName
                            ? quote.customer.companyName
                            : quote.customer?.name}
                        </div>
                        {quote.customer?.companyName && (
                          <div className="text-[11px] text-gray-500">
                            Attn: {quote.customer.name}
                          </div>
                        )}
                        <div className="flex items-center gap-1.5 text-[11px] text-gray-500">
                          <span>📞 {quote.customer?.phone}</span>
                          {quote.customer?.gstin && (
                            <span className="rounded bg-gray-100 px-1 font-mono text-[10px]">
                              GST: {quote.customer.gstin}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Items */}
                      <td className="whitespace-nowrap px-4 py-3 text-center font-medium">
                        {quote.items?.length || 0} Products
                        <div className="text-[11px] text-gray-500">
                          ({quote.totalQuantity} units)
                        </div>
                      </td>

                      {/* Grand Total */}
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <span className="font-bold text-gray-900">
                          ₹{formatPrice(quote.grandTotal)}
                        </span>
                        <div className="text-[10px] text-gray-400">Incl. GST & Freight</div>
                      </td>

                      {/* Validity */}
                      <td className="whitespace-nowrap px-4 py-3">
                        <div
                          className={`text-xs ${
                            isExpired && quote.status !== 'approved' && quote.status !== 'converted'
                              ? 'font-bold text-red-600'
                              : 'text-gray-700'
                          }`}
                        >
                          {formatDate(quote.validUntil)}
                        </div>
                        <div className="text-[10px] text-gray-400">
                          {quote.validityDays || 7} Days Validity
                        </div>
                      </td>

                      {/* Status Dropdown */}
                      <td className="whitespace-nowrap px-4 py-3 text-center">
                        <select
                          value={quote.status}
                          onChange={(e) => handleStatusChange(quote._id, e.target.value)}
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide cursor-pointer focus:outline-none ${getStatusBadge(
                            quote.status
                          )}`}
                        >
                          <option value="draft">Draft</option>
                          <option value="sent">Sent</option>
                          <option value="approved">Approved</option>
                          <option value="converted">Converted</option>
                          <option value="rejected">Rejected</option>
                          <option value="expired">Expired</option>
                        </select>
                      </td>

                      {/* Actions */}
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Quick Preview Modal Button */}
                          <button
                            onClick={() => setSelectedQuote(quote)}
                            className="rounded p-1.5 text-gray-500 hover:bg-gray-100 hover:text-[#F6550C]"
                            title="Quick Preview"
                          >
                            <Eye className="h-4 w-4" />
                          </button>

                          {/* Full Page View / Print */}
                          <Link
                            href={`/dashboard/admin/quotations/${quote._id}`}
                            className="rounded p-1.5 text-gray-500 hover:bg-gray-100 hover:text-indigo-600"
                            title="Full Page Document"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Link>

                          {/* Download PDF */}
                          <button
                            onClick={() => handleDownloadPdf(quote)}
                            className="rounded p-1.5 text-gray-500 hover:bg-blue-50 hover:text-blue-600"
                            title="Download PDF"
                          >
                            <Download className="h-4 w-4" />
                          </button>

                          {/* WhatsApp Direct Share */}
                          <button
                            onClick={() => {
                              const cleanPhone = quote.customer?.phone?.replace(/\D/g, '') || '';
                              const formattedPhone = cleanPhone.startsWith('91')
                                ? cleanPhone
                                : cleanPhone.length === 10
                                ? `91${cleanPhone}`
                                : cleanPhone;
                              const shareUrl = `${window.location.origin}/quotation/${quote.publicToken || quote.quoteNumber}`;
                              const msg = encodeURIComponent(
                                `*Optima Connect Customized Quotation*\n\n` +
                                  `Dear ${quote.customer?.name},\n` +
                                  `Your quotation #${quote.quoteNumber} is ready.\n` +
                                  `Total: ₹${formatPrice(quote.grandTotal)} (Incl. GST)\n\n` +
                                  `Download & view here:\n${shareUrl}`
                              );
                              window.open(`https://wa.me/${formattedPhone}?text=${msg}`, '_blank');
                            }}
                            className="rounded p-1.5 text-emerald-600 hover:bg-emerald-50"
                            title="Share on WhatsApp"
                          >
                            <FaWhatsapp className="h-4 w-4" />
                          </button>

                          {/* Copy Link */}
                          <button
                            onClick={() => {
                              const shareUrl = `${window.location.origin}/quotation/${quote.publicToken || quote.quoteNumber}`;
                              navigator.clipboard.writeText(shareUrl);
                              toast.success('Quote link copied to clipboard!');
                            }}
                            className="rounded p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                            title="Copy Link"
                          >
                            <Share2 className="h-4 w-4" />
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => handleDelete(quote._id, quote.quoteNumber)}
                            className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3 bg-gray-50 text-xs">
            <span className="text-gray-500">
              Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
            </span>
            <div className="flex items-center gap-1">
              <button
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="rounded border border-gray-300 bg-white p-1 text-gray-700 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="rounded border border-gray-300 bg-white p-1 text-gray-700 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Off-screen PDF download renderer */}
      {downloadingQuote && (
        <div style={{ position: 'fixed', left: '-9999px', top: '-9999px', pointerEvents: 'none', zIndex: -1 }}>
          <QuotationDocument
            quoteNumber={downloadingQuote.quoteNumber}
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
            customerCin={(downloadingQuote.customer as any)?.cin}
            billingAddress={downloadingQuote.customer?.billingAddress}
            shippingAddress={downloadingQuote.customer?.shippingAddress || downloadingQuote.customer?.billingAddress}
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

      {/* Quick Preview Modal */}
      {selectedQuote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-xl bg-white p-6 shadow-2xl">
            <button
              onClick={() => setSelectedQuote(null)}
              className="absolute right-4 top-4 rounded-full p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
            >
              <X className="h-5 w-5" />
            </button>

            <QuotationDocument
              quoteNumber={selectedQuote.quoteNumber}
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
              customerCin={(selectedQuote.customer as any)?.cin}
              billingAddress={selectedQuote.customer?.billingAddress}
              shippingAddress={
                selectedQuote.customer?.shippingAddress || selectedQuote.customer?.billingAddress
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
    </div>
  );
}

export default function ProtectedQuotationsPage() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <QuotationsPage />
    </WithAuth>
  );
}
