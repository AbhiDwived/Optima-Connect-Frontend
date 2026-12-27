"use client";
import WithAuth from "@/lib/utils/withAuth";
import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import toast from "@/app/lib/toast";
import SellerValiditySkeleton from "../components/skeleton/SellerValiditySkeleton";
import { formatDate } from "@/lib/utils/date";

type Seller = {
  userEmail: string;
  brand: { name: string; slug: string; verified?: boolean };
  validTill?: string;
  sellerModel?: 'subscription' | 'commission';
  commissionPercentage?: number;
  isActive?: boolean;
  createdAt?: string;
};

function SellersPage() {
  const token = useSelector((state: any) => state.auth.token);
  const isInitialized = useSelector((state: any) => state.auth.isInitialized);
  const router = useRouter();
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [verifyingEmail, setVerifyingEmail] = useState<string | null>(null);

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

  useEffect(() => {
    async function fetchSellers() {
      setLoading(true);
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/seller/all-sellers`,
          {
            credentials: 'include',
            headers: getAuthHeaders(),
          }
        );

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.message || "Failed to fetch sellers");
        }
        const data = await res.json();

        const normalizedSellers = (data.data || []).map((seller: any) => ({
          ...seller,
          validTill: seller.validTill?.$date || seller.validTill,
        }));

        setSellers(normalizedSellers);
      } catch (err: any) {
        toast.error(err.message || "Error fetching sellers", {
          position: "top-right",
          autoClose: 5000,
          theme: "colored",
          style: { backgroundColor: "#F6550C", color: "white" },
        });
      } finally {
        setLoading(false);
      }
    }

    if (isInitialized) {
      fetchSellers();
    }
  }, [isInitialized, token]);

  const handleToggleVerification = async (userEmail: string, currentStatus: boolean, brandName: string) => {
    const newStatus = !currentStatus;
    setVerifyingEmail(userEmail);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/seller/verify/${encodeURIComponent(userEmail)}`,
        {
          method: 'PATCH',
          credentials: 'include',
          headers: getAuthHeaders(),
          body: JSON.stringify({ verified: newStatus }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) {
        throw new Error(data.message || 'Failed to update verification status');
      }
      setSellers((prev) =>
        prev.map((s) =>
          s.userEmail === userEmail
            ? { ...s, brand: { ...s.brand, verified: newStatus } }
            : s
        )
      );
      toast.success(
        newStatus
          ? `✅ ${brandName} verified successfully!`
          : `ℹ️ ${brandName} verification removed.`,
        {
          position: "top-right",
          autoClose: 3000,
        }
      );
    } catch (err: any) {
      toast.error(err.message || 'Failed to update seller verification', {
        position: "top-right",
        autoClose: 5000,
        theme: "colored",
        style: { backgroundColor: "#F6550C", color: "white" },
      });
    } finally {
      setVerifyingEmail(null);
    }
  };

  if (loading) return <SellerValiditySkeleton />;

  const filteredSellers = sellers.filter(({ brand, userEmail }) => {
    const term = searchTerm.toLowerCase();
    return (
      (brand?.name || '').toLowerCase().includes(term) ||
      (userEmail || '').toLowerCase().includes(term)
    );
  });

  const isExpired = (validTill?: string) => {
    if (!validTill) return false;
    return new Date(validTill).getTime() < Date.now();
  };

  return (
    <div className="w-full p-4 sm:p-6 font-sans">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1">All Sellers</h1>
        <p className="text-sm text-gray-600">Manage and view all registered sellers</p>
      </div>

      <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <input
          type="text"
          placeholder="Search by brand or email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full sm:max-w-md px-4 py-2 border border-gray-300 rounded-md text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#F6550C] focus:border-[#F6550C]"
        />
        <div className="text-sm text-gray-600">
          Total Sellers: <span className="font-semibold">{filteredSellers.length}</span>
        </div>
      </div>

      {filteredSellers.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-gray-400 text-6xl mb-4">🏪</div>
          <p className="text-gray-600 text-lg">No sellers found.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {filteredSellers.map((seller) => {
            const { userEmail, brand, validTill, sellerModel, commissionPercentage } = seller;
            const expired = validTill ? isExpired(validTill) : false;
            const isVerified = Boolean(brand?.verified);
            const isProcessing = verifyingEmail === userEmail;
            
            return (
              <div
                key={userEmail}
                className="bg-white rounded-lg shadow-md border border-gray-200 p-6 hover:shadow-lg transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="text-lg font-semibold text-gray-900">
                          {brand?.name || "Unknown Brand"}
                        </h3>
                        {isVerified && (
                          <span className="text-xs text-green-700 bg-green-100 border border-green-300 px-2 py-0.5 rounded font-medium inline-flex items-center gap-1">
                            ✓ Verified
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 break-words mt-1">
                        {userEmail}
                      </p>
                    </div>
                    <div className={`px-2 py-1 rounded-full text-xs font-medium ml-2 shrink-0 ${
                      expired 
                        ? "bg-red-100 text-red-800" 
                        : "bg-green-100 text-green-800"
                    }`}>
                      {expired ? "Expired" : "Active"}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Brand Slug:</span>
                      <span className="text-gray-900 font-mono text-xs truncate max-w-[150px]">{brand?.slug || "-"}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Model:</span>
                      <span className={`font-medium px-2 py-0.5 rounded text-xs ${
                        seller.sellerModel === 'commission' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-blue-100 text-blue-800'
                      }`}>
                        {seller.sellerModel === 'commission' ? 'Commission' : 'Subscription'}
                      </span>
                    </div>
                    {seller.sellerModel === 'commission' && seller.commissionPercentage ? (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Commission:</span>
                        <span className="font-medium text-green-600">
                          {seller.commissionPercentage}%
                        </span>
                      </div>
                    ) : validTill ? (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Valid Till:</span>
                        <span className={`font-medium ${expired ? "text-red-600" : "text-gray-900"}`}>
                          {formatDate(validTill)}
                        </span>
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-gray-100">
                  <div className="flex space-x-2 flex-wrap gap-y-2">
                    <button 
                      onClick={() => router.push(`/stores/${brand?.slug || ''}`)}
                      className="flex-1 px-3 py-2 text-xs font-medium text-[#F6550C] border border-[#F6550C] rounded-md hover:bg-[#F6550C] hover:text-white transition-colors"
                    >
                      View Details
                    </button>
                    <button 
                      onClick={() => router.push(`/dashboard/admin/seller-management?seller=${encodeURIComponent(userEmail)}`)}
                      className="flex-1 px-3 py-2 text-xs font-medium text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                    >
                      Manage
                    </button>
                    
                    <button
                      disabled={isProcessing}
                      onClick={() => handleToggleVerification(userEmail, isVerified, brand?.name || userEmail)}
                      className={`w-full px-3 py-2 text-xs font-medium rounded-md transition-colors disabled:opacity-60 flex items-center justify-center gap-1.5 ${
                        isVerified
                          ? 'text-gray-700 bg-gray-100 hover:bg-red-50 hover:text-red-600 border border-gray-200'
                          : 'text-white bg-green-600 hover:bg-green-700'
                      }`}
                    >
                      {isProcessing ? (
                        <span>Updating...</span>
                      ) : isVerified ? (
                        <span>Remove Verification</span>
                      ) : (
                        <span>✓ Verify Seller</span>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {filteredSellers.length > 0 && (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="text-2xl font-bold text-blue-600">
              {filteredSellers.length}
            </div>
            <div className="text-sm text-blue-800">Total Sellers</div>
          </div>
          <div className="bg-green-50 p-4 rounded-lg">
            <div className="text-2xl font-bold text-green-600">
              {filteredSellers.filter(s => s.sellerModel === 'commission' || !isExpired(s.validTill)).length}
            </div>
            <div className="text-sm text-green-800">Active Sellers</div>
          </div>
          <div className="bg-red-50 p-4 rounded-lg">
            <div className="text-2xl font-bold text-red-600">
              {filteredSellers.filter(s => s.sellerModel === 'subscription' && isExpired(s.validTill)).length}
            </div>
            <div className="text-sm text-red-800">Expired Sellers</div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <SellersPage />
    </WithAuth>
  );
}