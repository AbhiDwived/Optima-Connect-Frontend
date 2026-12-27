"use client";

import WithAuth from "@/lib/utils/withAuth";
import { useEffect, useState } from "react";
import Axios from "axios";
import { useAppSelector } from "@/app/lib/redux/hook";
import { FaPercent, FaCalendar, FaEdit, FaHistory } from "react-icons/fa";
import SkeletonCard from "../../../components/SkeletonCard";
import toast from "react-hot-toast";
import { formatDate } from "@/lib/utils/date";

interface Seller {
  userEmail: string;
  brand: {
    name: string;
  };
  sellerModel: string;
  commissionPercentage: number;
  commissionHistory: Array<{
    percentage: number;
    effectiveDate: string;
    changedBy?: string;
    reason?: string;
  }>;
}

const AdminCommission = () => {
  const auth = useAppSelector((state: { auth: any }) => state.auth);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedSeller, setSelectedSeller] = useState<Seller | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [newPercentage, setNewPercentage] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchSellers();
  }, []);

  const fetchSellers = async () => {
    try {
      const response = await Axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/users?role=seller&all=true`,
        {
          withCredentials: true,
        }
      );

      const allSellers = response.data.data.filter(
        (user: any) => user.role === "seller"
      );

      const sellerProfilesPromises = allSellers.map((seller: any) =>
        Axios.get(
          `${process.env.NEXT_PUBLIC_API_URL}/seller/profile/${seller.email}`,
          { withCredentials: true }
        ).catch(() => null)
      );

      const sellerProfiles = await Promise.all(sellerProfilesPromises);

      const sellersWithProfiles = sellerProfiles
        .filter((p: any) => p?.data?.data)
        .map((p: any) => p.data.data)
        .filter((seller: any) => seller.sellerModel === "commission");

      setSellers(sellersWithProfiles);
      setError("");
    } catch (err: any) {
      console.error("Error fetching sellers:", err);
      setError(err.response?.data?.message || "Failed to fetch sellers");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateCommission = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedSeller) return;

    const percentage = parseFloat(newPercentage);
    if (isNaN(percentage) || percentage < 0 || percentage > 100) {
      toast.error("Please enter a valid percentage between 0 and 100");
      return;
    }

    if (!effectiveDate) {
      toast.error("Please select an effective date");
      return;
    }

    setIsSubmitting(true);

    try {
      await Axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/seller/update-commission/${selectedSeller.userEmail}`,
        {
          percentage,
          effectiveDate,
          reason,
        },
        {
          withCredentials: true,
        }
      );

      toast.success("Commission rate updated successfully!");
      setShowEditModal(false);
      setNewPercentage("");
      setEffectiveDate("");
      setReason("");
      setSelectedSeller(null);
      fetchSellers();
    } catch (err: any) {
      toast.error(
        err.response?.data?.message || "Failed to update commission rate"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (seller: Seller) => {
    setSelectedSeller(seller);
    setNewPercentage(seller.commissionPercentage.toString());
    setEffectiveDate(new Date().toISOString().split("T")[0]);
    setReason("");
    setShowEditModal(true);
  };

  if (loading) {
    return (
      <div className="w-full p-4 sm:p-6">
        <h1 className="text-3xl sm:text-4xl font-bold text-center text-gray-800 mb-8 sm:mb-10">
          Commission Management
        </h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {Array(6)
            .fill(null)
            .map((_, i) => (
              <SkeletonCard key={i} />
            ))}
        </div>
      </div>
    );
  }

  if (error) return <p className="text-center text-red-500 mt-10">{error}</p>;

  return (
    <div className="w-full p-4 sm:p-6">
      <h1 className="text-3xl sm:text-4xl font-bold text-center text-gray-800 mb-4">
        Commission Rate Management
      </h1>
      <p className="text-center text-gray-600 mb-8">
        Manage commission rates for sellers. Changes will only affect new orders after the effective date.
      </p>

      <div className="bg-white p-6 rounded-xl shadow-md border border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-semibold text-gray-700 flex items-center gap-2">
            <FaPercent className="text-blue-500" />
            Commission-Based Sellers
          </h2>
          <p className="text-gray-600">{sellers.length} sellers on commission model</p>
        </div>

        {sellers.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">
              No commission-based sellers found
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-blue-500 to-purple-500 text-white">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Seller</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">
                    Current Rate
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">
                    History
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {sellers.map((seller, index) => (
                  <tr key={index} className="hover:bg-gray-50 transition">
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-semibold text-gray-900">
                          {seller.brand?.name || seller.userEmail}
                        </p>
                        <p className="text-sm text-gray-500">{seller.userEmail}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-lg text-green-600">
                        {seller.commissionPercentage}%
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-gray-600">
                        {seller.commissionHistory?.length || 0} changes
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => openEditModal(seller)}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition flex items-center gap-2"
                      >
                        <FaEdit size={16} />
                        Update Rate
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showEditModal && selectedSeller && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full mx-4 p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              <FaEdit className="text-blue-600" />
              Update Commission Rate
            </h2>

            <div className="mb-4 p-4 bg-gray-50 rounded-lg">
              <p className="text-sm font-semibold text-gray-700">Seller Information</p>
              <p className="text-lg text-gray-900">
                {selectedSeller.brand?.name || selectedSeller.userEmail}
              </p>
              <p className="text-sm text-gray-600">{selectedSeller.userEmail}</p>
              <p className="text-sm text-gray-600 mt-2">
                Current Rate: <span className="font-bold text-green-600">
                  {selectedSeller.commissionPercentage}%
                </span>
              </p>
            </div>

            <form onSubmit={handleUpdateCommission} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  New Commission Rate (%)
                </label>
                <input
                  type="number"
                  value={newPercentage}
                  onChange={(e) => setNewPercentage(e.target.value)}
                  min="0"
                  max="100"
                  step="0.1"
                  className="w-full border-2 border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., 12.5"
                  required
                />
                <p className="text-sm text-gray-600 mt-1">
                  Enter the new commission percentage (0-100)
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Effective Date
                </label>
                <input
                  type="date"
                  value={effectiveDate}
                  onChange={(e) => setEffectiveDate(e.target.value)}
                  className="w-full border-2 border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                <p className="text-sm text-gray-600 mt-1">
                  Orders placed before this date will use the old rate
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Reason (Optional)
                </label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full border-2 border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Increase rates due to market conditions"
                  rows={3}
                />
              </div>

              {selectedSeller.commissionHistory &&
                selectedSeller.commissionHistory.length > 0 && (
                  <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <p className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                      <FaHistory className="text-blue-600" />
                      Rate History
                    </p>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {selectedSeller.commissionHistory
                        .slice()
                        .reverse()
                        .map((entry, idx) => (
                          <div key={idx} className="text-sm">
                            <span className="font-semibold text-gray-900">
                              {entry.percentage}%
                            </span>{" "}
                            -{" "}
                            <span className="text-gray-600">
                              {formatDate(entry.effectiveDate)}
                            </span>
                            {entry.reason && (
                              <span className="text-gray-500 ml-2">
                                ({entry.reason})
                              </span>
                            )}
                          </div>
                        ))}
                    </div>
                  </div>
                )}

              <div className="flex gap-4 pt-4">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded-lg font-semibold transition"
                >
                  {isSubmitting ? "Updating..." : "Update Commission Rate"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setSelectedSeller(null);
                    setNewPercentage("");
                    setEffectiveDate("");
                    setReason("");
                  }}
                  className="px-6 py-3 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg font-semibold transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <AdminCommission />
    </WithAuth>
  );
}

