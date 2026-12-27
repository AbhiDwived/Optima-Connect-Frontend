"use client";

import React, { useEffect, useState } from "react";
import Axios from "axios";
import toast from "@/app/lib/toast";
import WithAuth from "@/lib/utils/withAuth";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import { Wallet, CheckCircle, XCircle, Clock, Search, Filter } from "lucide-react";
import AdminOrderSkeleton from "../components/skeleton/AdminOrdersSkeleton";
import { formatDate, formatDateTime } from "@/lib/utils/date";

interface WithdrawalRequest {
  _id: string;
  sellerEmail: string;
  amount: number;
  status: "pending" | "approved" | "rejected";
  paymentMethod: "bank" | "upi" | "paytm" | "other";
  accountDetails: string;
  createdAt: string;
  updatedAt?: string;
}

const AdminWithdrawals: React.FC = () => {
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const user = useSelector((state: RootState) => state.auth.user);
  const isInitialized = useSelector((state: RootState) => state.auth.isInitialized);

  useEffect(() => {
    if (!isInitialized) return;
    if (user?.role !== "admin") {
      setError("Access denied. Admins only.");
      setLoading(false);
      return;
    }

    fetchWithdrawals();
  }, [isInitialized, user]);

  const fetchWithdrawals = async () => {
    try {
      const response = await Axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/seller/withdrawals/all`,
        {
          withCredentials: true,
        }
      );

      setWithdrawals(response.data.data || []);
      setLoading(false);
    } catch (err) {
      setError("Failed to fetch withdrawals. Please try again.");
      setLoading(false);
    }
  };

  const updateWithdrawalStatus = async (
    withdrawalId: string,
    newStatus: "approved" | "rejected"
  ) => {
    try {
      await Axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/seller/withdrawals/${withdrawalId}/status`,
        { status: newStatus },
        {
          withCredentials: true,
        }
      );

      toast.success(`Withdrawal ${newStatus} successfully!`);
      fetchWithdrawals();
    } catch (err: any) {
      toast.error(
        err.response?.data?.message || `Failed to ${newStatus} withdrawal`
      );
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    toast.success("Copied to clipboard!");
  };

  const parseAccountDetails = (details: string) => {
    try {
      const parsed = JSON.parse(details);
      if (typeof parsed === 'string') {
        return parsed;
      }
      return parsed;
    } catch {
      return details;
    }
  };

  const formatAccountDetails = (details: string) => {
    const parsed = parseAccountDetails(details);
    if (typeof parsed === 'object' && parsed !== null) {
      return Object.entries(parsed).map(([key, value]) => `${key}: ${value}`).join(', ');
    }
    return parsed;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "approved":
        return <CheckCircle className="text-green-500" size={20} />;
      case "rejected":
        return <XCircle className="text-red-500" size={20} />;
      default:
        return <Clock className="text-yellow-500" size={20} />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
        return "bg-green-100 text-green-800 border-green-300";
      case "rejected":
        return "bg-red-100 text-red-800 border-red-300";
      default:
        return "bg-yellow-100 text-yellow-800 border-yellow-300";
    }
  };

  const filteredWithdrawals = withdrawals.filter((withdrawal) => {
    const matchesSearch =
      searchQuery === "" ||
      withdrawal.sellerEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
      withdrawal.amount.toString().includes(searchQuery);
    
    const matchesStatus =
      statusFilter === "" || withdrawal.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const pendingTotal = withdrawals
    .filter((w) => w.status === "pending")
    .reduce((sum, w) => sum + w.amount, 0);
  
  const approvedTotal = withdrawals
    .filter((w) => w.status === "approved")
    .reduce((sum, w) => sum + w.amount, 0);

  const rejectedTotal = withdrawals
    .filter((w) => w.status === "rejected")
    .reduce((sum, w) => sum + w.amount, 0);

  if (loading) {
    return <AdminOrderSkeleton />;
  }

  if (error) {
    return <div className="text-center text-red-500 mt-10">{error}</div>;
  }

  return (
    <div className="w-full p-2 sm:p-4 md:p-6">
      <div className="mb-3 sm:mb-6 md:mb-8">
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 flex items-center gap-2 sm:gap-3">
            <Wallet className="text-[#F6550C]" size={24} />
            <span className="hidden sm:inline">Seller Withdrawals</span>
            <span className="sm:hidden">Withdrawals</span>
          </h1>
          <p className="text-gray-600 mt-1 sm:mt-2 text-xs sm:text-sm md:text-base">Manage seller withdrawal requests</p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-4 md:gap-6 mb-3 sm:mb-6 md:mb-8">
        <div className="bg-white p-2 sm:p-4 md:p-6 rounded-lg sm:rounded-xl shadow-md border border-gray-200">
          <div className="flex items-center justify-between mb-1 sm:mb-2">
            <h3 className="text-[10px] sm:text-xs md:text-sm font-semibold text-gray-600">Pending</h3>
            <Clock className="text-yellow-500" size={16} />
          </div>
          <p className="text-base sm:text-xl md:text-2xl font-bold text-yellow-600">{pendingTotal >= 1000 ? `₹${(pendingTotal / 1000).toFixed(1)}K` : `₹${pendingTotal.toLocaleString()}`}</p>
        </div>

        <div className="bg-white p-2 sm:p-4 md:p-6 rounded-lg sm:rounded-xl shadow-md border border-gray-200">
          <div className="flex items-center justify-between mb-1 sm:mb-2">
            <h3 className="text-[10px] sm:text-xs md:text-sm font-semibold text-gray-600">Approved</h3>
            <CheckCircle className="text-green-500" size={16} />
          </div>
          <p className="text-base sm:text-xl md:text-2xl font-bold text-green-600">{approvedTotal >= 1000 ? `₹${(approvedTotal / 1000).toFixed(1)}K` : `₹${approvedTotal.toLocaleString()}`}</p>
        </div>

        <div className="bg-white p-2 sm:p-4 md:p-6 rounded-lg sm:rounded-xl shadow-md border border-gray-200">
          <div className="flex items-center justify-between mb-1 sm:mb-2">
            <h3 className="text-[10px] sm:text-xs md:text-sm font-semibold text-gray-600">Rejected</h3>
            <XCircle className="text-red-500" size={16} />
          </div>
          <p className="text-base sm:text-xl md:text-2xl font-bold text-red-600">{rejectedTotal >= 1000 ? `₹${(rejectedTotal / 1000).toFixed(1)}K` : `₹${rejectedTotal.toLocaleString()}`}</p>
        </div>

        <div className="bg-white p-2 sm:p-4 md:p-6 rounded-lg sm:rounded-xl shadow-md border border-gray-200">
          <div className="flex items-center justify-between mb-1 sm:mb-2">
            <h3 className="text-[10px] sm:text-xs md:text-sm font-semibold text-gray-600">Total</h3>
            <Wallet className="text-blue-500" size={16} />
          </div>
          <p className="text-base sm:text-xl md:text-2xl font-bold text-blue-600">{withdrawals.length}</p>
        </div>
      </div>

      <div className="bg-white p-2 sm:p-4 md:p-6 rounded-lg sm:rounded-xl shadow-md border border-gray-200 mb-3 sm:mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 sm:gap-4">
          <div className="relative">
            <Search className="absolute left-2 sm:left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-7 sm:pl-9 md:pl-10 pr-2 sm:pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#F6550C]"
            />
          </div>

          <div className="relative">
            <Filter className="absolute left-2 sm:left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full pl-7 sm:pl-9 md:pl-10 pr-2 sm:pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#F6550C]"
            >
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      <div className="hidden md:block bg-white rounded-lg sm:rounded-xl shadow-md border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gradient-to-r from-[#F6550C] to-orange-600 text-white">
              <tr>
                <th className="px-4 md:px-6 py-3 md:py-4 text-left text-xs sm:text-sm font-semibold">Seller Email</th>
                <th className="px-4 md:px-6 py-3 md:py-4 text-left text-xs sm:text-sm font-semibold">Amount</th>
                <th className="px-4 md:px-6 py-3 md:py-4 text-left text-xs sm:text-sm font-semibold">Payment Method</th>
                <th className="px-4 md:px-6 py-3 md:py-4 text-left text-xs sm:text-sm font-semibold">Account Details</th>
                <th className="px-4 md:px-6 py-3 md:py-4 text-left text-xs sm:text-sm font-semibold">Status</th>
                <th className="px-4 md:px-6 py-3 md:py-4 text-left text-xs sm:text-sm font-semibold">Date</th>
                <th className="px-4 md:px-6 py-3 md:py-4 text-center text-xs sm:text-sm font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredWithdrawals.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    No withdrawal requests found
                  </td>
                </tr>
              ) : (
                filteredWithdrawals.map((withdrawal) => (
                  <tr key={withdrawal._id} className="hover:bg-gray-50 transition">
                    <td className="px-4 md:px-6 py-3 md:py-4">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(withdrawal.status)}
                        <span className="font-medium text-sm">{withdrawal.sellerEmail}</span>
                      </div>
                    </td>
                    <td className="px-4 md:px-6 py-3 md:py-4">
                      <span className="font-bold text-base md:text-lg">₹{withdrawal.amount.toLocaleString()}</span>
                    </td>
                    <td className="px-4 md:px-6 py-3 md:py-4">
                      <span className="capitalize bg-blue-50 text-blue-700 px-2 md:px-3 py-1 rounded-full text-xs md:text-sm font-semibold">
                        {withdrawal.paymentMethod}
                      </span>
                    </td>
                    <td className="px-4 md:px-6 py-3 md:py-4">
                      <div className="max-w-xs truncate" title={formatAccountDetails(withdrawal.accountDetails)}>
                        <span className="text-gray-600 text-sm">{formatAccountDetails(withdrawal.accountDetails)}</span>
                      </div>
                    </td>
                    <td className="px-4 md:px-6 py-3 md:py-4">
                      <span
                        className={`px-3 md:px-4 py-1 md:py-2 rounded-full text-xs md:text-sm font-semibold border-2 ${getStatusColor(
                          withdrawal.status
                        )}`}
                      >
                        {withdrawal.status.charAt(0).toUpperCase() + withdrawal.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 md:px-6 py-3 md:py-4 text-gray-600 text-xs md:text-sm">
                      {formatDateTime(withdrawal.createdAt)}
                    </td>
                    <td className="px-4 md:px-6 py-3 md:py-4">
                      <div className="flex items-center justify-center gap-2">
                        {withdrawal.status === "pending" && (
                          <>
                            <button
                              onClick={() => updateWithdrawalStatus(withdrawal._id, "approved")}
                              className="px-2 md:px-4 py-1 md:py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg text-xs md:text-sm font-semibold transition shadow-md hover:shadow-lg"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => updateWithdrawalStatus(withdrawal._id, "rejected")}
                              className="px-2 md:px-4 py-1 md:py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-xs md:text-sm font-semibold transition shadow-md hover:shadow-lg"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {(withdrawal.status === "approved" || withdrawal.status === "rejected") && (
                          <span className="text-gray-500 text-xs md:text-sm">Completed</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="md:hidden space-y-2">
        {filteredWithdrawals.length === 0 ? (
          <div className="bg-white p-4 rounded-lg shadow-md border border-gray-200 text-center text-gray-500">
            No withdrawal requests found
          </div>
        ) : (
          filteredWithdrawals.map((withdrawal) => (
            <div key={withdrawal._id} className="bg-white rounded-lg shadow-md border border-gray-200 p-3">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  {getStatusIcon(withdrawal.status)}
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-gray-900 text-xs truncate">{withdrawal.sellerEmail}</p>
                    <p className="text-[10px] text-gray-500">
                      {formatDate(withdrawal.createdAt)}
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2 py-1 rounded-full text-[10px] font-semibold border-2 ml-2 flex-shrink-0 ${getStatusColor(
                    withdrawal.status
                  )}`}
                >
                  {withdrawal.status.charAt(0).toUpperCase() + withdrawal.status.slice(1)}
                </span>
              </div>

              <div className="mb-2">
                <p className="text-[10px] text-gray-600 mb-0.5">Amount</p>
                <p className="text-lg sm:text-xl font-bold text-gray-900">₹{withdrawal.amount.toLocaleString()}</p>
              </div>

              <div className="mb-2">
                <p className="text-[10px] text-gray-600 mb-0.5">Payment Method</p>
                <span className="capitalize bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full text-xs font-semibold">
                  {withdrawal.paymentMethod}
                </span>
              </div>

              <div className="mb-2">
                <p className="text-[10px] text-gray-600 mb-0.5">Account Details</p>
                <p className="text-xs text-gray-900 break-all">{formatAccountDetails(withdrawal.accountDetails)}</p>
              </div>

              <div className="pt-2 border-t border-gray-200 mt-2">
                {withdrawal.status === "pending" ? (
                  <div className="flex gap-2">
                    <button
                      onClick={() => updateWithdrawalStatus(withdrawal._id, "approved")}
                      className="flex-1 px-3 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg text-xs font-semibold transition shadow-md"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => updateWithdrawalStatus(withdrawal._id, "rejected")}
                      className="flex-1 px-3 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-xs font-semibold transition shadow-md"
                    >
                      Reject
                    </button>
                  </div>
                ) : (
                  <p className="text-center text-gray-500 text-xs py-1">Status: {withdrawal.status.charAt(0).toUpperCase() + withdrawal.status.slice(1)}</p>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="mt-3 sm:mt-6 bg-gray-50 p-2 sm:p-4 rounded-lg">
        <p className="text-[10px] sm:text-xs md:text-sm text-gray-600">
          Showing {filteredWithdrawals.length} of {withdrawals.length} requests
        </p>
      </div>
    </div>
  );
};

export default function ProtectedAdminWithdrawals() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <AdminWithdrawals />
    </WithAuth>
  );
}

