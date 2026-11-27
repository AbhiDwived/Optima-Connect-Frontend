/**
 * Single source of truth for the storefront shipping/return rules that are shown to buyers and
 * sent to Google (Product schema `shippingDetails` / `hasMerchantReturnPolicy`, Merchant feed).
 *
 * The values mirror what checkout really charges (optima-connect-backend
 * `modules/checkout/shipping.constants.ts`): orders below ₹2000 (product total, before GST) pay ₹120,
 * everything else ships free. Google compares structured data with checkout, so change them together.
 */
export const FREE_SHIPPING_THRESHOLD = 2000;
export const FLAT_SHIPPING_FEE = 120;

/** Business days, from the published Shipping Policy ("shipped within 2-3 business days", "5-7 business days"). */
export const HANDLING_DAYS = { min: 2, max: 3 } as const;
export const TRANSIT_DAYS = { min: 5, max: 7 } as const;

/** Published Return Policy: 7 calendar days, the customer pays return shipping. */
export const RETURN_WINDOW_DAYS = 7;

/** Shipping a buyer pays for an order whose product total (before GST) is `orderTotalExclGst`. */
export const shippingFeeForOrder = (orderTotalExclGst: number): number =>
  orderTotalExclGst > 0 && orderTotalExclGst < FREE_SHIPPING_THRESHOLD ? FLAT_SHIPPING_FEE : 0;
