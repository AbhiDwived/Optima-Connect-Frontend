'use client';

import React, { useState, useEffect, useMemo, useCallback, Fragment } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Axios from 'axios';
import toast from '@/app/lib/toast';
import WithAuth from '@/lib/utils/withAuth';
import { formatDate, formatDateTime } from '@/lib/utils/date';
import {
  RotateCcw,
  RefreshCw,
  CheckCircle,
  Clock,
  AlertCircle,
  ExternalLink,
  Search,
  CreditCard,
  Building2,
  Package,
  X,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Check,
  Truck,
  Layers,
  Info,
} from 'lucide-react';

interface ReturnRequest {
  _id: string;
  orderId: string;
  userId: string;
  sellerId: string | { _id: string; userEmail: string; brand?: { name?: string } };
  reason: string;
  description: string;
  status: string;
  requestType?: string;
  createdAt: string;
  sellerResponse?: {
    decision: string;
    message: string;
  };
  refundDetails?: {
    amount: number;
    method: string;
    transactionId: string;
  };
  reverseShipmentStatus?: string;
  reversePickupAwb?: string;
  qcDecision?: {
    decision: string;
    notes?: string;
    decidedByRole: string;
  };
}

interface GatewayRefundStatus {
  isGatewayPayment: boolean;
  message?: string;
  error?: string;
  gatewayOrderId?: string;
  uniqueRequestId?: string;
  maximumEligibleRefundAmount?: number;
  thisAttempt?: {
    status?: string;
    sent_to_gateway?: boolean;
    error_message?: string;
  } | null;
}

interface OrderItem {
  name?: string;
  productName?: string;
  price?: number;
  quantity?: number;
  sellerName?: string;
  sellerEmail?: string;
  image?: string;
  productImage?: string | string[];
  productImages?: string[];
}

interface ShippingDetails {
  fullName?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  district?: string;
  pincode?: string;
  state?: string;
}

interface RefundOrder {
  _id: string;
  id?: string;
  orderId?: string;
  userId?: string;
  orderDate?: string;
  createdAt?: string;
  grandTotal?: number;
  totalPrice?: number;
  totalAmount?: number;
  paymentMethod: string;
  transactionId?: string;
  gatewayOrderId?: string;
  status: string;
  adminPaymentStatus?: string;
  sellerRefundApproval?: {
    decision: 'APPROVED' | 'REJECTED';
    message?: string;
    respondedAt?: string;
    respondedBy?: string;
  };
  refundDetails?: {
    amount: number;
    method: 'ORIGINAL_PAYMENT' | 'MANUAL' | string;
    processedAt?: string;
    transactionId?: string;
  };
  shippingDetails?: ShippingDetails;
  items?: OrderItem[];
  remarks?: string;
}

const formatOrderDateParts = (date: string) => {
  if (!date) return { dateStr: 'N/A', timeStr: '' };
  const d = new Date(date);
  if (isNaN(d.getTime())) return { dateStr: 'N/A', timeStr: '' };
  const day = String(d.getDate()).padStart(2, '0');
  const month = d.toLocaleDateString('en-GB', { month: 'short' });
  const year = String(d.getFullYear()).slice(-2);
  const time = d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return { dateStr: `${day}-${month}-${year}`, timeStr: time };
};

