'use client';

import { useState, useEffect } from 'react';
import Axios from 'axios';

interface ReturnRefundFormProps {
  orderId: string;
  onSubmit: (data: any) => void;
}

interface OrderItemOption {
  productId: string;
  name?: string;
  quantity: number;
  price: number;
  sellerEmail?: string;
}

interface SelectedItem {
  productId: string;
  quantity: number;
}

export default function ReturnRefundForm({ orderId, onSubmit }: ReturnRefundFormProps) {
  const [formData, setFormData] = useState({
    orderId: orderId || '',
    reason: '',
    description: '',
  });
  const [requestType, setRequestType] = useState<'RETURN' | 'EXCHANGE'>('RETURN');
  const [exchangeDetails, setExchangeDetails] = useState({
    requestedColor: '',
    requestedSize: '',
    note: '',
  });

  const [orderItems, setOrderItems] = useState<OrderItemOption[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [selectedItems, setSelectedItems] = useState<Record<string, SelectedItem>>({});
  const [itemsError, setItemsError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadOrderItems = async () => {
    if (!orderId) return;
    setLoadingItems(true);
    setItemsError(null);
    try {
      const res = await Axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout/${orderId}`,
        { withCredentials: true }
      );
      const items: OrderItemOption[] = (res.data?.data?.items || []).map((item: any) => ({
        productId: item.productId,
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        sellerEmail: item.sellerEmail,
      }));
      setOrderItems(items);
    } catch (err) {
      setItemsError('Could not load this order\'s items - select at least one item to continue, so please retry.');
    } finally {
      setLoadingItems(false);
    }
  };

  useEffect(() => {
    loadOrderItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  const distinctSellerEmails = new Set(
    Object.keys(selectedItems)
      .map((productId) => orderItems.find((i) => i.productId === productId)?.sellerEmail)
      .filter(Boolean)
  );
  const hasMixedSellers = distinctSellerEmails.size > 1;

  const toggleItem = (item: OrderItemOption, checked: boolean) => {
    setSelectedItems((prev) => {
      const next = { ...prev };
      if (checked) {
        next[item.productId] = { productId: item.productId, quantity: 1 };
      } else {
        delete next[item.productId];
      }
      return next;
    });
  };

  const updateItemQuantity = (item: OrderItemOption, quantity: number) => {
    const clamped = Math.max(1, Math.min(quantity || 1, item.quantity));
    setSelectedItems((prev) => ({
      ...prev,
      [item.productId]: { productId: item.productId, quantity: clamped },
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const items = Object.values(selectedItems);
    if (items.length === 0) {
      setItemsError('Select at least one item to return or exchange.');
      return;
    }
    if (hasMixedSellers) {
      setItemsError('Selected items belong to different sellers - submit a separate request per seller.');
      return;
    }
    setItemsError(null);

    setIsSubmitting(true);
    try {
      await onSubmit({
        ...formData,
        requestType,
        items,
        exchangeDetails: requestType === 'EXCHANGE' ? exchangeDetails : undefined,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const reasons = [
    { key: 'defective', label: 'Defective product' },
    { key: 'wrong_item', label: 'Wrong item received' },
    { key: 'not_as_described', label: 'Not as described' },
    { key: 'damaged', label: 'Damaged during shipping' },
    { key: 'size_issue', label: 'Size/fit issue' },
    { key: 'quality_issue', label: 'Quality issue' },
    { key: 'other', label: 'Other' }
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">Order ID *</label>
        <input
          type="text"
          value={formData.orderId}
          onChange={(e) => setFormData({...formData, orderId: e.target.value})}
          placeholder="Enter order ID"
          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          required
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">What would you like? *</label>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setRequestType('RETURN')}
            className={`flex-1 py-3 rounded-lg border-2 text-sm font-medium transition ${
              requestType === 'RETURN'
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-gray-300 text-gray-600 hover:border-gray-400'
            }`}
          >
            Return for Refund
          </button>
          <button
            type="button"
            onClick={() => setRequestType('EXCHANGE')}
            className={`flex-1 py-3 rounded-lg border-2 text-sm font-medium transition ${
              requestType === 'EXCHANGE'
                ? 'border-purple-600 bg-purple-50 text-purple-700'
                : 'border-gray-300 text-gray-600 hover:border-gray-400'
            }`}
          >
            Exchange for Replacement
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">
          Which item(s)? *
        </label>
        {loadingItems ? (
          <p className="text-sm text-gray-500">Loading order items…</p>
        ) : orderItems.length === 0 ? (
          <div className="text-sm text-gray-500">
            <p>{itemsError || 'No items found for this order yet - enter the Order ID above to load them.'}</p>
            {itemsError && (
              <button
                type="button"
                onClick={loadOrderItems}
                className="mt-2 text-blue-600 hover:text-blue-700 underline text-sm"
              >
                Retry loading items
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2 border border-gray-200 rounded-lg p-3">
            {orderItems.map((item) => {
              const selected = selectedItems[item.productId];
              const isMismatchedSeller = !!selected && hasMixedSellers;
              return (
                <div
                  key={item.productId}
                  className={`flex items-center justify-between gap-3 p-2 rounded ${
                    isMismatchedSeller ? 'bg-red-50' : ''
                  }`}
                >
                  <label className="flex items-center gap-2 flex-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!selected}
                      onChange={(e) => toggleItem(item, e.target.checked)}
                      className="h-4 w-4"
                    />
                    <span className="text-sm text-gray-800">
                      {item.name || 'Product'}
                      <span className="text-gray-500"> · ₹{item.price} · Ordered qty {item.quantity}</span>
                      {item.sellerEmail && (
                        <span className="block text-xs text-gray-400">Sold by {item.sellerEmail}</span>
                      )}
                    </span>
                  </label>
                  {selected && (
                    <input
                      type="number"
                      min={1}
                      max={item.quantity}
                      value={selected.quantity}
                      onChange={(e) => updateItemQuantity(item, Number(e.target.value))}
                      className="w-16 p-1 border border-gray-300 rounded text-sm text-center"
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}
        {hasMixedSellers && (
          <p className="text-xs text-red-600">
            Selected items belong to different sellers - submit a separate request per seller.
          </p>
        )}
        {itemsError && !hasMixedSellers && orderItems.length > 0 && (
          <p className="text-xs text-red-600">{itemsError}</p>
        )}
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">Reason for {requestType === 'EXCHANGE' ? 'Exchange' : 'Return'} *</label>
        <select
          value={formData.reason}
          onChange={(e) => setFormData({...formData, reason: e.target.value})}
          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          required
        >
          <option value="">Select a reason</option>
          {reasons.map((reason) => (
            <option key={reason.key} value={reason.key}>
              {reason.label}
            </option>
          ))}
        </select>
      </div>

      {requestType === 'EXCHANGE' && (
        <div className="space-y-3 border border-purple-200 bg-purple-50 rounded-lg p-4">
          <p className="text-sm font-medium text-purple-800">What would you like instead?</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-700">Requested Color</label>
              <input
                type="text"
                value={exchangeDetails.requestedColor}
                onChange={(e) => setExchangeDetails({ ...exchangeDetails, requestedColor: e.target.value })}
                placeholder="e.g. Blue"
                className="w-full p-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-700">Requested Size</label>
              <input
                type="text"
                value={exchangeDetails.requestedSize}
                onChange={(e) => setExchangeDetails({ ...exchangeDetails, requestedSize: e.target.value })}
                placeholder="e.g. L"
                className="w-full p-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-gray-700">Additional note</label>
            <textarea
              value={exchangeDetails.note}
              onChange={(e) => setExchangeDetails({ ...exchangeDetails, note: e.target.value })}
              placeholder="Anything else we should know about the replacement"
              rows={2}
              className="w-full p-2 border border-gray-300 rounded-lg text-sm resize-none"
            />
          </div>
        </div>
      )}

      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">Description *</label>
        <textarea
          value={formData.description}
          onChange={(e) => setFormData({...formData, description: e.target.value})}
          placeholder="Please provide details about the issue..."
          rows={4}
          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
          required
        />
      </div>

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={isSubmitting}
          className="min-h-11 flex-1 rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          {isSubmitting ? 'Submitting...' : `Submit ${requestType === 'EXCHANGE' ? 'Exchange' : 'Return'} Request`}
        </button>
      </div>
    </form>
  );
}
