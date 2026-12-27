"use client";

import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import axios from "axios";
import { CheckCircle, XCircle } from "lucide-react";
import { toast } from "react-hot-toast";
import WithAuth from "@/lib/utils/withAuth";
import Loading from "@/app/components/ui/Loading";
import SubscriptionRequestsSkeleton from "../components/skeleton/SubscriptionRequestsSkeleton";
import { formatDateTime } from "@/lib/utils/date";

interface SubscriptionRequest {
  _id: string;
  sellerEmail: string;
  sellerName: string;
  planTitle: string;
  price: number;
  paymentMethod: string;
  transactionId: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  updatedAt: string;
  requestType?: string;
  currentModel?: string;
  reason?: string;
}

function SubscriptionRequestsPage() {
  const [requests, setRequests] = useState<SubscriptionRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [showCommissionModal, setShowCommissionModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<SubscriptionRequest | null>(null);
  const [commissionPercentage, setCommissionPercentage] = useState('');
  const [settings, setSettings] = useState({ subscriptionEnabled: true, commissionEnabled: true });
  const [settingsLoading, setSettingsLoading] = useState(false);

  const user = useSelector((state: any) => state.auth.user);
  const isInitialized = useSelector((state: any) => state.auth.isInitialized);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const res = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/subscription/pending`,
        {
          withCredentials: true,
        }
      );
      setRequests(res.data.data);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to load requests");
    } finally {
      setLoading(false);
    }
  };

  const fetchSettings = async () => {
    try {
      const res = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/seller-settings`,
        {
          withCredentials: true,
        }
      );
      setSettings(res.data.data);
    } catch (error: any) {
      console.error('Failed to load settings:', error);
    }
  };

  const updateSettings = async (field: 'subscriptionEnabled' | 'commissionEnabled', value: boolean) => {
    setSettingsLoading(true);
    try {
      const newSettings = { ...settings, [field]: value };
      await axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/seller-settings`,
        newSettings,
        {
          withCredentials: true,
        }
      );
      setSettings(newSettings);
      toast.success(`${field === 'subscriptionEnabled' ? 'Subscription' : 'Commission'} model ${value ? 'enabled' : 'disabled'}`);
    } catch (error: any) {
      toast.error('Failed to update settings');
    } finally {
      setSettingsLoading(false);
    }
  };

  const handleAction = async (id: string, action: "approve" | "reject") => {
    const request = requests.find(req => req._id === id);
    
    if (action === 'approve' && request?.requestType === 'switch-to-commission') {
      setSelectedRequest(request);
      setShowCommissionModal(true);
      return;
    }

    setActionLoading(id);
    try {
      await axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/subscription/${action}/${id}`,
        {},
        {
          withCredentials: true,
        }
      );
      toast.success(`Request ${action}d successfully`);

      setRequests((prev) => prev.filter((req) => req._id !== id));
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || `Failed to ${action} request`
      );
    } finally {
      setActionLoading(null);
    }
  };

  const handleCommissionApproval = async () => {
    if (!selectedRequest || !commissionPercentage) {
      toast.error('Please enter commission percentage');
      return;
    }

    setActionLoading(selectedRequest._id);
    try {
      await axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/subscription/approve/${selectedRequest._id}`,
        { commissionPercentage: parseFloat(commissionPercentage) },
        {
          withCredentials: true,
        }
      );
      toast.success('Commission request approved successfully');
      
      setRequests((prev) => prev.filter((req) => req._id !== selectedRequest._id));
      setShowCommissionModal(false);
      setSelectedRequest(null);
      setCommissionPercentage('');
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || 'Failed to approve commission request'
      );
    } finally {
      setActionLoading(null);
    }
  };

  const formatDate = (dateStr: string) => formatDateTime(dateStr);

  useEffect(() => {
    if (!isInitialized || user?.role !== "admin") return;
    fetchRequests();
    fetchSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInitialized, user]);

  return (
    <div className="w-full p-4 sm:p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">
          Manage Subscription Requests
        </h1>
      </div>
      
      <div className="mb-6 bg-white border rounded-lg p-4">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Seller Model Controls</h2>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div>
              <h3 className="font-medium text-gray-800">Subscription Model</h3>
              <p className="text-sm text-gray-600">Allow new sellers to choose subscription plans</p>
            </div>
            <button
              onClick={() => updateSettings('subscriptionEnabled', !settings.subscriptionEnabled)}
              disabled={settingsLoading}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                settings.subscriptionEnabled
                  ? 'bg-green-500 text-white hover:bg-green-600'
                  : 'bg-gray-300 text-gray-700 hover:bg-gray-400'
              }`}
            >
              {settings.subscriptionEnabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>
          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div>
              <h3 className="font-medium text-gray-800">Commission Model</h3>
              <p className="text-sm text-gray-600">Allow new sellers to choose commission-based selling</p>
            </div>
            <button
              onClick={() => updateSettings('commissionEnabled', !settings.commissionEnabled)}
              disabled={settingsLoading}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                settings.commissionEnabled
                  ? 'bg-green-500 text-white hover:bg-green-600'
                  : 'bg-gray-300 text-gray-700 hover:bg-gray-400'
              }`}
            >
              {settings.commissionEnabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>
        </div>
      </div>

      <button
        onClick={fetchRequests}
        disabled={loading}
        className="mb-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
      >
        Refresh
      </button>

      {loading ? (
        <SubscriptionRequestsSkeleton></SubscriptionRequestsSkeleton>
      ) : requests.length === 0 ? (
        <div className="text-center text-gray-500">
          No pending subscription requests.
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const isCommissionRequest = req.requestType === 'switch-to-commission';
            return (
            <div
              key={req._id}
              className={`border rounded-xl p-5 shadow-sm hover:shadow-md transition ${
                isCommissionRequest 
                  ? 'bg-green-50 border-green-200' 
                  : 'bg-white border-gray-200'
              }`}
            >
              <div className="flex justify-between items-start flex-col sm:flex-row gap-4">
                <div>
                  {isCommissionRequest && (
                    <span className="inline-block bg-green-500 text-white px-2 py-1 rounded text-xs font-medium mb-2">
                      🔄 Model Switch Request
                    </span>
                  )}
                  <h3 className="text-lg font-semibold text-gray-800">
                    {req.planTitle} {!isCommissionRequest && (
                      <>—{" "}
                      <span className="text-accent-orange-dark font-bold">
                        ₹{req.price}
                      </span></>
                    )}
                  </h3>
                  <p className="text-sm text-gray-700">
                    <span className="font-medium">Seller:</span>{" "}
                    {req.sellerName} ({req.sellerEmail})
                  </p>
                  {isCommissionRequest ? (
                    <>
                      <p className="text-sm text-gray-700">
                        <span className="font-medium">Current Model:</span> {req.currentModel}
                      </p>
                      <p className="text-sm text-gray-700">
                        <span className="font-medium">Reason:</span> {req.reason}
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-gray-700">
                      <span className="font-medium">Payment:</span>{" "}
                      {req.paymentMethod.toUpperCase()} — TXN:{" "}
                      <span className="font-mono">{req.transactionId}</span>
                    </p>
                  )}
                  <p className="text-xs text-gray-500 mt-1">
                    Requested on: {formatDate(req.createdAt)}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => handleAction(req._id, "approve")}
                    disabled={!!actionLoading}
                    className={`flex items-center border border-green-500 text-green-600 hover:bg-green-50 px-3 py-1.5 rounded-md text-sm ${
                      actionLoading === req._id
                        ? "opacity-50 cursor-not-allowed"
                        : ""
                    }`}
                  >
                    <CheckCircle className="w-4 h-4 mr-1" /> Approve
                  </button>
                  <button
                    onClick={() => handleAction(req._id, "reject")}
                    disabled={!!actionLoading}
                    className={`flex items-center border border-red-500 text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-md text-sm ${
                      actionLoading === req._id
                        ? "opacity-50 cursor-not-allowed"
                        : ""
                    }`}
                  >
                    <XCircle className="w-4 h-4 mr-1" /> Reject
                  </button>
                </div>
              </div>
            </div>
          )})}
        </div>
      )}
      
      {showCommissionModal && selectedRequest && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96 max-w-90vw">
            <h3 className="text-lg font-semibold mb-4">Set Commission Percentage</h3>
            <p className="text-sm text-gray-600 mb-4">
              Seller: <strong>{selectedRequest.sellerName}</strong>
            </p>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Commission Percentage (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={commissionPercentage}
                onChange={(e) => setCommissionPercentage(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., 5.5"
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleCommissionApproval}
                disabled={!!actionLoading || !commissionPercentage}
                className="flex-1 bg-green-500 text-white px-4 py-2 rounded-md hover:bg-green-600 disabled:opacity-50"
              >
                {actionLoading ? 'Approving...' : 'Approve'}
              </button>
              <button
                onClick={() => {
                  setShowCommissionModal(false);
                  setSelectedRequest(null);
                  setCommissionPercentage('');
                }}
                className="flex-1 bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <SubscriptionRequestsPage />
    </WithAuth>
  );
}
