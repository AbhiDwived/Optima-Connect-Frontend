'use client';

import { useState, useEffect, useCallback } from 'react';
import Axios from 'axios';
import toast from '@/app/lib/toast';
import WithAuth from '@/lib/utils/withAuth';
import { formatDateTime } from '@/lib/utils/date';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const authHeaders = () => ({
  withCredentials: true,
});

const pickArray = (payload: any): any[] => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  if (Array.isArray(payload?.shipments)) return payload.shipments;
  if (Array.isArray(payload?.courier_data)) return payload.courier_data;
  return [];
};

const pickWalletBalance = (payload: any): number | null => {
  const value =
    payload?.data?.balance_amount ??
    payload?.balance_amount ??
    payload?.data?.available_balance ??
    payload?.available_balance;
  return typeof value === 'number' ? value : value ? Number(value) : null;
};

function AdminShiprocketPage() {
  const [loading, setLoading] = useState(true);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [couriers, setCouriers] = useState<any[]>([]);
  const [shipments, setShipments] = useState<any[]>([]);
  const [ndrList, setNdrList] = useState<any[]>([]);
  const [ndrActionLoading, setNdrActionLoading] = useState<string | null>(null);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [alertActionLoading, setAlertActionLoading] = useState<string | null>(null);
  const [alertFilter, setAlertFilter] = useState<'all' | 'unresolved' | 'resolved'>('unresolved');
  const [failedFulfillments, setFailedFulfillments] = useState<any[]>([]);
  const [retryActionLoading, setRetryActionLoading] = useState<string | null>(null);
  const [rtoShipments, setRtoShipments] = useState<any[]>([]);
  const [courierPerformance, setCourierPerformance] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<
    'shipments' | 'ndr' | 'couriers' | 'alerts' | 'failed' | 'rto'
  >('shipments');

  const fetchAll = useCallback(async () => {
    setLoading(true);

    const results = await Promise.allSettled([
      Axios.get(`${API_URL}/shiprocket/account/wallet-balance`, authHeaders()),
      Axios.get(`${API_URL}/shiprocket/courier/list`, authHeaders()),
      Axios.get(`${API_URL}/shiprocket/shipments`, authHeaders()),
      Axios.get(`${API_URL}/shiprocket/ndr/all`, authHeaders()),
      Axios.get(`${API_URL}/shiprocket/admin/alerts`, authHeaders()),
      Axios.get(`${API_URL}/shiprocket/admin/failed-fulfillments`, authHeaders()),
      Axios.get(`${API_URL}/shiprocket/admin/rto`, authHeaders()),
      Axios.get(`${API_URL}/shiprocket/admin/courier-performance`, authHeaders()),
    ]);

    const [walletRes, courierRes, shipmentsRes, ndrRes, alertsRes, failedRes, rtoRes, performanceRes] = results;

    if (walletRes.status === 'fulfilled') {
      setWalletBalance(pickWalletBalance(walletRes.value.data?.data ?? walletRes.value.data));
    }
    if (courierRes.status === 'fulfilled') {
      setCouriers(pickArray(courierRes.value.data?.data ?? courierRes.value.data));
    }
    if (shipmentsRes.status === 'fulfilled') {
      setShipments(pickArray(shipmentsRes.value.data?.data ?? shipmentsRes.value.data));
    }
    if (ndrRes.status === 'fulfilled') {
      setNdrList(pickArray(ndrRes.value.data?.data ?? ndrRes.value.data));
    }
    if (alertsRes.status === 'fulfilled') {
      setAlerts(pickArray(alertsRes.value.data?.data ?? alertsRes.value.data));
    }
    if (failedRes.status === 'fulfilled') {
      setFailedFulfillments(pickArray(failedRes.value.data?.data ?? failedRes.value.data));
    }
    if (rtoRes.status === 'fulfilled') {
      setRtoShipments(pickArray(rtoRes.value.data?.data ?? rtoRes.value.data));
    }
    if (performanceRes.status === 'fulfilled') {
      setCourierPerformance(pickArray(performanceRes.value.data?.data ?? performanceRes.value.data));
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const filteredAlerts =
    alertFilter === 'all' ? alerts : alerts.filter((a) => (alertFilter === 'resolved' ? a.resolved : !a.resolved));

  const handleNdrAction = async (awb: string, action: 're-attempt' | 'return') => {
    setNdrActionLoading(awb);
    try {
      await Axios.post(
        `${API_URL}/shiprocket/ndr/${awb}/action`,
        { action },
        authHeaders()
      );
      toast.success(`NDR action "${action}" submitted for AWB ${awb}`);
      fetchAll();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to submit NDR action');
    } finally {
      setNdrActionLoading(null);
    }
  };

  const handleResolveAlert = async (alertId: string) => {
    const note = window.prompt('Optional note for resolving this alert (leave blank if none):');
    if (note === null) return; 
    setAlertActionLoading(alertId);
    try {
      await Axios.patch(
        `${API_URL}/shiprocket/admin/alerts/${alertId}/resolve`,
        note.trim() ? { note: note.trim() } : {},
        authHeaders()
      );
      toast.success('Alert marked resolved');
      fetchAll();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to resolve alert');
    } finally {
      setAlertActionLoading(null);
    }
  };

  const handleAllowRetry = async (fulfillmentId: string) => {
    const confirmed = window.confirm(
      'Have you verified with Shiprocket that no duplicate order exists for this fulfillment? This cannot be undone.'
    );
    if (!confirmed) return;
    setRetryActionLoading(fulfillmentId);
    try {
      await Axios.post(
        `${API_URL}/shiprocket/admin/fulfillments/${fulfillmentId}/allow-retry`,
        {},
        authHeaders()
      );
      toast.success('Fulfillment reset - seller can retry shipping it');
      fetchAll();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to allow retry');
    } finally {
      setRetryActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="w-full p-4 sm:p-6">
        <h1 className="text-2xl sm:text-3xl font-bold mb-6">Shiprocket Management</h1>
        <div className="text-center py-12 text-gray-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="w-full p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Shiprocket Management</h1>
        <button
          onClick={fetchAll}
          className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-md text-sm font-medium"
        >
          Refresh
        </button>
      </div>

      <div className="bg-white shadow-md rounded-lg p-6 mb-6 flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">Shiprocket Wallet Balance</p>
          <p className="text-3xl font-bold text-gray-900">
            {walletBalance !== null ? `₹${walletBalance.toFixed(2)}` : 'Unavailable'}
          </p>
        </div>
        {walletBalance !== null && walletBalance < 500 && (
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">
            Low balance - recharge to avoid failed order creation
          </span>
        )}
      </div>

      <div className="flex gap-2 mb-4 border-b">
        {(['shipments', 'ndr', 'couriers', 'alerts', 'failed', 'rto'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition ${
              activeTab === tab
                ? 'border-[#F6550C] text-[#F6550C]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab === 'shipments' && `Shipments (${shipments.length})`}
            {tab === 'ndr' && `NDR Queue (${ndrList.length})`}
            {tab === 'couriers' && `Couriers (${couriers.length})`}
            {tab === 'alerts' && `Alerts (${alerts.filter((a) => !a.resolved).length})`}
            {tab === 'failed' && `Failed Fulfillments (${failedFulfillments.length})`}
            {tab === 'rto' && `RTO (${rtoShipments.length})`}
          </button>
        ))}
      </div>

      {activeTab === 'shipments' && (
        <div className="bg-white shadow-md rounded-lg overflow-x-auto">
          {shipments.length === 0 ? (
            <div className="p-8 text-center text-gray-500">No shipments found.</div>
          ) : (
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-gray-600">
                <tr>
                  <th className="p-3">Order ID</th>
                  <th className="p-3">AWB</th>
                  <th className="p-3">Courier</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {shipments.map((s: any, idx: number) => (
                  <tr key={s.id || s.awb || idx}>
                    <td className="p-3">{s.order_id ?? s.channel_order_id ?? '-'}</td>
                    <td className="p-3">{s.awb ?? '-'}</td>
                    <td className="p-3">{s.courier ?? s.courier_name ?? '-'}</td>
                    <td className="p-3">{s.status ?? s.current_status ?? '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {activeTab === 'ndr' && (
        <div className="bg-white shadow-md rounded-lg overflow-x-auto">
          {ndrList.length === 0 ? (
            <div className="p-8 text-center text-gray-500">No NDR shipments - all deliveries are on track.</div>
          ) : (
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-gray-600">
                <tr>
                  <th className="p-3">AWB</th>
                  <th className="p-3">Order ID</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">NDR Reason</th>
                  <th className="p-3">Attempts</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {ndrList.map((n: any, idx: number) => {
                  const awb = n.awb ?? n.awb_code;
                  return (
                    <tr key={awb || idx}>
                      <td className="p-3">{awb ?? '-'}</td>
                      <td className="p-3">{n.order_id ?? '-'}</td>
                      <td className="p-3">{n.customer_name ?? '-'}</td>
                      <td className="p-3">{n.ndr_reason ?? n.reason ?? '-'}</td>
                      <td className="p-3">{n.attempts ?? n.ndr_count ?? '-'}</td>
                      <td className="p-3 space-x-2">
                        <button
                          disabled={!awb || ndrActionLoading === awb}
                          onClick={() => handleNdrAction(awb, 're-attempt')}
                          className="px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs font-medium hover:bg-blue-100 disabled:opacity-50"
                        >
                          Re-attempt
                        </button>
                        <button
                          disabled={!awb || ndrActionLoading === awb}
                          onClick={() => handleNdrAction(awb, 'return')}
                          className="px-2 py-1 bg-red-50 text-red-700 rounded text-xs font-medium hover:bg-red-100 disabled:opacity-50"
                        >
                          Return to Origin
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {activeTab === 'couriers' && (
        <div className="space-y-6">
          <div className="bg-white shadow-md rounded-lg overflow-x-auto">
            {couriers.length === 0 ? (
              <div className="p-8 text-center text-gray-500">No courier data available.</div>
            ) : (
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50 text-left text-gray-600">
                  <tr>
                    <th className="p-3">Courier Name</th>
                    <th className="p-3">Courier ID</th>
                    <th className="p-3">Serviceable Shipments</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {couriers.map((c: any, idx: number) => (
                    <tr key={c.courier_company_id ?? c.id ?? idx}>
                      <td className="p-3">{c.courier_name ?? c.name ?? '-'}</td>
                      <td className="p-3">{c.courier_company_id ?? c.id ?? '-'}</td>
                      <td className="p-3">{c.count ?? c.shipment_count ?? '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div>
            <h2 className="text-lg font-semibold mb-2 text-gray-800">Courier Performance (from our shipment history)</h2>
            <div className="bg-white shadow-md rounded-lg overflow-x-auto">
              {courierPerformance.length === 0 ? (
                <div className="p-8 text-center text-gray-500">No delivered/completed shipments yet to compute performance from.</div>
              ) : (
                <table className="min-w-full text-sm">
                  <thead className="bg-gray-50 text-left text-gray-600">
                    <tr>
                      <th className="p-3">Courier</th>
                      <th className="p-3">Total Shipments</th>
                      <th className="p-3">Delivered</th>
                      <th className="p-3">Delivery Rate</th>
                      <th className="p-3">RTO Rate</th>
                      <th className="p-3">Avg. Delivery Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {courierPerformance.map((p: any, idx: number) => (
                      <tr key={p.courierName ?? idx}>
                        <td className="p-3">{p.courierName ?? '-'}</td>
                        <td className="p-3">{p.totalShipments ?? '-'}</td>
                        <td className="p-3">{p.delivered ?? '-'}</td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-semibold ${
                              p.deliveryRate >= 0.9
                                ? 'bg-green-100 text-green-800'
                                : p.deliveryRate >= 0.7
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {(p.deliveryRate * 100).toFixed(1)}%
                          </span>
                        </td>
                        <td className="p-3">{(p.rtoRate * 100).toFixed(1)}%</td>
                        <td className="p-3">
                          {p.avgDeliveryDays !== null && p.avgDeliveryDays !== undefined
                            ? `${p.avgDeliveryDays.toFixed(1)} days`
                            : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'alerts' && (
        <div>
          <div className="flex gap-2 mb-3">
            {(['all', 'unresolved', 'resolved'] as const).map((filter) => (
              <button
                key={filter}
                onClick={() => setAlertFilter(filter)}
                className={`px-3 py-1 rounded-full text-xs font-medium capitalize transition ${
                  alertFilter === filter
                    ? 'bg-[#F6550C] text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
          <div className="bg-white shadow-md rounded-lg overflow-x-auto">
            {filteredAlerts.length === 0 ? (
              <div className="p-8 text-center text-gray-500">No alerts found.</div>
            ) : (
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50 text-left text-gray-600">
                  <tr>
                    <th className="p-3">Type</th>
                    <th className="p-3">Message</th>
                    <th className="p-3">Seller</th>
                    <th className="p-3">Order / Fulfillment</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Created</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredAlerts.map((a: any, idx: number) => (
                    <tr key={a.id ?? idx}>
                      <td className="p-3">
                        <span className="px-2 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800">
                          {a.type ?? '-'}
                        </span>
                      </td>
                      <td className="p-3 max-w-xs">{a.message ?? '-'}</td>
                      <td className="p-3">{a.sellerEmail ?? '-'}</td>
                      <td className="p-3">{a.orderId ?? a.fulfillmentId ?? '-'}</td>
                      <td className="p-3">
                        {a.resolved ? (
                          <span className="px-2 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                            Resolved
                          </span>
                        ) : (
                          <span className="px-2 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">
                            Unresolved
                          </span>
                        )}
                      </td>
                      <td className="p-3">
                        {a.createdAt ? formatDateTime(a.createdAt) : '-'}
                      </td>
                      <td className="p-3">
                        {!a.resolved ? (
                          <button
                            disabled={alertActionLoading === a.id}
                            onClick={() => handleResolveAlert(a.id)}
                            className="px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs font-medium hover:bg-blue-100 disabled:opacity-50"
                          >
                            Mark Resolved
                          </button>
                        ) : (
                          <span className="text-xs text-gray-400">
                            {a.resolvedAt
                              ? `Resolved ${formatDateTime(a.resolvedAt)}`
                              : '-'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {activeTab === 'failed' && (
        <div className="bg-white shadow-md rounded-lg overflow-x-auto">
          {failedFulfillments.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              No failed fulfillments awaiting reconciliation.
            </div>
          ) : (
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-gray-600">
                <tr>
                  <th className="p-3">Order ID</th>
                  <th className="p-3">Seller</th>
                  <th className="p-3">Warehouse</th>
                  <th className="p-3">Weight</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Created</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {failedFulfillments.map((f: any, idx: number) => (
                  <tr key={f.id ?? idx}>
                    <td className="p-3">{f.orderId ?? '-'}</td>
                    <td className="p-3">{f.sellerEmail ?? f.sellerId ?? '-'}</td>
                    <td className="p-3">{f.warehouseId ?? '-'}</td>
                    <td className="p-3">{f.weight ?? '-'}</td>
                    <td className="p-3">
                      <span className="px-2 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">
                        {f.status ?? '-'}
                      </span>
                    </td>
                    <td className="p-3">
                      {f.createdAt ? formatDateTime(f.createdAt) : '-'}
                    </td>
                    <td className="p-3">
                      <button
                        disabled={retryActionLoading === f.id}
                        onClick={() => handleAllowRetry(f.id)}
                        className="px-2 py-1 bg-orange-50 text-orange-700 rounded text-xs font-medium hover:bg-orange-100 disabled:opacity-50"
                      >
                        Allow Retry
                      </button>
                      <p className="text-xs text-gray-400 mt-1 max-w-[220px]">
                        Only click after verifying with Shiprocket&apos;s own dashboard that no
                        duplicate order was created.
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {activeTab === 'rto' && (
        <div className="bg-white shadow-md rounded-lg overflow-x-auto">
          {rtoShipments.length === 0 ? (
            <div className="p-8 text-center text-gray-500">No RTO shipments.</div>
          ) : (
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-gray-600">
                <tr>
                  <th className="p-3">Order ID</th>
                  <th className="p-3">Seller</th>
                  <th className="p-3">AWB</th>
                  <th className="p-3">Courier</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rtoShipments.map((r: any, idx: number) => {
                  const fulfillment =
                    r.fulfillmentId && typeof r.fulfillmentId === 'object'
                      ? r.fulfillmentId
                      : null;
                  const fallbackId =
                    typeof r.fulfillmentId === 'string' ? r.fulfillmentId : undefined;
                  return (
                    <tr key={r.id ?? idx}>
                      <td className="p-3">{fulfillment?.orderId ?? fallbackId ?? '-'}</td>
                      <td className="p-3">{fulfillment?.sellerEmail ?? '-'}</td>
                      <td className="p-3">{r.awb ?? '-'}</td>
                      <td className="p-3">{r.courierName ?? '-'}</td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-semibold ${
                            r.status === 'RTO_DELIVERED'
                              ? 'bg-gray-200 text-gray-700'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}
                        >
                          {r.status ?? '-'}
                        </span>
                      </td>
                      <td className="p-3">
                        {r.updatedAt ? formatDateTime(r.updatedAt) : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}

export default function ProtectedAdminShiprocketPage() {
  return (
    <WithAuth requiredRoles={['admin']}>
      <AdminShiprocketPage />
    </WithAuth>
  );
}