function AdminReturnPage() {
  const [activeTab, setActiveTab] = useState<'order_refunds' | 'rma_returns'>('order_refunds');
  const [orderRefunds, setOrderRefunds] = useState<RefundOrder[]>([]);
  const [returnRequests, setReturnRequests] = useState<ReturnRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date | null>(null);

  // Filters & Search for Order Refunds
  const [refundStatusFilter, setRefundStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [orderRefundsPage, setOrderRefundsPage] = useState<number>(1);
  const orderRefundsPageSize = 25;
  const [expandedOrderRowId, setExpandedOrderRowId] = useState<string | null>(null);

  // Filters & Search for RMA Returns
  const [rmaStatusFilter, setRmaStatusFilter] = useState<string>('all');
  const [rmaSearchQuery, setRmaSearchQuery] = useState<string>('');
  const [rmaPage, setRmaPage] = useState<number>(1);
  const rmaPageSize = 25;
  const [expandedRmaRowId, setExpandedRmaRowId] = useState<string | null>(null);

  // Manual NEFT Refund Modal State
  const [refundModalOrder, setRefundModalOrder] = useState<RefundOrder | null>(null);
  const [refundAmount, setRefundAmount] = useState<number | string>('');
  const [refundTxnId, setRefundTxnId] = useState<string>('');
  const [refundReason, setRefundReason] = useState<string>('');
  const [refundCancelOrder, setRefundCancelOrder] = useState<boolean>(true);
  const [processingRefund, setProcessingRefund] = useState<boolean>(false);

  // Quality Check states for RMA Returns
  const [qcModalReturn, setQcModalReturn] = useState<ReturnRequest | null>(null);
  const [qc, setQc] = useState({ decision: '', notes: '' });
  const [qcError, setQcError] = useState<string | null>(null);
  const [submittingQc, setSubmittingQc] = useState<boolean>(false);
  const [gatewayStatus, setGatewayStatus] = useState<Record<string, GatewayRefundStatus>>({});
  const [gatewayStatusLoading, setGatewayStatusLoading] = useState<string | null>(null);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || '/api';

  // Helper to determine if an order qualifies as a refund order
  const isRefundOrder = (order: RefundOrder): boolean => {
    const paySt = (order.adminPaymentStatus || '').toLowerCase();
    const st = (order.status || '').toLowerCase();
    const hasRefundDetails = Boolean(
      order.refundDetails &&
      (typeof order.refundDetails.amount === 'number' || Boolean(order.refundDetails.transactionId))
    );
    return (
      paySt === 'refunded' ||
      paySt === 'partially_refunded' ||
      paySt === 'refund_pending' ||
      paySt === 'refund_pending_seller' ||
      paySt === 'refund_rejected_by_seller' ||
      hasRefundDetails ||
      st.includes('refund') ||
      Boolean(order.sellerRefundApproval)
    );
  };

  const fetchData = useCallback(async () => {
    setRefreshing(true);
    try {
      // 1. Fetch orders from checkout to extract all order-level refunds
      const ordersPromise = Axios.get(`${apiUrl}/checkout`, {
        withCredentials: true,
      })
        .then((res) => {
          const allOrders: RefundOrder[] = res.data?.data || [];
          const refunds = allOrders.filter(isRefundOrder);
          setOrderRefunds(refunds);
        })
        .catch((err) => {
          console.error('Failed to fetch orders for refunds:', err);
        });

      // 2. Fetch RMA return & exchange tickets from /return/admin
      const rmaPromise = fetch(`${apiUrl}/return/admin`, {
        credentials: 'include',
      })
        .then(async (res) => {
          if (res.ok) {
            const data = await res.json();
            setReturnRequests(data.data || []);
          }
        })
        .catch((err) => {
          console.error('Failed to fetch RMA return requests:', err);
        });

      await Promise.allSettled([ordersPromise, rmaPromise]);
      setLastRefreshedAt(new Date());
    } catch (error) {
      console.error('Error fetching return & refund data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiUrl]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Approve Gateway Refund (for online payments in checkout)
  const handleApproveGatewayRefund = async (orderId: string, amount: number) => {
    if (!window.confirm(`Approve and process online refund of ₹${amount.toFixed(2)} for this order?`)) {
      return;
    }
    const loadingToastId = toast.loading('Processing gateway refund...');
    try {
      await Axios.patch(
        `${apiUrl}/checkout/approve-refund/${orderId}`,
        {},
        { withCredentials: true }
      );
      toast.dismiss(loadingToastId);
      toast.success('Refund approved and processed successfully via gateway');
      fetchData();
    } catch (err: unknown) {
      toast.dismiss(loadingToastId);
      const errorObj = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(errorObj?.response?.data?.message || errorObj?.message || 'Failed to process refund');
    }
  };

  // Open manual NEFT refund modal
  const openManualRefundModal = (order: RefundOrder) => {
    setRefundModalOrder(order);
    const defaultAmt =
      order.refundDetails?.amount ||
      order.grandTotal ||
      order.totalPrice ||
      order.totalAmount ||
      0;
    setRefundAmount(defaultAmt);
    setRefundTxnId('');
    setRefundReason('');
    setRefundCancelOrder(order.status !== 'Delivered' && order.status !== 'Canceled');
  };

  // Submit manual NEFT refund
  const handleRecordManualRefund = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!refundModalOrder) return;

    const numAmount = Number(refundAmount);
    if (isNaN(numAmount) || numAmount <= 0) {
      toast.error('Please enter a valid refund amount');
      return;
    }

    setProcessingRefund(true);
    const loadingToastId = toast.loading('Recording manual NEFT refund in database...');
    try {
      const orderKey = refundModalOrder._id || refundModalOrder.id;
      await Axios.patch(
        `${apiUrl}/checkout/manual-refund/${orderKey}`,
        {
          amount: numAmount,
          transactionId: refundTxnId.trim() || undefined,
          remarks: refundReason.trim() || undefined,
          updateStatusToCanceled: refundCancelOrder,
        },
        { withCredentials: true }
      );
      toast.dismiss(loadingToastId);
      toast.success('✅ NEFT refund recorded in database successfully!');
      setRefundModalOrder(null);
      fetchData();
    } catch (err: unknown) {
      toast.dismiss(loadingToastId);
      const errorObj = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(errorObj?.response?.data?.message || errorObj?.message || 'Failed to record refund');
    } finally {
      setProcessingRefund(false);
    }
  };

  // Quality-check decision for RMA returns
  const handleQcDecision = async (returnId: string) => {
    setQcError(null);
    setSubmittingQc(true);
    try {
      const res = await fetch(`${apiUrl}/return/admin/${returnId}/qc-decision`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(qc),
      });

      const data = await res.json().catch(() => null);

      if (res.ok) {
        setQcModalReturn(null);
        setQc({ decision: '', notes: '' });
        toast.success('Quality check submitted successfully');
        fetchData();
      } else {
        setQcError(data?.message || 'Failed to submit quality-check decision');
      }
    } catch (error) {
      console.error('Error submitting quality-check decision:', error);
      setQcError('Failed to submit quality-check decision');
    } finally {
      setSubmittingQc(false);
    }
  };

  // Diagnostic gateway refund status for RMA returns
  const checkGatewayStatus = async (returnId: string) => {
    setGatewayStatusLoading(returnId);
    try {
      const res = await fetch(`${apiUrl}/return/admin/${returnId}/gateway-refund-status`, {
        credentials: 'include',
      });
      const data = await res.json().catch(() => null);
      setGatewayStatus((prev) => ({
        ...prev,
        [returnId]: res.ok
          ? data.data
          : { isGatewayPayment: true, error: data?.message || 'Failed to check gateway status' },
      }));
    } catch (error) {
      console.error('Error checking gateway refund status:', error);
      setGatewayStatus((prev) => ({
        ...prev,
        [returnId]: { isGatewayPayment: true, error: 'Failed to check gateway status' },
      }));
    } finally {
      setGatewayStatusLoading(null);
    }
  };

  // Metrics computation
  const metrics = useMemo(() => {
    let completedCount = 0;
    let partiallyRefundedCount = 0;
    let pendingCount = 0;
    let awaitingSellerCount = 0;
    let totalRefundedAmount = 0;

    orderRefunds.forEach((o) => {
      const paySt = (o.adminPaymentStatus || '').toLowerCase();
      const amt = o.refundDetails?.amount || o.grandTotal || o.totalPrice || 0;

      if (paySt === 'refunded') {
        completedCount++;
        totalRefundedAmount += amt;
      } else if (paySt === 'partially_refunded') {
        partiallyRefundedCount++;
        totalRefundedAmount += amt;
      } else if (paySt === 'refund_pending') {
        pendingCount++;
      } else if (paySt === 'refund_pending_seller') {
        awaitingSellerCount++;
      }
    });

    return {
      totalOrderRefunds: orderRefunds.length,
      completedCount,
      partiallyRefundedCount,
      pendingCount,
      awaitingSellerCount,
      totalRefundedAmount,
      rmaCount: returnRequests.length,
    };
  }, [orderRefunds, returnRequests]);

  // Filtered order refunds
  const filteredOrderRefunds = useMemo(() => {
    return orderRefunds.filter((order) => {
      const paySt = (order.adminPaymentStatus || '').toLowerCase();

      // Sub-filter match
      if (refundStatusFilter === 'refunded' && paySt !== 'refunded') return false;
      if (refundStatusFilter === 'partially_refunded' && paySt !== 'partially_refunded') return false;
      if (refundStatusFilter === 'refund_pending' && paySt !== 'refund_pending') return false;
      if (refundStatusFilter === 'refund_pending_seller' && paySt !== 'refund_pending_seller') return false;

      // Search query match
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const orderIdMatch = (order._id || '').toLowerCase().includes(q);
        const nameMatch = (order.shippingDetails?.fullName || '').toLowerCase().includes(q);
        const emailMatch = (order.shippingDetails?.email || '').toLowerCase().includes(q);
        const phoneMatch = (order.shippingDetails?.phone || '').toLowerCase().includes(q);
        const cityMatch = (order.shippingDetails?.city || '').toLowerCase().includes(q);
        const txnMatch = (order.refundDetails?.transactionId || order.transactionId || '').toLowerCase().includes(q);
        if (!orderIdMatch && !nameMatch && !emailMatch && !phoneMatch && !cityMatch && !txnMatch) {
          return false;
        }
      }

      return true;
    });
  }, [orderRefunds, refundStatusFilter, searchQuery]);

  // Paginated order refunds
  const totalOrderPages = Math.max(1, Math.ceil(filteredOrderRefunds.length / orderRefundsPageSize));
  const paginatedOrderRefunds = useMemo(() => {
    const start = (orderRefundsPage - 1) * orderRefundsPageSize;
    return filteredOrderRefunds.slice(start, start + orderRefundsPageSize);
  }, [filteredOrderRefunds, orderRefundsPage, orderRefundsPageSize]);

  // Filtered RMA returns
  const filteredRmaReturns = useMemo(() => {
    return returnRequests.filter((req) => {
      if (rmaStatusFilter !== 'all' && req.status !== rmaStatusFilter) {
        return false;
      }
      if (rmaSearchQuery.trim()) {
        const q = rmaSearchQuery.toLowerCase().trim();
        const orderMatch = (req.orderId || '').toLowerCase().includes(q);
        const userMatch = (req.userId || '').toLowerCase().includes(q);
        const reasonMatch = (req.reason || '').toLowerCase().includes(q);
        const descMatch = (req.description || '').toLowerCase().includes(q);
        const awbMatch = (req.reversePickupAwb || '').toLowerCase().includes(q);
        const sellerMatch =
          typeof req.sellerId === 'object'
            ? (req.sellerId.brand?.name || req.sellerId.userEmail || '').toLowerCase().includes(q)
            : (req.sellerId || '').toLowerCase().includes(q);
        if (!orderMatch && !userMatch && !reasonMatch && !descMatch && !awbMatch && !sellerMatch) {
          return false;
        }
      }
      return true;
    });
  }, [returnRequests, rmaStatusFilter, rmaSearchQuery]);

  // Paginated RMA returns
  const totalRmaPages = Math.max(1, Math.ceil(filteredRmaReturns.length / rmaPageSize));
  const paginatedRmaReturns = useMemo(() => {
    const start = (rmaPage - 1) * rmaPageSize;
    return filteredRmaReturns.slice(start, start + rmaPageSize);
  }, [filteredRmaReturns, rmaPage, rmaPageSize]);

  const getRmaStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING_SELLER_REVIEW': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'APPROVED': return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'REJECTED': return 'bg-rose-100 text-rose-800 border-rose-300';
      case 'AWAITING_RECEIPT': return 'bg-indigo-100 text-indigo-800 border-indigo-300';
      case 'QC_PENDING': return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'QC_REJECTED': return 'bg-rose-100 text-rose-800 border-rose-300';
      case 'REFUND_PROCESSED': return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'COMPLETED': return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getItemImage = (item: OrderItem): string => {
    if (typeof item.image === 'string' && item.image) return item.image;
    if (typeof item.productImage === 'string' && item.productImage) return item.productImage;
    if (Array.isArray(item.productImages) && item.productImages[0]) return item.productImages[0];
    if (Array.isArray(item.productImage) && item.productImage[0]) return item.productImage[0];
    return '';
  };

  if (loading) {
    return (
      <div className="w-full my-6 px-3 sm:px-6 space-y-6">
        <h1 className="text-2xl sm:text-3xl font-bold mb-6 text-gray-900 tracking-tight">Return & Refund Management</h1>
        <div className="flex flex-col items-center justify-center py-20 text-gray-500">
          <RefreshCw className="w-8 h-8 animate-spin text-[#F6550C] mb-3" />
          <p className="text-base font-medium">Loading returns and refunds data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full my-6 px-3 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight flex items-center gap-2">
            Return & Refund Management
            <span className="text-xs sm:text-sm font-semibold px-2.5 py-0.5 bg-gray-100 text-gray-700 rounded-full border border-gray-200">
              {metrics.totalOrderRefunds} Refunds · {metrics.rmaCount} RMA
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Track and process marketplace order refunds, customer returns, reverse shipments, and quality inspections.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {lastRefreshedAt && (
            <span className="text-xs text-gray-500 hidden sm:inline">
              Updated {lastRefreshedAt.toLocaleTimeString()}
            </span>
          )}
          <button
            className="inline-flex items-center gap-1.5 border border-gray-300 text-gray-700 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium hover:bg-gray-50 bg-white transition-colors disabled:opacity-50 shadow-xs"
            onClick={fetchData}
            disabled={refreshing}
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-gray-500 mb-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Order Refunds</span>
            <RotateCcw className="w-4 h-4 text-[#F6550C]" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-gray-900">{metrics.totalOrderRefunds}</div>
          <p className="text-xs text-gray-500 mt-0.5">
            ₹{metrics.totalRefundedAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })} settled
          </p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-emerald-600 mb-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Refunded (Settled)</span>
            <CheckCircle className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-emerald-700">
            {metrics.completedCount}
            {metrics.partiallyRefundedCount > 0 && (
              <span className="text-xs font-semibold text-blue-600 ml-2">
                (+{metrics.partiallyRefundedCount} partial)
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-0.5">Paid to customers</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-amber-600 mb-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Action Required</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-amber-600">{metrics.pendingCount + metrics.awaitingSellerCount}</div>
          <p className="text-xs text-gray-500 mt-0.5">
            {metrics.pendingCount} admin ready · {metrics.awaitingSellerCount} seller
          </p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-indigo-600 mb-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">RMA Return Requests</span>
            <Package className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-indigo-700">{metrics.rmaCount}</div>
          <p className="text-xs text-gray-500 mt-0.5">Physical returns / exchanges</p>
        </div>
      </div>

      {/* Main Tab Navigation */}
      <div className="flex border-b border-gray-200">
        <button
          className={`py-3 px-5 text-sm font-semibold border-b-2 flex items-center gap-2 transition-colors ${
            activeTab === 'order_refunds'
              ? 'border-[#F6550C] text-[#F6550C]'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
          onClick={() => {
            setActiveTab('order_refunds');
            setOrderRefundsPage(1);
          }}
        >
          <RotateCcw className="w-4 h-4" />
          Order Refunds
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-bold ${
              activeTab === 'order_refunds' ? 'bg-orange-100 text-[#F6550C]' : 'bg-gray-100 text-gray-600'
            }`}
          >
            {metrics.totalOrderRefunds}
          </span>
        </button>

        <button
          className={`py-3 px-5 text-sm font-semibold border-b-2 flex items-center gap-2 transition-colors ${
            activeTab === 'rma_returns'
              ? 'border-[#F6550C] text-[#F6550C]'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
          onClick={() => {
            setActiveTab('rma_returns');
            setRmaPage(1);
          }}
        >
          <Package className="w-4 h-4" />
          Item Returns & Exchanges (RMA)
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-bold ${
              activeTab === 'rma_returns' ? 'bg-orange-100 text-[#F6550C]' : 'bg-gray-100 text-gray-600'
            }`}
          >
            {metrics.rmaCount}
          </span>
        </button>
      </div>

      {/* TAB 1: ORDER REFUNDS TABLE FORM */}
      {activeTab === 'order_refunds' && (
        <div className="space-y-4">
          {/* Sub-filters & Search Toolbar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-gray-200 shadow-2xs">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { label: 'All Refunds', key: 'all', count: metrics.totalOrderRefunds },
                { label: 'Refunded (Settled)', key: 'refunded', count: metrics.completedCount },
                { label: 'Partially Refunded', key: 'partially_refunded', count: metrics.partiallyRefundedCount },
                { label: 'Refund Pending', key: 'refund_pending', count: metrics.pendingCount },
                { label: 'Awaiting Seller', key: 'refund_pending_seller', count: metrics.awaitingSellerCount },
              ].map((f) => (
                <button
                  key={f.key}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                    refundStatusFilter === f.key
                      ? 'bg-gray-900 text-white shadow-xs'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                  onClick={() => {
                    setRefundStatusFilter(f.key);
                    setOrderRefundsPage(1);
                  }}
                >
                  {f.label}
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                      refundStatusFilter === f.key ? 'bg-gray-800 text-gray-100' : 'bg-gray-200 text-gray-700'
                    }`}
                  >
                    {f.count}
                  </span>
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search order ID, customer, UTR, city..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setOrderRefundsPage(1);
                }}
                className="w-full pl-9 pr-8 py-1.5 text-xs bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#F6550C] focus:bg-white"
              />
              {searchQuery && (
                <button
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
                  onClick={() => setSearchQuery('')}
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Full Width Order Refunds Table */}
          <div className="w-full overflow-x-auto rounded-xl shadow border border-gray-200 bg-white">
            <table className="min-w-full bg-white text-sm text-left">
              <thead className="bg-gray-50 text-gray-600 uppercase text-xs font-semibold border-b border-gray-200">
                <tr>
                  <th className="py-3 px-4">Order ID & Date</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Items</th>
                  <th className="py-3 px-4 text-center">Order Total</th>
                  <th className="py-3 px-4 text-center">Refund Amount</th>
                  <th className="py-3 px-4 text-center">Refund Status</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="text-gray-700 divide-y divide-gray-100">
                {paginatedOrderRefunds.length > 0 ? (
                  paginatedOrderRefunds.map((order) => {
                    const paySt = (order.adminPaymentStatus || '').toLowerCase();
                    const isRefunded = paySt === 'refunded';
                    const isPartiallyRefunded =
                      paySt === 'partially_refunded' ||
                      (Boolean(order.refundDetails?.amount) &&
                        Boolean(order.refundDetails?.transactionId) &&
                        !isRefunded &&
                        paySt !== 'refund_pending' &&
                        paySt !== 'refund_pending_seller');
                    const isPending = paySt === 'refund_pending';
                    const isAwaitingSeller = paySt === 'refund_pending_seller';
                    const isSellerRejected = paySt === 'refund_rejected_by_seller';
                    const refundAmt =
                      order.refundDetails?.amount ||
                      order.grandTotal ||
                      order.totalPrice ||
                      order.totalAmount ||
                      0;
                    const isOnlineGateway =
                      order.paymentMethod === 'hdfc' &&
                      Boolean(order.gatewayOrderId || order.transactionId);
                    const { dateStr, timeStr } = formatOrderDateParts(order.createdAt || order.orderDate || '');
                    const isExpanded = expandedOrderRowId === order._id;

                    const totalItemsCount = (order.items || []).reduce(
                      (sum, item) => sum + (item.quantity || 1),
                      0
                    );
                    const firstItem = (order.items || [])[0];
                    const firstItemName = firstItem?.productName || firstItem?.name || 'Item';
                    const firstItemImg = firstItem ? getItemImage(firstItem) : '';
                    const remainingItemsCount = Math.max(0, (order.items || []).length - 1);

                    return (
                      <React.Fragment key={order._id}>
                        <tr className={`hover:bg-gray-50/80 transition-colors ${isExpanded ? 'bg-orange-50/20' : ''}`}>
                          {/* Order ID & Date */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="flex flex-col gap-1">
                              <Link
                                href={`/dashboard/admin/orders/${order._id}`}
                                className="font-mono text-gray-900 font-bold hover:text-[#F6550C] inline-flex items-center gap-1 group text-xs sm:text-sm"
                              >
                                #{order._id.slice(-8).toUpperCase()}
                                <ArrowUpRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-[#F6550C] transition-colors" />
                              </Link>
                              <div className="text-[11px] text-gray-500">
                                <span>{dateStr}</span>
                                {timeStr && <span className="font-mono text-gray-400 ml-1">{timeStr}</span>}
                              </div>
                              <div>
                                <span className="inline-block px-2 py-0.5 rounded text-[10px] font-medium bg-gray-100 text-gray-700 border border-gray-200">
                                  {order.status}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Customer */}
                          <td className="py-3.5 px-4 min-w-[180px] max-w-[240px]">
                            <div className="font-medium text-gray-900 text-xs truncate" title={order.shippingDetails?.fullName || 'N/A'}>
                              {order.shippingDetails?.fullName || 'N/A'}
                            </div>
                            <div className="text-[11px] text-gray-500 truncate" title={order.shippingDetails?.email || 'N/A'}>
                              {order.shippingDetails?.email || 'N/A'}
                            </div>
                            <div className="text-[11px] text-gray-400 font-mono">
                              {order.shippingDetails?.phone || 'N/A'}
                            </div>
                            {order.shippingDetails?.city && (
                              <div className="text-[10px] text-gray-400 truncate">
                                {order.shippingDetails.city}
                                {order.shippingDetails.pincode ? ` (${order.shippingDetails.pincode})` : ''}
                              </div>
                            )}
                          </td>

                          {/* Items */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="flex items-center gap-2 max-w-[220px]">
                              {firstItemImg ? (
                                <div className="w-9 h-9 rounded-lg bg-gray-100 border border-gray-200 overflow-hidden relative shrink-0">
                                  <Image
                                    src={firstItemImg}
                                    alt={firstItemName}
                                    fill
                                    className="object-cover"
                                    unoptimized
                                  />
                                </div>
                              ) : (
                                <div className="w-9 h-9 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center text-gray-400 shrink-0">
                                  <Package className="w-4 h-4 text-gray-400" />
                                </div>
                              )}
                              <div className="flex flex-col min-w-0">
                                <span className="font-semibold text-gray-900 text-xs truncate max-w-[140px]" title={firstItemName}>
                                  {firstItemName}
                                </span>
                                <span className="text-[10px] text-gray-500">
                                  {totalItemsCount} item{totalItemsCount !== 1 ? 's' : ''}
                                  {remainingItemsCount > 0 && ` (+${remainingItemsCount} more)`}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Order Total & Payment Method */}
                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            <div className="flex flex-col items-center">
                              <span className="font-bold text-gray-900 text-xs sm:text-sm">
                                ₹{(order.grandTotal || order.totalPrice || 0).toFixed(2)}
                              </span>
                              <span className="text-[10px] font-medium text-gray-500 capitalize">
                                {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online Gateway'}
                              </span>
                              {order.transactionId && (
                                <span className="text-[9px] font-mono text-gray-400 max-w-[120px] truncate" title={order.transactionId}>
                                  Txn: {order.transactionId}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Refund Amount & Method */}
                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            <div className="flex flex-col items-center">
                              <span className="font-bold text-base text-gray-900">
                                ₹{refundAmt.toFixed(2)}
                              </span>
                              <span
                                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                                  order.refundDetails?.method === 'MANUAL'
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : 'bg-blue-50 text-blue-800 border-blue-200'
                                }`}
                              >
                                {order.refundDetails?.method === 'MANUAL' ? 'NEFT / Bank' : 'Online Gateway'}
                              </span>
                              {order.refundDetails?.transactionId && (
                                <span
                                  className="text-[9px] font-mono text-gray-600 bg-gray-100 px-1.5 py-0.5 rounded mt-0.5 max-w-[130px] truncate"
                                  title={`Ref/UTR: ${order.refundDetails.transactionId}`}
                                >
                                  Ref: {order.refundDetails.transactionId}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Refund Status */}
                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            {isRefunded && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                <CheckCircle className="w-3 h-3 text-emerald-600" />
                                Refunded
                              </span>
                            )}
                            {isPartiallyRefunded && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-300">
                                <CheckCircle className="w-3 h-3 text-blue-600" />
                                Partially Refunded
                              </span>
                            )}
                            {isPending && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800 border border-yellow-300">
                                <Clock className="w-3 h-3 text-yellow-600" />
                                Refund Pending
                              </span>
                            )}
                            {isAwaitingSeller && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-300">
                                <Clock className="w-3 h-3 text-amber-600" />
                                Awaiting Seller
                              </span>
                            )}
                            {isSellerRejected && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-300">
                                <AlertCircle className="w-3 h-3 text-rose-600" />
                                Seller Rejected
                              </span>
                            )}
                            {!isRefunded && !isPartiallyRefunded && !isPending && !isAwaitingSeller && !isSellerRejected && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 border border-gray-300 capitalize">
                                {order.adminPaymentStatus || order.status || 'N/A'}
                              </span>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-1.5">
                              {/* Gateway Refund button if online & pending */}
                              {isOnlineGateway && isPending && (
                                <button
                                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-2.5 py-1 rounded-md text-xs shadow-xs transition-colors flex items-center gap-1"
                                  onClick={() => handleApproveGatewayRefund(order._id, refundAmt)}
                                  title="Approve refund via HDFC Gateway"
                                >
                                  <CreditCard className="w-3 h-3" />
                                  <span>Gateway</span>
                                </button>
                              )}

                              {/* Manual NEFT button if pending, awaiting seller, or partially refunded */}
                              {(isPending || isAwaitingSeller || isPartiallyRefunded) && (
                                <button
                                  className="bg-[#F6550C] hover:bg-orange-600 text-white font-medium px-2.5 py-1 rounded-md text-xs shadow-xs transition-colors flex items-center gap-1"
                                  onClick={() => openManualRefundModal(order)}
                                  title={isPartiallyRefunded ? 'Record another NEFT bank refund' : 'Record manual NEFT bank refund'}
                                >
                                  <Building2 className="w-3 h-3" />
                                  <span>{isPartiallyRefunded ? 'Add NEFT' : 'Record NEFT'}</span>
                                </button>
                              )}

                              {/* View Order Link */}
                              <Link
                                href={`/dashboard/admin/orders/${order._id}`}
                                className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-2 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 transition-colors"
                                title="View Complete Order"
                              >
                                <span>Order</span>
                                <ExternalLink className="w-3 h-3" />
                              </Link>

                              {/* Expand Row Details */}
                              <button
                                className="text-gray-500 hover:text-gray-900 p-1 rounded hover:bg-gray-100 transition-colors"
                                onClick={() => setExpandedOrderRowId(isExpanded ? null : order._id)}
                                title={isExpanded ? 'Collapse Details' : 'Expand Details'}
                              >
                                {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                              </button>
                            </div>
                          </td>
                        </tr>

                        {/* Expandable Details Sub-row */}
                        {isExpanded && (
                          <tr className="bg-gray-50/90 border-b border-gray-200">
                            <td colSpan={7} className="p-4 sm:p-5 text-xs text-gray-700">
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {/* Customer Shipping Address */}
                                <div className="bg-white p-3.5 rounded-lg border border-gray-200">
                                  <span className="font-bold text-gray-700 uppercase tracking-wider block mb-2 text-[11px]">
                                    Shipping Destination
                                  </span>
                                  <p className="font-semibold text-gray-900 text-sm">
                                    {order.shippingDetails?.fullName}
                                  </p>
                                  <p className="text-gray-600 mt-1">{order.shippingDetails?.address || 'No street address'}</p>
                                  <p className="text-gray-600">
                                    {order.shippingDetails?.city}
                                    {order.shippingDetails?.state ? `, ${order.shippingDetails.state}` : ''}
                                    {order.shippingDetails?.pincode ? ` - ${order.shippingDetails.pincode}` : ''}
                                  </p>
                                  <p className="text-gray-500 mt-1 font-mono">
                                    Phone: {order.shippingDetails?.phone || 'N/A'}
                                  </p>
                                </div>

                                {/* Items Breakdown */}
                                <div className="bg-white p-3.5 rounded-lg border border-gray-200">
                                  <span className="font-bold text-gray-700 uppercase tracking-wider block mb-2 text-[11px]">
                                    Ordered Items Breakdown ({order.items?.length || 0})
                                  </span>
                                  <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                                    {(order.items || []).map((it, idx) => (
                                      <div key={idx} className="flex items-center justify-between gap-2 border-b border-gray-50 pb-1.5 last:border-0 last:pb-0">
                                        <div className="truncate min-w-0">
                                          <p className="font-medium text-gray-800 truncate" title={it.productName || it.name}>
                                            {it.productName || it.name}
                                          </p>
                                          <p className="text-[10px] text-gray-400">
                                            Seller: {it.sellerName || it.sellerEmail || 'Platform'}
                                          </p>
                                        </div>
                                        <div className="text-right shrink-0">
                                          <span className="font-mono text-gray-700 font-semibold">
                                            ₹{(it.price || 0).toFixed(2)}
                                          </span>
                                          <span className="text-gray-400 ml-1">×{it.quantity || 1}</span>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>

                                {/* Refund & Audit Info */}
                                <div className="bg-white p-3.5 rounded-lg border border-gray-200">
                                  <span className="font-bold text-gray-700 uppercase tracking-wider block mb-2 text-[11px]">
                                    Refund & Audit Ledger
                                  </span>
                                  <div className="space-y-1.5">
                                    <div className="flex justify-between">
                                      <span className="text-gray-500">Refund Amount:</span>
                                      <span className="font-bold text-gray-900">₹{refundAmt.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-gray-500">Method:</span>
                                      <span className="font-medium text-gray-800">
                                        {order.refundDetails?.method === 'MANUAL' ? 'NEFT Bank Transfer' : 'Original Payment Gateway'}
                                      </span>
                                    </div>
                                    {order.refundDetails?.transactionId && (
                                      <div className="flex justify-between">
                                        <span className="text-gray-500">Bank UTR / Txn:</span>
                                        <span className="font-mono text-gray-900 font-medium">
                                          {order.refundDetails.transactionId}
                                        </span>
                                      </div>
                                    )}
                                    {order.refundDetails?.processedAt && (
                                      <div className="flex justify-between">
                                        <span className="text-gray-500">Settled Date:</span>
                                        <span className="text-gray-800 font-medium">
                                          {formatDateTime(order.refundDetails.processedAt)}
                                        </span>
                                      </div>
                                    )}
                                    {order.remarks && (
                                      <div className="pt-2 border-t border-gray-100 text-gray-600">
                                        <span className="font-semibold text-gray-700">Remarks:</span> {order.remarks}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-gray-500">
                      <div className="max-w-xs mx-auto space-y-2">
                        <RotateCcw className="w-8 h-8 text-gray-300 mx-auto mb-1" />
                        <p className="text-sm font-semibold text-gray-700">No Refund Orders Found</p>
                        <p className="text-xs text-gray-400">
                          {searchQuery || refundStatusFilter !== 'all'
                            ? 'No refunds match your active filter or search query. Try clearing filters.'
                            : 'No order refunds have been recorded yet.'}
                        </p>
                        {(searchQuery || refundStatusFilter !== 'all') && (
                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery('');
                              setRefundStatusFilter('all');
                              setOrderRefundsPage(1);
                            }}
                            className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 bg-orange-50 text-[#F6550C] rounded-md text-xs font-semibold hover:bg-orange-100"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Reset Filters</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Bar for Order Refunds */}
          {totalOrderPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-2 text-xs sm:text-sm text-gray-600">
              <div>
                Showing{' '}
                <span className="font-semibold text-gray-900">
                  {(orderRefundsPage - 1) * orderRefundsPageSize + 1}
                </span>{' '}
                to{' '}
                <span className="font-semibold text-gray-900">
                  {Math.min(orderRefundsPage * orderRefundsPageSize, filteredOrderRefunds.length)}
                </span>{' '}
                of{' '}
                <span className="font-semibold text-gray-900">
                  {filteredOrderRefunds.length}
                </span>{' '}
                refunds
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={orderRefundsPage <= 1}
                  onClick={() => setOrderRefundsPage((prev) => Math.max(1, prev - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed bg-white"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <span className="px-3 py-1.5 text-xs font-semibold text-gray-800">
                  Page {orderRefundsPage} of {totalOrderPages}
                </span>

                <button
                  type="button"
                  disabled={orderRefundsPage >= totalOrderPages}
                  onClick={() => setOrderRefundsPage((prev) => Math.min(totalOrderPages, prev + 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed bg-white"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: RMA RETURNS & EXCHANGES TABLE FORM */}
      {activeTab === 'rma_returns' && (
        <div className="space-y-4">
          {/* Sub-filters & Search Toolbar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-gray-200 shadow-2xs">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { label: 'All RMA Requests', key: 'all' },
                { label: 'Pending Seller', key: 'PENDING_SELLER_REVIEW' },
                { label: 'Approved', key: 'APPROVED' },
                { label: 'Awaiting Receipt', key: 'AWAITING_RECEIPT' },
                { label: 'QC Pending', key: 'QC_PENDING' },
                { label: 'Refund Processed', key: 'REFUND_PROCESSED' },
                { label: 'Rejected', key: 'REJECTED' },
              ].map((f) => (
                <button
                  key={f.key}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                    rmaStatusFilter === f.key
                      ? 'bg-gray-900 text-white shadow-xs'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                  onClick={() => {
                    setRmaStatusFilter(f.key);
                    setRmaPage(1);
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search order ID, seller, AWB, reason..."
                value={rmaSearchQuery}
                onChange={(e) => {
                  setRmaSearchQuery(e.target.value);
                  setRmaPage(1);
                }}
                className="w-full pl-9 pr-8 py-1.5 text-xs bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#F6550C] focus:bg-white"
              />
              {rmaSearchQuery && (
                <button
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
                  onClick={() => setRmaSearchQuery('')}
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Full Width RMA Table */}
          <div className="w-full overflow-x-auto rounded-xl shadow border border-gray-200 bg-white">
            <table className="min-w-full bg-white text-sm text-left">
              <thead className="bg-gray-50 text-gray-600 uppercase text-xs font-semibold border-b border-gray-200">
                <tr>
                  <th className="py-3 px-4">Ticket & Order</th>
                  <th className="py-3 px-4">Customer / User</th>
                  <th className="py-3 px-4">Seller</th>
                  <th className="py-3 px-4">Return Reason</th>
                  <th className="py-3 px-4 text-center">Reverse Logistics</th>
                  <th className="py-3 px-4 text-center">Status & QC</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="text-gray-700 divide-y divide-gray-100">
                {paginatedRmaReturns.length > 0 ? (
                  paginatedRmaReturns.map((returnReq) => {
                    const isExpanded = expandedRmaRowId === returnReq._id;
                    const sellerName =
                      typeof returnReq.sellerId === 'object'
                        ? returnReq.sellerId.brand?.name || returnReq.sellerId.userEmail
                        : returnReq.sellerId;
                    const isQcEligible =
                      returnReq.status === 'QC_PENDING' || returnReq.status === 'AWAITING_RECEIPT';

                    return (
                      <React.Fragment key={returnReq._id}>
                        <tr className={`hover:bg-gray-50/80 transition-colors ${isExpanded ? 'bg-orange-50/20' : ''}`}>
                          {/* Ticket & Order */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center gap-1.5">
                                <Link
                                  href={`/dashboard/admin/orders/${returnReq.orderId}`}
                                  className="font-mono text-gray-900 font-bold hover:text-[#F6550C] inline-flex items-center gap-1 group text-xs sm:text-sm"
                                >
                                  #{returnReq.orderId.slice(-8).toUpperCase()}
                                  <ArrowUpRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-[#F6550C] transition-colors" />
                                </Link>
                                {returnReq.requestType === 'EXCHANGE' ? (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-700 border border-purple-200">
                                    Exchange
                                  </span>
                                ) : (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700 border border-blue-200">
                                    Return
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] text-gray-500">{formatDate(returnReq.createdAt)}</span>
                            </div>
                          </td>

                          {/* Customer / User ID */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="flex flex-col">
                              <span className="font-mono text-xs text-gray-900 truncate max-w-[150px]" title={returnReq.userId}>
                                {returnReq.userId}
                              </span>
                              <span className="text-[10px] text-gray-400">Customer ID</span>
                            </div>
                          </td>

                          {/* Seller */}
                          <td className="py-3.5 px-4 min-w-[150px] max-w-[200px]">
                            <div className="font-medium text-xs text-gray-900 truncate" title={sellerName}>
                              {sellerName}
                            </div>
                            {returnReq.sellerResponse ? (
                              <span
                                className={`inline-block mt-0.5 px-1.5 py-0.2 rounded text-[10px] font-semibold ${
                                  returnReq.sellerResponse.decision?.toLowerCase() === 'approved'
                                    ? 'bg-green-100 text-green-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                Seller: {returnReq.sellerResponse.decision}
                              </span>
                            ) : (
                              <span className="text-[10px] text-gray-400">Awaiting seller response</span>
                            )}
                          </td>

                          {/* Reason */}
                          <td className="py-3.5 px-4 min-w-[180px] max-w-[240px]">
                            <div className="font-semibold text-xs text-gray-900 capitalize">
                              {returnReq.reason.replace(/_/g, ' ')}
                            </div>
                            {returnReq.description && (
                              <p className="text-[11px] text-gray-500 truncate mt-0.5" title={returnReq.description}>
                                {returnReq.description}
                              </p>
                            )}
                          </td>

                          {/* Reverse Logistics */}
                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            {returnReq.reversePickupAwb || returnReq.reverseShipmentStatus ? (
                              <div className="flex flex-col items-center">
                                {returnReq.reversePickupAwb && (
                                  <span className="font-mono text-[11px] font-bold text-gray-800 bg-gray-100 px-2 py-0.5 rounded border border-gray-200">
                                    AWB: {returnReq.reversePickupAwb}
                                  </span>
                                )}
                                {returnReq.reverseShipmentStatus && (
                                  <span className="text-[10px] text-gray-500 font-medium capitalize mt-0.5">
                                    {returnReq.reverseShipmentStatus.replace(/_/g, ' ')}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-gray-400 text-xs italic">Not assigned</span>
                            )}
                          </td>

                          {/* Status & QC */}
                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            <div className="flex flex-col items-center gap-1">
                              <span
                                className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold border ${getRmaStatusColor(
                                  returnReq.status
                                )}`}
                              >
                                {returnReq.status.replace(/_/g, ' ')}
                              </span>
                              {returnReq.qcDecision && (
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                    returnReq.qcDecision.decision === 'PASS'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-rose-100 text-rose-800'
                                  }`}
                                >
                                  QC: {returnReq.qcDecision.decision}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-1.5">
                              {/* QC Button if pending */}
                              {isQcEligible && (
                                <button
                                  className="bg-orange-500 hover:bg-orange-600 text-white font-medium px-2.5 py-1 rounded-md text-xs shadow-xs transition-colors flex items-center gap-1"
                                  onClick={() => {
                                    setQcModalReturn(returnReq);
                                    setQc({ decision: '', notes: '' });
                                    setQcError(null);
                                  }}
                                  title="Perform QC Check"
                                >
                                  <Check className="w-3 h-3" />
                                  <span>QC Check</span>
                                </button>
                              )}

                              {/* Diagnostic Gateway Status Button */}
                              {!returnReq.refundDetails && (
                                <button
                                  className="bg-white hover:bg-gray-50 border border-gray-300 text-gray-700 font-medium px-2 py-1 rounded-md text-xs shadow-xs transition-colors disabled:opacity-50"
                                  onClick={() => checkGatewayStatus(returnReq._id)}
                                  disabled={gatewayStatusLoading === returnReq._id}
                                  title="Check Gateway Refund Status"
                                >
                                  {gatewayStatusLoading === returnReq._id ? 'Checking…' : 'Gateway Status'}
                                </button>
                              )}

                              {/* View Order Link */}
                              <Link
                                href={`/dashboard/admin/orders/${returnReq.orderId}`}
                                className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-2 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 transition-colors"
                                title="View Associated Order"
                              >
                                <span>Order</span>
                                <ExternalLink className="w-3 h-3" />
                              </Link>

                              {/* Expand Row Details */}
                              <button
                                className="text-gray-500 hover:text-gray-900 p-1 rounded hover:bg-gray-100 transition-colors"
                                onClick={() => setExpandedRmaRowId(isExpanded ? null : returnReq._id)}
                                title={isExpanded ? 'Collapse Details' : 'Expand Details'}
                              >
                                {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                              </button>
                            </div>
                          </td>
                        </tr>

                        {/* Expandable RMA Details Sub-row */}
                        {isExpanded && (
                          <tr className="bg-gray-50/90 border-b border-gray-200">
                            <td colSpan={7} className="p-4 sm:p-5 text-xs text-gray-700">
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {/* Customer Description */}
                                <div className="bg-white p-3.5 rounded-lg border border-gray-200">
                                  <span className="font-bold text-gray-700 uppercase tracking-wider block mb-2 text-[11px]">
                                    Customer Issue Description
                                  </span>
                                  <p className="text-gray-800 leading-relaxed bg-gray-50 p-2.5 rounded border border-gray-100">
                                    {returnReq.description || 'No detailed message provided by customer.'}
                                  </p>
                                </div>

                                {/* Seller Decision & Notes */}
                                <div className="bg-white p-3.5 rounded-lg border border-gray-200">
                                  <span className="font-bold text-gray-700 uppercase tracking-wider block mb-2 text-[11px]">
                                    Seller Response
                                  </span>
                                  {returnReq.sellerResponse ? (
                                    <div className="space-y-1.5">
                                      <p className="font-medium text-gray-800">
                                        Decision: <span className="capitalize font-bold">{returnReq.sellerResponse.decision}</span>
                                      </p>
                                      {returnReq.sellerResponse.message && (
                                        <p className="text-gray-600 bg-gray-50 p-2 rounded border border-gray-100 mt-1">
                                          {returnReq.sellerResponse.message}
                                        </p>
                                      )}
                                    </div>
                                  ) : (
                                    <p className="text-gray-400 italic">No seller response recorded yet.</p>
                                  )}
                                </div>

                                {/* QC Decision & Refund Details */}
                                <div className="bg-white p-3.5 rounded-lg border border-gray-200">
                                  <span className="font-bold text-gray-700 uppercase tracking-wider block mb-2 text-[11px]">
                                    Inspection & Resolution
                                  </span>
                                  <div className="space-y-2">
                                    {returnReq.qcDecision && (
                                      <div className="p-2 rounded bg-gray-50 border border-gray-100">
                                        <p className="font-bold text-gray-800">
                                          QC Decision: {returnReq.qcDecision.decision}
                                        </p>
                                        <p className="text-[11px] text-gray-500">Decided by: {returnReq.qcDecision.decidedByRole}</p>
                                        {returnReq.qcDecision.notes && (
                                          <p className="text-gray-600 mt-1">Notes: {returnReq.qcDecision.notes}</p>
                                        )}
                                      </div>
                                    )}

                                    {returnReq.refundDetails && (
                                      <div className="p-2 rounded bg-emerald-50 border border-emerald-200 text-emerald-900">
                                        <p className="font-bold">Refund Settled: ₹{Math.abs(returnReq.refundDetails.amount).toFixed(2)}</p>
                                        <p className="text-[11px]">Method: {returnReq.refundDetails.method}</p>
                                        <p className="text-[11px] font-mono">Txn: {returnReq.refundDetails.transactionId}</p>
                                      </div>
                                    )}

                                    {/* Gateway Diagnostic Result */}
                                    {gatewayStatus[returnReq._id] && (
                                      <div className="p-2 rounded bg-blue-50 border border-blue-200 text-blue-900 text-[11px]">
                                        <p className="font-semibold mb-0.5">Gateway Diagnostics:</p>
                                        {gatewayStatus[returnReq._id].error ? (
                                          <p className="text-rose-700">{gatewayStatus[returnReq._id].error}</p>
                                        ) : (
                                          <p>{gatewayStatus[returnReq._id].message || 'Gateway status checked successfully.'}</p>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-gray-500">
                      <div className="max-w-xs mx-auto space-y-2">
                        <Package className="w-8 h-8 text-gray-300 mx-auto mb-1" />
                        <p className="text-sm font-semibold text-gray-700">No RMA Return Requests Found</p>
                        <p className="text-xs text-gray-400">
                          {rmaSearchQuery || rmaStatusFilter !== 'all'
                            ? 'No RMA tickets match your active filter or search query.'
                            : 'No customer return requests have been filed yet.'}
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Bar for RMA */}
          {totalRmaPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-2 text-xs sm:text-sm text-gray-600">
              <div>
                Showing{' '}
                <span className="font-semibold text-gray-900">
                  {(rmaPage - 1) * rmaPageSize + 1}
                </span>{' '}
                to{' '}
                <span className="font-semibold text-gray-900">
                  {Math.min(rmaPage * rmaPageSize, filteredRmaReturns.length)}
                </span>{' '}
                of{' '}
                <span className="font-semibold text-gray-900">
                  {filteredRmaReturns.length}
                </span>{' '}
                requests
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={rmaPage <= 1}
                  onClick={() => setRmaPage((prev) => Math.max(1, prev - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed bg-white"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <span className="px-3 py-1.5 text-xs font-semibold text-gray-800">
                  Page {rmaPage} of {totalRmaPages}
                </span>

                <button
                  type="button"
                  disabled={rmaPage >= totalRmaPages}
                  onClick={() => setRmaPage((prev) => Math.min(totalRmaPages, prev + 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed bg-white"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* QUALITY CHECK MODAL FOR RMA */}
      {qcModalReturn && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
          onClick={() => !submittingQc && setQcModalReturn(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <Check className="w-5 h-5 text-orange-600" />
                <h3 className="text-lg font-bold text-gray-900">Quality Check Inspection</h3>
              </div>
              <button
                className="text-gray-400 hover:text-gray-600 p-1"
                onClick={() => !submittingQc && setQcModalReturn(null)}
                disabled={submittingQc}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                <p className="text-gray-500">Associated Order</p>
                <p className="font-bold text-sm text-gray-900 mt-0.5">
                  Order #{qcModalReturn.orderId}
                </p>
                <p className="text-gray-600 mt-1">
                  Return Reason: <span className="font-semibold capitalize">{qcModalReturn.reason.replace(/_/g, ' ')}</span>
                </p>
                {qcModalReturn.description && (
                  <p className="text-gray-500 italic mt-0.5">&ldquo;{qcModalReturn.description}&rdquo;</p>
                )}
              </div>

              {qcError && (
                <p className="text-rose-700 bg-rose-50 border border-rose-200 rounded p-2.5 text-xs">{qcError}</p>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Inspection Outcome <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-3">
                  <button
                    type="button"
                    className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold border transition-colors flex items-center justify-center gap-1.5 ${
                      qc.decision === 'PASS'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'border-emerald-600 text-emerald-700 hover:bg-emerald-50 bg-white'
                    }`}
                    onClick={() => setQc({ ...qc, decision: 'PASS' })}
                  >
                    <Check className="w-4 h-4" /> Pass (Item in good order)
                  </button>
                  <button
                    type="button"
                    className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold border transition-colors flex items-center justify-center gap-1.5 ${
                      qc.decision === 'FAIL'
                        ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                        : 'border-rose-600 text-rose-700 hover:bg-rose-50 bg-white'
                    }`}
                    onClick={() => setQc({ ...qc, decision: 'FAIL' })}
                  >
                    <X className="w-4 h-4" /> Fail (Damaged / Not acceptable)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Quality Check Inspector Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  value={qc.notes}
                  onChange={(e) => setQc({ ...qc, notes: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#F6550C] focus:outline-none"
                  placeholder="e.g. Received unopened with intact platform seal"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 text-xs font-medium"
                  onClick={() => setQcModalReturn(null)}
                  disabled={submittingQc}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!qc.decision || submittingQc}
                  onClick={() => handleQcDecision(qcModalReturn._id)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-lg text-xs font-semibold shadow-xs disabled:opacity-50"
                >
                  {submittingQc ? 'Submitting…' : 'Submit Inspection Decision'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MANUAL NEFT REFUND MODAL */}
      {refundModalOrder && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
          onClick={() => !processingRefund && setRefundModalOrder(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[#F6550C]" />
                <h3 className="text-lg font-bold text-gray-900">Record NEFT / Bank Refund</h3>
              </div>
              <button
                className="text-gray-400 hover:text-gray-600 p-1"
                onClick={() => !processingRefund && setRefundModalOrder(null)}
                disabled={processingRefund}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordManualRefund} className="space-y-4 text-xs">
              <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                <p className="text-gray-500">Order Reference</p>
                <p className="font-bold text-sm text-gray-900 mt-0.5">
                  Order #{refundModalOrder._id.slice(-8).toUpperCase()} ({refundModalOrder._id})
                </p>
                <p className="text-gray-600 mt-1">
                  Customer: {refundModalOrder.shippingDetails?.fullName} ({refundModalOrder.shippingDetails?.phone})
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Refund Amount (₹) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#F6550C] focus:outline-none"
                  placeholder="e.g. 1500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Bank Reference / UTR Number
                </label>
                <input
                  type="text"
                  value={refundTxnId}
                  onChange={(e) => setRefundTxnId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#F6550C] focus:outline-none font-mono"
                  placeholder="e.g. NEFT123456789 (leave blank for auto-generated)"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Internal Remarks / Customer Reason
                </label>
                <textarea
                  rows={2}
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#F6550C] focus:outline-none"
                  placeholder="e.g. Transferred via HDFC net banking on 31-Oct"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="cancelOrderCheck"
                  checked={refundCancelOrder}
                  onChange={(e) => setRefundCancelOrder(e.target.checked)}
                  className="w-4 h-4 text-[#F6550C] rounded focus:ring-[#F6550C]"
                />
                <label htmlFor="cancelOrderCheck" className="text-gray-700 cursor-pointer">
                  Update order status to <span className="font-semibold text-red-600">Canceled</span> and release inventory
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 text-xs font-medium"
                  onClick={() => setRefundModalOrder(null)}
                  disabled={processingRefund}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processingRefund}
                  className="bg-[#F6550C] hover:bg-orange-600 text-white px-5 py-2 rounded-lg text-xs font-semibold shadow-xs disabled:opacity-50"
                >
                  {processingRefund ? 'Recording…' : 'Record Refund in Database'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProtectedAdminReturnPage() {
  return (
    <WithAuth requiredRoles={['admin']}>
      <AdminReturnPage />
    </WithAuth>
  );
}
