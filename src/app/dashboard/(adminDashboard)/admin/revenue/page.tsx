"use client";

import WithAuth from "@/lib/utils/withAuth";
import { useEffect, useState } from "react";
import Axios from "axios";
import { useAppSelector } from "@/app/lib/redux/hook";
import {
  FaDollarSign,
  FaPercent,
  FaCreditCard,
  FaUsers,
  FaChartLine,
  FaChartBar,
} from "react-icons/fa";
import SkeletonCard from "../../../components/SkeletonCard";

interface SellerRevenue {
  email: string;
  name: string;
  model: 'commission' | 'subscription';
  revenue: number;
  commissionPercentage?: number;
  ordersCount: number;
}

interface RevenueData {
  totalRevenue: number;
  commissionRevenue: number;
  subscriptionRevenue: number;
  totalSellers: number;
  commissionSellers: number;
  subscriptionSellers: number;
  averageCommission: number;
  sellerRevenues: SellerRevenue[];
}

const AdminRevenue = () => {
  const auth = useAppSelector((state: { auth: any }) => state.auth);
  const [revenue, setRevenue] = useState<RevenueData | null>(null);
  const [selectedModel, setSelectedModel] = useState<'all' | 'commission' | 'subscription'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!auth?.isInitialized) return;
    if (!auth?.user || auth?.user?.role !== "admin") {
      setError("No admin permissions. Please log in.");
      setLoading(false);
      return;
    }

    const fetchRevenue = async () => {
      try {
        const [sellersResponse, ordersResponse] = await Promise.all([
          Axios.get(`${process.env.NEXT_PUBLIC_API_URL}/users?role=seller&all=true`, {
            withCredentials: true,
          }),
          Axios.get(`${process.env.NEXT_PUBLIC_API_URL}/checkout`, {
            withCredentials: true,
          }),
        ]);

        const allSellers = sellersResponse.data.data.filter(
          (user: any) => user.role === "seller"
        );

        const sellerProfilesPromises = allSellers.map((seller: any) =>
          Axios.get(
            `${process.env.NEXT_PUBLIC_API_URL}/seller/profile/${seller.email}`
          ).catch((err) => {
            if (err.response?.status !== 404) {
              console.error(`Error fetching profile for ${seller.email}:`, err);
            }
            return null;
          })
        );

        const sellerProfiles = await Promise.all(sellerProfilesPromises);

        const allOrders = ordersResponse.data.data || [];

        let commissionRevenue = 0;
        const subscriptionRevenue = 0;
        let commissionSellersCount = 0;
        let subscriptionSellersCount = 0;
        let totalCommissionAmount = 0;
        let commissionTransactions = 0;

        sellerProfiles.forEach((profileResponse: any) => {
          if (!profileResponse?.data?.data) return;

          const sellerData = profileResponse.data.data;
          const sellerModel = sellerData.sellerModel || "subscription";
          const sellerEmail = sellerData.userEmail;

          if (sellerModel === "subscription") {
            subscriptionSellersCount++;
          } else if (sellerModel === "commission") {
            commissionSellersCount++;
          }
        });

        const sellerRevenueMap = new Map<string, SellerRevenue>();
        
        sellerProfiles.forEach((profileResponse: any) => {
          if (!profileResponse?.data?.data) return;
          const sellerData = profileResponse.data.data;
          const sellerEmail = sellerData.userEmail;
          const sellerName = sellerData.brand?.name || sellerEmail;
          
          sellerRevenueMap.set(sellerEmail, {
            email: sellerEmail,
            name: sellerName,
            model: (sellerData.sellerModel || "subscription") as 'commission' | 'subscription',
            revenue: 0,
            commissionPercentage: sellerData.commissionPercentage,
            ordersCount: 0,
          });
        });

        const isOrderPaymentReceived = (order: any): boolean => {
          if (!order) return false;
          const status = (order.adminPaymentStatus || "").toLowerCase();
          const pm = (order.paymentMethod || "").toLowerCase();

          if (status === "failed" || status === "payment_failed" || status === "refunded") return false;
          if (order.status === "Canceled") return false;
          if (status === "received" || status === "paidtoseller" || status === "paid") return true;

          if (
            ["hdfc", "online", "online payment", "juspay", "cards", "upi", "card", "netbanking", "wallet"].some((m) =>
              pm.includes(m)
            ) &&
            (!!order.transactionId || status === "received" || status === "paidtoseller" || status === "paid")
          ) {
            return true;
          }

          if (
            (pm === "cod" || pm.includes("cash")) &&
            (order.status === "Delivered" || status === "received" || status === "paidtoseller" || status === "paid")
          ) {
            return true;
          }

          return false;
        };

        allOrders.forEach((order: any) => {
          const shouldCount = isOrderPaymentReceived(order);

          if (shouldCount) {
            order.items?.forEach((item: any) => {
              if (item.sellerEmail) {
                const sellerEntry = sellerRevenueMap.get(item.sellerEmail);
                
                if (sellerEntry) {
                  sellerEntry.ordersCount++;
                  
                  const sellerProfile = sellerProfiles.find(
                    (p: any) => p?.data?.data?.userEmail === item.sellerEmail
                  );

                  if (sellerProfile?.data?.data) {
                    const sellerData = sellerProfile.data.data;
                    const sellerModel = sellerData.sellerModel || "subscription";
                    const commissionPercentage =
                      sellerData.commissionPercentage || 0;

                    if (sellerModel === "commission" && commissionPercentage > 0) {
                      const itemRevenue = item.price * item.quantity;
                      const commission = (itemRevenue * commissionPercentage) / 100;
                      commissionRevenue += commission;
                      totalCommissionAmount += commission;
                      commissionTransactions++;
                      sellerEntry.revenue += commission;
                    }
                  }
                }
              }
            });
          }
        });

        const averageCommission =
          commissionTransactions > 0
            ? totalCommissionAmount / commissionTransactions
            : 0;

        setRevenue({
          totalRevenue: Math.round(commissionRevenue + subscriptionRevenue),
          commissionRevenue: Math.round(commissionRevenue),
          subscriptionRevenue: Math.round(subscriptionRevenue),
          totalSellers: allSellers.length,
          commissionSellers: commissionSellersCount,
          subscriptionSellers: subscriptionSellersCount,
          averageCommission: Math.round(averageCommission * 100) / 100,
          sellerRevenues: Array.from(sellerRevenueMap.values()).sort((a, b) => b.revenue - a.revenue),
        });

        setError("");
      } catch (err: any) {
        console.error("Error fetching revenue:", err);
        setError(
          `Failed to fetch revenue data: ${err.response?.data?.message || err.message || "Unknown error"}`
        );
      } finally {
        setLoading(false);
      }
    };

    if (auth?.user?.role === "admin") {
      fetchRevenue();
    } else {
      setError("You are not authorized to view this page.");
      setLoading(false);
    }
  }, [auth?.user?.role]);

  if (loading) {
    return (
      <div className="w-full p-4 sm:p-6">
        <h1 className="text-3xl sm:text-4xl font-bold text-center text-gray-800 mb-8 sm:mb-10">
          Revenue Management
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

  if (!revenue) return null;

  return (
    <div className="w-full p-4 sm:p-6">
      <h1 className="text-3xl sm:text-4xl font-bold text-center text-gray-800 mb-4">
        Revenue Management
      </h1>
      <p className="text-center text-gray-600 mb-8">
        Track platform earnings from commissions and subscriptions
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 mb-10">
        <RevenueCard
          icon={<FaDollarSign />}
          title="Total Revenue"
          value={`₹ ${revenue?.totalRevenue.toLocaleString() || 0}`}
          color="text-blue-600"
          description="Platform total earnings"
        />
        <RevenueCard
          icon={<FaPercent />}
          title="Commission Revenue"
          value={`₹ ${revenue?.commissionRevenue.toLocaleString() || 0}`}
          color="text-green-600"
          description="From commission-based sellers"
        />
        <RevenueCard
          icon={<FaCreditCard />}
          title="Subscription Revenue"
          value={`₹ ${revenue?.subscriptionRevenue.toLocaleString() || 0}`}
          color="text-purple-600"
          description="From subscription payments"
        />
        <RevenueCard
          icon={<FaUsers />}
          title="Total Sellers"
          value={revenue?.totalSellers.toString() || "0"}
          color="text-accent-orange-dark"
          description="Active sellers on platform"
        />
        <RevenueCard
          icon={<FaPercent />}
          title="Commission Sellers"
          value={revenue?.commissionSellers.toString() || "0"}
          color="text-green-600"
          description="On commission model"
        />
        <RevenueCard
          icon={<FaCreditCard />}
          title="Subscription Sellers"
          value={revenue?.subscriptionSellers.toString() || "0"}
          color="text-purple-600"
          description="On subscription model"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
        <div className="bg-white p-6 rounded-xl shadow-md border border-gray-200">
          <h2 className="text-2xl font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <FaChartLine className="text-blue-500" />
            Revenue Sources
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
              <div className="flex items-center gap-3">
                <FaPercent className="text-green-600" size={24} />
                <div>
                  <p className="font-semibold text-gray-900">Commission</p>
                  <p className="text-sm text-gray-600">
                    From commission-based sellers
                  </p>
                </div>
              </div>
              <p className="text-xl font-bold text-green-600">
                ₹{revenue?.commissionRevenue.toLocaleString() || 0}
              </p>
            </div>
            <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
              <div className="flex items-center gap-3">
                <FaCreditCard className="text-purple-600" size={24} />
                <div>
                  <p className="font-semibold text-gray-900">Subscription</p>
                  <p className="text-sm text-gray-600">
                    From subscription payments
                  </p>
                </div>
              </div>
              <p className="text-xl font-bold text-purple-600">
                ₹{revenue?.subscriptionRevenue.toLocaleString() || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-md border border-gray-200">
          <h2 className="text-2xl font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <FaUsers className="text-orange-500" />
            Seller Distribution
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
              <div>
                <p className="font-semibold text-gray-900">Total Sellers</p>
                <p className="text-sm text-gray-600">Active sellers</p>
              </div>
              <p className="text-xl font-bold text-blue-600">
                {revenue?.totalSellers || 0}
              </p>
            </div>
            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
              <div>
                <p className="font-semibold text-gray-900">Commission</p>
                <p className="text-sm text-gray-600">
                  {revenue?.totalSellers
                    ? Math.round(
                        ((revenue?.commissionSellers || 0) /
                          revenue?.totalSellers) *
                          100
                      )
                    : 0}
                  % on commission model
                </p>
              </div>
              <p className="text-xl font-bold text-green-600">
                {revenue?.commissionSellers || 0}
              </p>
            </div>
            <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
              <div>
                <p className="font-semibold text-gray-900">Subscription</p>
                <p className="text-sm text-gray-600">
                  {revenue?.totalSellers
                    ? Math.round(
                        ((revenue?.subscriptionSellers || 0) /
                          revenue?.totalSellers) *
                          100
                      )
                    : 0}
                  % on subscription model
                </p>
              </div>
              <p className="text-xl font-bold text-purple-600">
                {revenue?.subscriptionSellers || 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {revenue && revenue.sellerRevenues && revenue.sellerRevenues.length > 0 && (
        <div className="bg-white p-6 rounded-xl shadow-md border border-gray-200 mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-semibold text-gray-700 flex items-center gap-2">
              <FaUsers className="text-blue-500" />
              Revenue by Seller
            </h2>
            <div className="flex gap-2">
              <button
                onClick={() => setSelectedModel('all')}
                className={`px-4 py-2 rounded-lg font-semibold transition ${
                  selectedModel === 'all'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setSelectedModel('commission')}
                className={`px-4 py-2 rounded-lg font-semibold transition ${
                  selectedModel === 'commission'
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Commission
              </button>
              <button
                onClick={() => setSelectedModel('subscription')}
                className={`px-4 py-2 rounded-lg font-semibold transition ${
                  selectedModel === 'subscription'
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Subscription
              </button>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-blue-500 to-purple-500 text-white">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Seller</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Model</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Revenue</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Orders</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Commission %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {revenue.sellerRevenues
                  .filter(seller => selectedModel === 'all' || seller.model === selectedModel)
                  .map((seller, index) => (
                    <tr key={index} className="hover:bg-gray-50 transition">
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-semibold text-gray-900">{seller.name}</p>
                          <p className="text-sm text-gray-500">{seller.email}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          seller.model === 'commission'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-purple-100 text-purple-800'
                        }`}>
                          {seller.model}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-lg text-green-600">
                          ₹{seller.revenue.toFixed(2)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-gray-700">
                        {seller.ordersCount}
                      </td>
                      <td className="px-4 py-3">
                        {seller.commissionPercentage ? (
                          <span className="font-semibold text-blue-600">
                            {seller.commissionPercentage}%
                          </span>
                        ) : (
                          <span className="text-gray-400">N/A</span>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {revenue && revenue.averageCommission > 0 && (
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <FaChartBar className="text-blue-600" size={24} />
            <h3 className="text-xl font-semibold text-gray-900">
              Revenue Insights
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white p-4 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">Average Commission</p>
              <p className="text-2xl font-bold text-green-600">
                ₹{revenue.averageCommission.toLocaleString()}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Per transaction average
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">Revenue Breakdown</p>
              <p className="text-2xl font-bold text-purple-600">
                {revenue.totalRevenue > 0
                  ? Math.round(
                      (revenue.commissionRevenue / revenue.totalRevenue) * 100
                    )
                  : 0}
                % Commission
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Of total platform revenue
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface CardProps {
  icon: JSX.Element;
  title: string;
  value: string;
  color: string;
  description?: string;
}

const RevenueCard = ({ icon, title, value, color, description }: CardProps) => (
  <div className="bg-white p-6 rounded-xl shadow-md border border-gray-200 hover:shadow-lg transition duration-300">
    <div className="flex items-center mb-3 text-xl font-semibold text-gray-700 gap-3">
      <span className={`text-2xl ${color}`}>{icon}</span>
      <h2>{title}</h2>
    </div>
    <p className={`text-3xl font-bold ${color} mb-2`}>{value}</p>
    {description && (
      <p className="text-sm text-gray-600">{description}</p>
    )}
  </div>
);

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <AdminRevenue />
    </WithAuth>
  );
}

