'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import axios from 'axios';
import WithAuth from '@/lib/utils/withAuth';
import { formatDate, formatDateTime } from '@/lib/utils/date';
import {
  Check,
  X,
  Star,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Send,
  Mail,
  MessageCircle,
  Search,
  ArrowLeft,
  ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface AdminReviewItem {
  _id: string;
  productId?: {
    _id: string;
    name?: string;
    urlSlug?: string;
    sku?: string;
    category?: string;
  } | string;
  productSlug?: string;
  userName?: string;
  title?: string;
  rating: number;
  comment: string;
  verifiedBuyer?: boolean;
  orderId?: string | null;
  status?: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  approvedAt?: string | null;
}

interface StatusCounts {
  pending: number;
  approved: number;
  rejected: number;
}

interface RequestCandidate {
  orderId: string;
  productId: string;
  userId: string;
  customerName: string;
  hasEmail: boolean;
  hasWhatsapp: boolean;
  whatsappLink: string | null;
  productName: string;
  productSlug: string;
  productCategory: string;
  deliveredAt: string | null;
  reviewUrl: string;
  token: string;
  requestedAt: string | null;
  requestedChannel: string | null;
  priorityRank: number;
}

function AdminReviewsPage() {
  const apiBase = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');

  // Top-level mode: 'reviews' (default All Reviews table) | 'request' (Request for Reviews panel)
  const [activeMode, setActiveMode] = useState<'reviews' | 'request'>('reviews');

  // --- All Reviews Table State ---
  const [reviews, setReviews] = useState<AdminReviewItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [counts, setCounts] = useState<StatusCounts>({ pending: 0, approved: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);
  const [moderatingId, setModeratingId] = useState<string | null>(null);
  const [expandedReviews, setExpandedReviews] = useState<Record<string, boolean>>({});

  // --- Request for Reviews State ---
  const [candidates, setCandidates] = useState<RequestCandidate[]>([]);
  const [candidatesLoading, setCandidatesLoading] = useState(false);
  const [reqSearch, setReqSearch] = useState('');
  const [reqCategory, setReqCategory] = useState('');
  const [reqDateFrom, setReqDateFrom] = useState('');
  const [reqDateTo, setReqDateTo] = useState('');
  const [reqChannel, setReqChannel] = useState<'all' | 'email' | 'whatsapp'>('all');
  const [hideRequested, setHideRequested] = useState(false);
  const [reqPage, setReqPage] = useState(1);
  const [selectedKeys, setSelectedKeys] = useState<Record<string, boolean>>({});
  const [sendingBulk, setSendingBulk] = useState(false);
  const [sentToday, setSentToday] = useState(0);
  const [dailyLimit, setDailyLimit] = useState(200);

  const REQ_PAGE_SIZE = 25;

  const fetchReviews = useCallback(async () => {
    if (!apiBase) return;
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        status: statusFilter,
        page: String(page),
        limit: '20',
      });
      if (searchQuery.trim()) qs.set('search', searchQuery.trim());
      if (categoryFilter.trim()) qs.set('category', categoryFilter.trim());
      if (dateFrom) qs.set('dateFrom', dateFrom);
      if (dateTo) qs.set('dateTo', dateTo);
      if (verifiedOnly) qs.set('verifiedOnly', 'true');

      const { data: json } = await axios.get(`${apiBase}/reviews/admin/list?${qs.toString()}`, {
        withCredentials: true,
      });
      setReviews(Array.isArray(json.data) ? json.data : []);
      setTotalPages(Math.max(1, Number(json.meta?.totalPages) || 1));
      if (json.meta?.counts) {
        setCounts(json.meta.counts);
      }
    } catch {
      toast.error('Could not load reviews.');
    } finally {
      setLoading(false);
    }
  }, [apiBase, statusFilter, page, searchQuery, categoryFilter, dateFrom, dateTo, verifiedOnly]);

  const fetchCandidates = useCallback(async () => {
    if (!apiBase) return;
    setCandidatesLoading(true);
    try {
      const qs = new URLSearchParams({ channel: reqChannel });
      if (reqSearch.trim()) qs.set('search', reqSearch.trim());
      if (reqCategory.trim()) qs.set('category', reqCategory.trim());
      if (reqDateFrom) qs.set('dateFrom', reqDateFrom);
      if (reqDateTo) qs.set('dateTo', reqDateTo);
      if (hideRequested) qs.set('hideRequested', 'true');

      const { data: json } = await axios.get(`${apiBase}/reviews/admin/request-candidates?${qs.toString()}`, {
        withCredentials: true,
      });
      setCandidates(Array.isArray(json.data) ? json.data : []);
      setSentToday(Number(json.meta?.sentToday || 0));
      setDailyLimit(Number(json.meta?.dailyLimit || 200));
      setReqPage(1);
    } catch {
      toast.error('Could not load review request candidates.');
    } finally {
      setCandidatesLoading(false);
    }
  }, [apiBase, reqChannel, reqSearch, reqCategory, reqDateFrom, reqDateTo, hideRequested]);

  useEffect(() => {
    if (activeMode === 'reviews') {
      fetchReviews();
    } else {
      fetchCandidates();
    }
  }, [activeMode, fetchReviews, fetchCandidates]);

  const handleModerate = async (reviewId: string, status: 'approved' | 'rejected') => {
    if (!apiBase) return;
    setModeratingId(reviewId);
    try {
      await axios.patch(
        `${apiBase}/reviews/admin/${reviewId}/moderate`,
        { status },
        { withCredentials: true }
      );
      toast.success(`Review ${status}`);
      await fetchReviews();
    } catch {
      toast.error(`Failed to mark review as ${status}`);
    } finally {
      setModeratingId(null);
    }
  };

  const rowKey = (c: RequestCandidate) => `${c.orderId}::${c.productId}`;

  const reqTotalPages = Math.max(1, Math.ceil(candidates.length / REQ_PAGE_SIZE));
  const pagedCandidates = useMemo(
    () => candidates.slice((reqPage - 1) * REQ_PAGE_SIZE, reqPage * REQ_PAGE_SIZE),
    [candidates, reqPage]
  );

  const selectedList = useMemo(
    () => candidates.filter((c) => selectedKeys[rowKey(c)]),
    [candidates, selectedKeys]
  );

  const allOnPageSelected =
    pagedCandidates.length > 0 && pagedCandidates.every((c) => selectedKeys[rowKey(c)]);

  const toggleSelectAllOnPage = () => {
    setSelectedKeys((prev) => {
      const next = { ...prev };
      const targetVal = !allOnPageSelected;
      for (const c of pagedCandidates) {
        next[rowKey(c)] = targetVal;
      }
      return next;
    });
  };

  const selectAllMatching = () => {
    const next: Record<string, boolean> = {};
    for (const c of candidates) {
      next[rowKey(c)] = true;
    }
    setSelectedKeys(next);
  };

  const clearSelection = () => setSelectedKeys({});

  const handleBulkSendRequests = async () => {
    if (!apiBase || selectedList.length === 0) return;
    const eligible = selectedList.filter((c) => c.hasEmail || c.hasWhatsapp);
    if (eligible.length === 0) {
      toast.error('None of the selected rows have an email or WhatsApp contact.');
      return;
    }

    setSendingBulk(true);
    try {
      const { data: json } = await axios.post(
        `${apiBase}/reviews/admin/send-requests`,
        {
          items: eligible.map((c) => ({
            orderId: c.orderId,
            productId: c.productId,
            channel: 'both',
          })),
        },
        { withCredentials: true }
      );
      toast.success(
        `Sent ${json.data?.sentCount || 0} request(s) via WhatsApp + Email${
          json.data?.skippedCount ? `, skipped ${json.data.skippedCount}` : ''
        }.`
      );
      clearSelection();
      await fetchCandidates();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to send review requests.');
    } finally {
      setSendingBulk(false);
    }
  };

  const handleWhatsappClick = async (c: RequestCandidate) => {
    if (!c.whatsappLink || !apiBase) return;
    window.open(c.whatsappLink, '_blank', 'noopener,noreferrer');
    try {
      await axios.post(
        `${apiBase}/reviews/admin/send-requests`,
        {
          items: [{ orderId: c.orderId, productId: c.productId, channel: 'whatsapp' }],
        },
        { withCredentials: true }
      );
      setCandidates((prev) =>
        prev.map((item) =>
          rowKey(item) === rowKey(c)
            ? { ...item, requestedAt: new Date().toISOString(), requestedChannel: 'whatsapp' }
            : item
        )
      );
      setSentToday((n) => n + 1);
    } catch {
      // Non-blocking: WhatsApp window already opened
    }
  };

  return (
    <div className="w-full p-4 sm:p-6 space-y-5">
      {/* Header + Top Action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {activeMode === 'reviews' ? 'Reviews & Moderation' : 'Request for Reviews'}
          </h1>
          <p className="text-sm text-gray-600 mt-0.5">
            {activeMode === 'reviews'
              ? 'Moderate customer reviews. Approved reviews feed into PDP star ratings and Google Rich Results.'
              : 'Per-product list of delivered orders where the customer has not yet reviewed that product.'}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {activeMode === 'reviews' ? (
            <button
              type="button"
              onClick={() => setActiveMode('request')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#F6550C] text-white text-sm font-semibold hover:bg-[#e04804] shadow-xs transition cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Request for Reviews
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActiveMode('reviews')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-gray-300 text-gray-800 text-sm font-semibold hover:bg-gray-50 transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to All Reviews
            </button>
          )}
        </div>
      </div>

      {activeMode === 'reviews' ? (
        <>
          {/* Status Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {(['all', 'pending', 'approved', 'rejected'] as const).map((tab) => {
                const active = statusFilter === tab;
                const badge =
                  tab === 'pending'
                    ? counts.pending
                    : tab === 'approved'
                    ? counts.approved
                    : tab === 'rejected'
                    ? counts.rejected
                    : counts.pending + counts.approved + counts.rejected;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      setStatusFilter(tab);
                      setPage(1);
                    }}
                    className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold capitalize transition cursor-pointer ${
                      active
                        ? 'bg-[#0A3D62] text-white'
                        : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    {tab} ({badge})
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={fetchReviews}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-gray-300 rounded-lg hover:bg-gray-50 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
          </div>

          {/* Filters */}
          <div className="bg-white border border-gray-200 rounded-xl p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search product or customer..."
                className="w-full pl-9 pr-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <input
              type="text"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              placeholder="Filter category (e.g. drill)..."
              className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              aria-label="From date"
              className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              aria-label="To date"
              className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none px-2">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => {
                  setVerifiedOnly(e.target.checked);
                  setPage(1);
                }}
                className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
              />
              Verified buyer only
            </label>
          </div>

          {/* All Reviews Table */}
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-600 uppercase">
                  <tr>
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Rating</th>
                    <th className="py-3 px-4 min-w-[240px]">Review</th>
                    <th className="py-3 px-4">Verified</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Submitted</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-gray-500">
                        Loading reviews...
                      </td>
                    </tr>
                  ) : reviews.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-gray-500">
                        No reviews match the current filters.
                      </td>
                    </tr>
                  ) : (
                    reviews.map((rev) => {
                      const prod =
                        typeof rev.productId === 'object' && rev.productId !== null ? rev.productId : null;
                      const prodSlug = prod?.urlSlug || rev.productSlug || prod?._id;
                      const currentStatus = rev.status || 'approved';
                      const isExpanded = Boolean(expandedReviews[rev._id]);
                      const isLong = (rev.comment || '').length > 110;

                      return (
                        <tr key={rev._id} className="hover:bg-gray-50/70 align-top">
                          <td className="py-3 px-4 max-w-[200px]">
                            {prodSlug ? (
                              <Link
                                href={`/product/${prodSlug}`}
                                target="_blank"
                                className="font-semibold text-[#0A3D62] hover:underline inline-flex items-center gap-1"
                              >
                                <span className="line-clamp-2">{prod?.name || prodSlug}</span>
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </Link>
                            ) : (
                              <span className="text-gray-700">{prod?.name || 'Product'}</span>
                            )}
                            {prod?.category && (
                              <p className="text-[11px] text-gray-500 mt-0.5">{prod.category}</p>
                            )}
                          </td>
                          <td className="py-3 px-4 font-medium text-gray-900 whitespace-nowrap">
                            {rev.userName || 'Anonymous'}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="flex items-center gap-0.5">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                  key={i}
                                  className={`w-3.5 h-3.5 ${
                                    i < rev.rating ? 'text-amber-500 fill-amber-500' : 'text-gray-300'
                                  }`}
                                />
                              ))}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-gray-700 max-w-md">
                            {rev.title && (
                              <p className="font-semibold text-gray-900 text-xs mb-0.5">{rev.title}</p>
                            )}
                            <p className={isExpanded ? 'whitespace-pre-line' : 'line-clamp-2'}>
                              {rev.comment}
                            </p>
                            {isLong && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedReviews((prev) => ({ ...prev, [rev._id]: !prev[rev._id] }))
                                }
                                className="text-xs font-semibold text-orange-700 hover:underline mt-0.5 cursor-pointer"
                              >
                                {isExpanded ? 'Show less' : 'Expand'}
                              </button>
                            )}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            {rev.verifiedBuyer ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <ShieldCheck className="w-3.5 h-3.5" />
                                Verified
                              </span>
                            ) : (
                              <span className="text-xs text-gray-400">—</span>
                            )}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${
                                currentStatus === 'approved'
                                  ? 'bg-green-100 text-green-800'
                                  : currentStatus === 'rejected'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {currentStatus}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-xs text-gray-500 whitespace-nowrap">
                            {rev.createdAt ? formatDateTime(rev.createdAt) : ''}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {currentStatus !== 'approved' && (
                                <button
                                  type="button"
                                  disabled={moderatingId === rev._id}
                                  onClick={() => handleModerate(rev._id, 'approved')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  Approve
                                </button>
                              )}
                              {currentStatus !== 'rejected' && (
                                <button
                                  type="button"
                                  disabled={moderatingId === rev._id}
                                  onClick={() => handleModerate(rev._id, 'rejected')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  Reject
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-sm disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Prev
              </button>
              <span className="text-sm text-gray-700">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-sm disabled:opacity-40 cursor-pointer"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          {/* Request for Reviews Filters */}
          <div className="bg-white border border-gray-200 rounded-xl p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={reqSearch}
                onChange={(e) => setReqSearch(e.target.value)}
                placeholder="Customer, product, order..."
                className="w-full pl-9 pr-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <input
              type="text"
              value={reqCategory}
              onChange={(e) => setReqCategory(e.target.value)}
              placeholder="Category (e.g. drill)..."
              className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
            <input
              type="date"
              value={reqDateFrom}
              onChange={(e) => setReqDateFrom(e.target.value)}
              aria-label="Delivered from"
              className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
            <input
              type="date"
              value={reqDateTo}
              onChange={(e) => setReqDateTo(e.target.value)}
              aria-label="Delivered to"
              className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
            <select
              value={reqChannel}
              onChange={(e) => setReqChannel(e.target.value as any)}
              className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              <option value="all">All channels</option>
              <option value="email">Has Email</option>
              <option value="whatsapp">Has WhatsApp</option>
            </select>
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-gray-700 cursor-pointer select-none px-1">
              <input
                type="checkbox"
                checked={hideRequested}
                onChange={(e) => setHideRequested(e.target.checked)}
                className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
              />
              Hide already requested
            </label>
          </div>

          {/* Bulk Action Bar */}
          <div className="bg-white border border-gray-200 rounded-xl p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-gray-700">
              <span>
                <strong>{candidates.length}</strong> un-reviewed (customer × product) pair(s)
              </span>
              <span className="text-gray-300">|</span>
              <span>
                Daily sends: <strong>{sentToday}</strong> / {dailyLimit}
              </span>
              {candidates.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={selectAllMatching}
                    className="text-xs font-semibold text-[#0A3D62] hover:underline cursor-pointer"
                  >
                    Select all ({candidates.length})
                  </button>
                  {selectedList.length > 0 && (
                    <button
                      type="button"
                      onClick={clearSelection}
                      className="text-xs font-semibold text-gray-500 hover:underline cursor-pointer"
                    >
                      Clear ({selectedList.length})
                    </button>
                  )}
                </>
              )}
            </div>

            <button
              type="button"
              disabled={sendingBulk || selectedList.length === 0}
              onClick={handleBulkSendRequests}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0A3D62] text-white text-sm font-semibold hover:bg-[#08304d] disabled:opacity-40 transition cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {sendingBulk
                ? 'Sending...'
                : `Send Review Request (${selectedList.length})`}
            </button>
          </div>

          {/* Candidates Table */}
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-600 uppercase">
                  <tr>
                    <th className="py-3 px-4 w-10">
                      <input
                        type="checkbox"
                        checked={allOnPageSelected}
                        onChange={toggleSelectAllOnPage}
                        aria-label="Select all on page"
                        className="rounded border-gray-300 text-orange-600 focus:ring-orange-500 cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Channels</th>
                    <th className="py-3 px-4">Product (Un-reviewed)</th>
                    <th className="py-3 px-4">Order &amp; Delivered</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">WhatsApp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {candidatesLoading ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-gray-500">
                        Loading eligible orders...
                      </td>
                    </tr>
                  ) : pagedCandidates.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-gray-500">
                        No un-reviewed delivered items match your filters.
                      </td>
                    </tr>
                  ) : (
                    pagedCandidates.map((c) => {
                      const key = rowKey(c);
                      const isRequested = Boolean(c.requestedAt);
                      return (
                        <tr
                          key={key}
                          className={`hover:bg-gray-50/70 ${isRequested ? 'bg-gray-50/60 text-gray-500' : ''}`}
                        >
                          <td className="py-3 px-4">
                            <input
                              type="checkbox"
                              checked={Boolean(selectedKeys[key])}
                              onChange={() =>
                                setSelectedKeys((prev) => ({ ...prev, [key]: !prev[key] }))
                              }
                              aria-label={`Select ${c.customerName} for ${c.productName}`}
                              className="rounded border-gray-300 text-orange-600 focus:ring-orange-500 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-4 font-medium text-gray-900 whitespace-nowrap">
                            {c.customerName}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              {c.hasEmail && (
                                <span title="Email available" className="text-blue-600">
                                  <Mail className="w-4 h-4" />
                                </span>
                              )}
                              {c.hasWhatsapp && (
                                <span title="WhatsApp available" className="text-emerald-600">
                                  <MessageCircle className="w-4 h-4" />
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4 max-w-[260px]">
                            <Link
                              href={`/product/${c.productSlug}`}
                              target="_blank"
                              className="font-semibold text-[#0A3D62] hover:underline line-clamp-1"
                            >
                              {c.productName}
                            </Link>
                            <div className="flex items-center gap-2 mt-0.5">
                              {c.productCategory && (
                                <span className="text-[11px] text-gray-500">{c.productCategory}</span>
                              )}
                              {c.priorityRank < 999 && (
                                <span className="text-[10px] font-bold uppercase px-1.5 py-0.2 rounded bg-orange-50 text-orange-700 border border-orange-200">
                                  Priority
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs whitespace-nowrap">
                            <div className="font-mono text-gray-700">#{c.orderId.slice(-6)}</div>
                            <div className="text-gray-500">
                              {c.deliveredAt ? formatDate(c.deliveredAt) : 'Delivered'}
                            </div>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap text-xs">
                            {c.requestedAt ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Requested ✓ ({formatDate(c.requestedAt)})
                              </span>
                            ) : (
                              <span className="text-gray-500">Not requested</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            {c.whatsappLink ? (
                              <button
                                type="button"
                                onClick={() => handleWhatsappClick(c)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                Send on WhatsApp
                              </button>
                            ) : (
                              <span className="text-xs text-gray-400">No phone</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {reqTotalPages > 1 && (
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={reqPage <= 1}
                onClick={() => setReqPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-sm disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Prev
              </button>
              <span className="text-sm text-gray-700">
                Page {reqPage} of {reqTotalPages}
              </span>
              <button
                type="button"
                disabled={reqPage >= reqTotalPages}
                onClick={() => setReqPage((p) => Math.min(reqTotalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-sm disabled:opacity-40 cursor-pointer"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function ProtectedAdminReviewsPage() {
  return (
    <WithAuth requiredRoles={['admin']}>
      <AdminReviewsPage />
    </WithAuth>
  );
}
