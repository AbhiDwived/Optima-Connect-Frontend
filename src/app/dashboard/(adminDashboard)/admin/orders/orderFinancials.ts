/**
 * Utility functions for computing accurate order financials, including
 * gross totals, refund amounts, and net final amounts for the admin dashboard.
 */

export interface OrderFinancialSummary {
  grossTotal: number;
  refundAmount: number;
  netFinalAmount: number;
  isFullyRefunded: boolean;
  isPartiallyRefunded: boolean;
  hasRefund: boolean;
}

export interface OrderItemLike {
  productId?: string;
  _id?: string;
  name?: string;
  productName?: string;
  price?: number;
  quantity?: number;
  taxAmount?: number;
  gstRate?: number;
  refundAmount?: number;
  isRefunded?: boolean;
}

export interface RefundDetailsLike {
  amount?: number;
  method?: string;
  processedAt?: string | Date;
  transactionId?: string;
  isPartial?: boolean;
  items?: Array<{
    productId?: string;
    refundAmount?: number;
    totalWithTax?: number;
  }>;
  reason?: string;
}

export interface OrderLike {
  _id?: string;
  id?: string;
  status?: string;
  adminPaymentStatus?: string;
  grandTotal?: number;
  totalPrice?: number;
  totalAmount?: number;
  items?: OrderItemLike[];
  refundDetails?: RefundDetailsLike;
}

/**
 * Check if an order is partially refunded (only some items/amount refunded, order remains active)
 */
export const isOrderPartiallyRefunded = (order?: OrderLike | null): boolean => {
  if (!order) return false;
  const payStatus = (order.adminPaymentStatus || "").toLowerCase();
  if (payStatus === "partially_refunded") return true;
  if (payStatus === "refunded") return false;

  const items = order.items || [];
  const refundedItemsCount = items.filter((it) => it.isRefunded).length;
  if (items.length > 1 && refundedItemsCount > 0 && refundedItemsCount < items.length) {
    return true;
  }

  const detailItems = order.refundDetails?.items || [];
  if (items.length > 1 && detailItems.length > 0 && detailItems.length < items.length) {
    return true;
  }

  if (order.refundDetails?.isPartial === true) {
    return true;
  }

  const grandTotal = Number(order.grandTotal || order.totalPrice || order.totalAmount || 0);
  const refundAmt = Number(order.refundDetails?.amount || 0);
  if (refundAmt > 0 && grandTotal > 0 && refundAmt < grandTotal - 0.01) {
    return true;
  }

  return false;
};

/**
 * Check if an order is fully refunded (100% of order total refunded, net balance is zero)
 */
export const isOrderFullyRefunded = (order?: OrderLike | null): boolean => {
  if (!order) return false;
  if (isOrderPartiallyRefunded(order)) return false;
  const payStatus = (order.adminPaymentStatus || "").toLowerCase();
  const orderStatus = (order.status || "").toLowerCase();
  if (payStatus === "refunded" || orderStatus === "refunded") return true;

  const grandTotal = Number(order.grandTotal || order.totalPrice || order.totalAmount || 0);
  const refundAmt = Number(order.refundDetails?.amount || 0);
  if (grandTotal > 0 && refundAmt >= grandTotal - 0.01) {
    return true;
  }

  const items = order.items || [];
  if (items.length > 0 && items.every((it) => it.isRefunded)) {
    return true;
  }

  return false;
};

/**
 * Computes exact gross, refund, and net final amount for any order.
 * - For fully refunded orders: Net Final Amount is 0.00
 * - For partially refunded orders: Net Final Amount is max(0, grossTotal - refundAmount)
 * - For normal orders: Net Final Amount is grossTotal
 */
export const getOrderFinancialSummary = (order?: OrderLike | null): OrderFinancialSummary => {
  if (!order) {
    return {
      grossTotal: 0,
      refundAmount: 0,
      netFinalAmount: 0,
      isFullyRefunded: false,
      isPartiallyRefunded: false,
      hasRefund: false,
    };
  }

  const grossTotal = Number(order.grandTotal ?? order.totalPrice ?? order.totalAmount ?? 0);
  const isFull = isOrderFullyRefunded(order);
  const isPartial = isOrderPartiallyRefunded(order);

  // Compute recorded refund amount
  let refundAmount = 0;
  if (typeof order.refundDetails?.amount === "number" && order.refundDetails.amount > 0) {
    refundAmount = Number(order.refundDetails.amount);
  } else if (Array.isArray(order.items)) {
    const itemRefunds = order.items
      .filter((it) => it.isRefunded)
      .reduce((sum: number, it) => {
        const itemFin =
          it.refundAmount ||
          Number(it.price || 0) * Number(it.quantity || 1) + Number(it.taxAmount || 0);
        return sum + Number(itemFin || 0);
      }, 0);
    if (itemRefunds > 0) {
      refundAmount = itemRefunds;
    }
  }

  // If order is partially refunded and refundDetails.items is provided, ensure we account for Price + GST
  if (isPartial && Array.isArray(order.refundDetails?.items) && order.refundDetails.items.length > 0) {
    const itemsTaxSum = order.refundDetails.items.reduce((sum, it) => {
      const itAmt = Number(it.refundAmount || it.totalWithTax || 0);
      return sum + itAmt;
    }, 0);
    if (itemsTaxSum > refundAmount) {
      refundAmount = itemsTaxSum;
    }
  }

  if (isFull) {
    const effectiveRefund = Math.max(refundAmount, grossTotal);
    return {
      grossTotal,
      refundAmount: effectiveRefund,
      netFinalAmount: 0,
      isFullyRefunded: true,
      isPartiallyRefunded: false,
      hasRefund: true,
    };
  }

  if (isPartial || refundAmount > 0) {
    if (grossTotal > 0 && refundAmount >= grossTotal - 0.01) {
      return {
        grossTotal,
        refundAmount: grossTotal,
        netFinalAmount: 0,
        isFullyRefunded: true,
        isPartiallyRefunded: false,
        hasRefund: true,
      };
    }

    const netFinalAmount = Math.max(0, grossTotal - refundAmount);
    return {
      grossTotal,
      refundAmount,
      netFinalAmount,
      isFullyRefunded: false,
      isPartiallyRefunded: true,
      hasRefund: refundAmount > 0,
    };
  }

  return {
    grossTotal,
    refundAmount: 0,
    netFinalAmount: grossTotal,
    isFullyRefunded: false,
    isPartiallyRefunded: false,
    hasRefund: false,
  };
};
