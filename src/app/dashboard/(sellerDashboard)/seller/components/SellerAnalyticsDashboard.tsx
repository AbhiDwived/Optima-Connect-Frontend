"use client";

import { useEffect, useState } from "react";
import Axios from "axios";
import { useAppSelector } from "@/app/lib/redux/hook";
import {
  FaDollarSign,
  FaBox,
  FaChartLine,
  FaTrophy,
  FaShoppingCart,
  FaUndo,
  FaTimes,
  FaUsers,
  FaLayerGroup,
  FaSync,
  FaPercent,
  FaStar,
  FaTag,
  FaWallet,
  FaClock,
  FaCheckCircle,
} from "react-icons/fa";
import CountUp from "@/app/(commonLayout)/components/reactbit/CountUp/CountUp";
import SkeletonCard from "../../../components/SkeletonCard";
import { formatDate } from "@/lib/utils/date";

interface Product {
  productId: string;
  name: string;
  quantity: number;
  revenue: number;
  price: number;
  image: string;
  orders: number;
  lastSaleDate: string;
}

interface Customer {
  email: string;
  name: string;
  totalOrders: number;
  totalSpent: number;
}

interface CategoryRevenue {
  category: string;
  revenue: number;
  orders: number;
}

interface AnalyticsData {
  totalRevenue: number;
  totalOrders: number;
  totalProductsSold: number;
  averageOrderValue: number;
  totalReturns: number;
  totalCancellations: number;
  returnRate: number;
  cancellationRate: number;
  inventoryTurnover: number;
  avgProfitMargin: number;
  avgRating: number;
  discountImpact: number;
  products: Product[];
  topCustomers: Customer[];
  categoryRevenue: CategoryRevenue[];
}

const SellerAnalyticsDashboard = () => {
  const auth = useAppSelector((state: { auth: any }) => state.auth);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedPeriod, setSelectedPeriod] = useState("month");
  const [selectedQuarter, setSelectedQuarter] = useState(1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [sellerModel, setSellerModel] = useState<'subscription' | 'commission'>('subscription');
  const [commissionPercentage, setCommissionPercentage] = useState<number | null>(null);
  const [totalCommission, setTotalCommission] = useState(0);
  const [netRevenue, setNetRevenue] = useState(0);

  const getEffectiveCommissionRate = (sellerData: any, orderDate: Date) => {
    if (!sellerData.commissionHistory || sellerData.commissionHistory.length === 0) {
      return sellerData.commissionPercentage || 0;
    }

    const sortedHistory = [...sellerData.commissionHistory].sort(
      (a, b) => new Date(a.effectiveDate).getTime() - new Date(b.effectiveDate).getTime()
    );

    let effectiveRate = 0; 
    
    for (const entry of sortedHistory) {
      const entryDate = new Date(entry.effectiveDate);
      const orderDateOnly = new Date(orderDate.getFullYear(), orderDate.getMonth(), orderDate.getDate());
      const entryDateOnly = new Date(entryDate.getFullYear(), entryDate.getMonth(), entryDate.getDate());
      
      if (entryDateOnly <= orderDateOnly) {
        effectiveRate = entry.percentage;
      } else {
        break;
      }
    }

    if (effectiveRate === 0 && sortedHistory.length > 0) {
      effectiveRate = sortedHistory[0].percentage;
    }

    return effectiveRate;
  };

  const [availableBalance, setAvailableBalance] = useState(0);
  const [pendingWithdrawals, setPendingWithdrawals] = useState(0);
  const [totalWithdrawn, setTotalWithdrawn] = useState(0);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);

      const userEmail = auth?.user?.email;

      const [profileResult, ordersResult, returnResult, withdrawalsResult] = await Promise.allSettled([
        userEmail
          ? Axios.get(`${process.env.NEXT_PUBLIC_API_URL}/seller/profile/${userEmail}`, { withCredentials: true })
          : Promise.reject(new Error("No seller email available")),
        Axios.get(`${process.env.NEXT_PUBLIC_API_URL}/checkout`, { withCredentials: true }),
        Axios.get(`${process.env.NEXT_PUBLIC_API_URL}/return/seller`, { withCredentials: true }),
        Promise.resolve({ data: { data: [] as any[] } }),
      ]);

      let currentSellerModel: 'subscription' | 'commission' = 'subscription';
      let currentCommissionPercentage: number | null = null;
      let sellerData: any = null;

      if (profileResult.status === "fulfilled" && profileResult.value.data?.data) {
        sellerData = profileResult.value.data.data;
        currentSellerModel = sellerData.sellerModel || 'subscription';
        currentCommissionPercentage = sellerData.commissionPercentage || null;
        setSellerModel(currentSellerModel);
        setCommissionPercentage(currentCommissionPercentage);
      } else if (profileResult.status === "rejected" && userEmail) {
        console.error("Failed to fetch seller profile:", profileResult.reason);
      }

      if (ordersResult.status === "rejected") {
        throw ordersResult.reason;
      }
      const allOrders = ordersResult.value.data.data || [];
      
      const now = new Date();
      const filteredOrders = allOrders.filter((order: any) => {
        const orderDate = new Date(order.createdAt);
        const hasSellerItems = order.items?.some((item: any) => item.sellerEmail === userEmail);
        
        if (!hasSellerItems) return false;
        
        switch (selectedPeriod) {
          case 'today':
            return orderDate.toDateString() === now.toDateString();
          case 'week':
            const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            return orderDate >= weekAgo;
          case 'month':
            return orderDate.getMonth() === now.getMonth() && orderDate.getFullYear() === now.getFullYear();
          case 'year':
            return orderDate.getFullYear() === selectedYear;
          case 'custom':
            if (startDate && endDate) {
              const start = new Date(startDate);
              const end = new Date(endDate);
              return orderDate >= start && orderDate <= end;
            }
            return true;
          default:
            return orderDate.getMonth() === now.getMonth() && orderDate.getFullYear() === now.getFullYear();
        }
      });

      const productIds = new Set<string>();
      filteredOrders.forEach((order: any) => {
        order.items?.filter((item: any) => item.sellerEmail === userEmail)
          .forEach((item: any) => {
            if (item.productId) productIds.add(item.productId);
          });
      });

      const productCategories: { [key: string]: string } = {};
      let totalRatings = 0;
      let ratingCount = 0;
      await Promise.all(
        Array.from(productIds).map(async (productId) => {
          try {
            const productResponse = await Axios.get(`${process.env.NEXT_PUBLIC_API_URL}/product/details/${productId}`, {
              withCredentials: true,
            });
            const product = productResponse.data.data;
            productCategories[productId] = product?.category || 'General';
            if (product?.rating && product?.totalReviews > 0) {
              totalRatings += product.rating * product.totalReviews;
              ratingCount += product.totalReviews;
            }
          } catch (error) {
            productCategories[productId] = 'General';
          }
        })
      );

      let totalRevenue = 0;
      const totalOrders = filteredOrders.length;
      let totalProductsSold = 0;
      let totalReturns = 0;
      let totalCancellations = 0;

      const returnedOrderIds = new Set();
      if (returnResult.status === "fulfilled") {
        const returns = returnResult.value.data?.data || [];
        totalReturns = returns.length;
        returns.forEach((rma: any) => {
          if (rma.status === 'APPROVED' || rma.status === 'REFUND_PROCESSED') {
            if (rma.orderId) {
              returnedOrderIds.add(rma.orderId.toString());
            }
          }
        });
      } else {
        console.error('Failed to fetch return data:', returnResult.reason);
      }
      let totalCost = 0;
      let discountedRevenue = 0;
      let commissionAmount = 0;
      const productMap: any = {};
      const customerMap: any = {};
      const categoryMap: any = {};

      filteredOrders.forEach((order: any) => {
        if (/cancel/i.test(order.status || '')) totalCancellations++;
        
        const orderIdStr = (order._id || order.id || "").toString();
        const isReturned = returnedOrderIds.has(orderIdStr);
        
        const customerEmail = order.shippingDetails?.email || order.userEmail;
        if (customerEmail && !customerMap[customerEmail]) {
          customerMap[customerEmail] = {
            email: customerEmail,
            name: order.shippingDetails?.fullName || 'Customer',
            totalOrders: 0,
            totalSpent: 0
          };
        }

        const pm = (order.paymentMethod || '').toLowerCase().trim();
        const orderStatus = order.status || '';
        const adminPayStatus = (order.adminPaymentStatus || '').toLowerCase().trim();
        
        let shouldCount = false;
        if (isReturned || /cancel/i.test(orderStatus) || adminPayStatus === 'refunded' || adminPayStatus === 'failed') {
          shouldCount = false;
        } else if (pm === 'cod') {
          shouldCount = orderStatus === 'Delivered';
        } else {
          const isConfirmedOrActive =
            ['Confirmed', 'Processing', 'Shipped', 'Picked Up', 'Delivered', 'Partially Fulfilled', 'Partially Delivered'].includes(orderStatus);

          const hasPaymentProof =
            adminPayStatus === 'received' ||
            adminPayStatus === 'paidtoseller' ||
            adminPayStatus === 'done' ||
            adminPayStatus === 'paid' ||
            !!order.transactionId ||
            !!order.gatewayOrderId ||
            !!order.paymentDetails?.paymentId;

          shouldCount = isConfirmedOrActive || hasPaymentProof || (adminPayStatus !== 'pending' && orderStatus !== 'Pending');
        }

        const sellerItemsInOrder = (order.items || []).filter(
          (item: any) => item.sellerEmail?.toLowerCase().trim() === userEmail.toLowerCase().trim()
        );

        let orderEffectiveAmount = 0;
        if (shouldCount && sellerItemsInOrder.length > 0) {
          const allItemsCount = (order.items || []).length;
          const isSingleSellerOrder = sellerItemsInOrder.length === allItemsCount;
          const orderGrandTotal = Number(order.grandTotal ?? order.totalPrice ?? order.totalAmount ?? 0);
          const itemsSum = sellerItemsInOrder.reduce(
            (sum: number, item: any) => sum + Number(item.price || 0) * Number(item.quantity || 1),
            0
          );
          orderEffectiveAmount = (isSingleSellerOrder && orderGrandTotal > 0)
            ? orderGrandTotal
            : itemsSum;

          totalRevenue += orderEffectiveAmount;

          const orderDate = new Date(order.createdAt || order.orderDate || Date.now());
          if (currentSellerModel === 'commission' && currentCommissionPercentage && sellerData) {
            const effectiveRate = getEffectiveCommissionRate(sellerData, orderDate);
            const commission = (orderEffectiveAmount * effectiveRate) / 100;
            commissionAmount += commission;
          }

          if (order.discount > 0 || order.discountApplied > 0) {
            discountedRevenue += orderEffectiveAmount;
          }

          sellerItemsInOrder.forEach((item: any) => {
            const qty = Number(item.quantity || 1);
            const cost = (item.cost || Number(item.price || 0) * 0.6) * qty;
            totalProductsSold += qty;
            totalCost += cost;

            const category = productCategories[item.productId] || 'General';
            if (!categoryMap[category]) {
              categoryMap[category] = { category, revenue: 0, orders: 0 };
            }
            categoryMap[category].revenue += (isSingleSellerOrder && orderGrandTotal > 0)
              ? (orderEffectiveAmount / sellerItemsInOrder.length)
              : Number(item.price || 0) * qty;
            categoryMap[category].orders++;

            const itemRevenue = Number(item.price || 0) * qty;
            if (!productMap[item.productId]) {
              productMap[item.productId] = {
                productId: item.productId,
                name: item.name,
                quantity: qty,
                revenue: itemRevenue,
                price: item.price,
                image: item.productImage?.[0] || '',
                orders: 1,
                lastSaleDate: order.createdAt,
              };
            } else {
              productMap[item.productId].quantity += qty;
              productMap[item.productId].revenue += itemRevenue;
              productMap[item.productId].orders += 1;
              if (new Date(order.createdAt) > new Date(productMap[item.productId].lastSaleDate)) {
                productMap[item.productId].lastSaleDate = order.createdAt;
              }
            }
          });
        }

        if (customerEmail && customerMap[customerEmail]) {
          customerMap[customerEmail].totalOrders++;
          customerMap[customerEmail].totalSpent += orderEffectiveAmount;
        }
      });

      const products = Object.values(productMap) as Product[];
      const topCustomers = Object.values(customerMap).sort((a: any, b: any) => b.totalSpent - a.totalSpent).slice(0, 5) as Customer[];
      const categoryRevenue = Object.values(categoryMap).sort((a: any, b: any) => b.revenue - a.revenue) as CategoryRevenue[];
      
      const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
      const returnRate = totalOrders > 0 ? (totalReturns / totalOrders) * 100 : 0;
      const cancellationRate = totalOrders > 0 ? (totalCancellations / totalOrders) * 100 : 0;
      const periodDays = selectedPeriod === 'today' ? 1 : 
                        selectedPeriod === 'week' ? 7 :
                        selectedPeriod === 'month' ? 30 :
                        selectedPeriod === 'year' ? 365 :
                        selectedPeriod === 'custom' && startDate && endDate ? 
                          Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24)) : 30;
      const inventoryTurnover = totalProductsSold > 0 ? totalProductsSold / periodDays : 0;
      const avgProfitMargin = totalRevenue > 0 ? ((totalRevenue - totalCost) / totalRevenue) * 100 : 0;
      const avgRating = ratingCount > 0 ? totalRatings / ratingCount : 0;
      const discountImpact = totalRevenue > 0 ? (discountedRevenue / totalRevenue) * 100 : 0;

      setAnalytics({
        totalRevenue,
        totalOrders,
        totalProductsSold,
        averageOrderValue,
        totalReturns,
        totalCancellations,
        returnRate,
        cancellationRate,
        inventoryTurnover,
        avgProfitMargin,
        avgRating,
        discountImpact,
        products,
        topCustomers,
        categoryRevenue,
      });

      const netRev = Math.round(totalRevenue - commissionAmount);
      setTotalCommission(Math.round(commissionAmount));
      setNetRevenue(netRev);

      if (withdrawalsResult.status === "fulfilled" && withdrawalsResult.value.data?.data) {
        const withdrawals = withdrawalsResult.value.data.data;
        const approved = withdrawals
          .filter((w: any) => w.status === 'approved')
          .reduce((sum: number, w: any) => sum + w.amount, 0);
        const pending = withdrawals
          .filter((w: any) => w.status === 'pending')
          .reduce((sum: number, w: any) => sum + w.amount, 0);

        setTotalWithdrawn(approved);
        setPendingWithdrawals(pending);
        setAvailableBalance(Math.max(0, netRev - approved - pending));
      } else if (withdrawalsResult.status === "fulfilled") {
        setAvailableBalance(netRev);
        setPendingWithdrawals(0);
        setTotalWithdrawn(0);
      } else {
        console.error("Failed to fetch withdrawals:", withdrawalsResult.reason);
        setAvailableBalance(netRev);
      }
      
      setError("");
    } catch (err: any) {

      if (err.response?.status === 401) {
        setError("Session expired or unauthorized. Please refresh the page.");
      } else {
        setError("Failed to fetch analytics. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [selectedPeriod, selectedQuarter, selectedYear, startDate, endDate, sellerModel, commissionPercentage]);

  const getPeriodLabel = () => {
    switch (selectedPeriod) {
      case "today": return "Today";
      case "week": return "This Week";
      case "month": return "This Month";
      case "quarter": return `Q${selectedQuarter} ${selectedYear}`;
      case "half-year": return "This Half Year";
      case "year": return `Year ${selectedYear}`;
      case "custom": return startDate && endDate ? `${formatDate(startDate)} - ${formatDate(endDate)}` : "Custom Range";
      default: return "This Month";
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <h1 className="text-4xl font-bold text-center text-gray-800 mb-10">
          Seller Analytics Dashboard
        </h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
          {Array(5).fill(null).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (error) return <p className="text-center text-red-500 mt-10">{error}</p>;

  return (
    <div className="container mx-auto p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 sm:mb-10 gap-4">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-800 text-center sm:text-left">
          Sales Analytics - {getPeriodLabel()}
        </h1>
        
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 items-stretch sm:items-center">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="border rounded-lg px-3 sm:px-4 py-2 text-sm bg-white shadow-sm w-full sm:w-auto"
          >
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="quarter">Quarterly</option>
            <option value="half-year">Half Yearly</option>
            <option value="year">Yearly</option>
            <option value="custom">Custom Range</option>
          </select>

          {selectedPeriod === "quarter" && (
            <>
              <select
                value={selectedQuarter}
                onChange={(e) => setSelectedQuarter(parseInt(e.target.value))}
                className="border rounded-lg px-3 sm:px-4 py-2 text-sm bg-white shadow-sm w-full sm:w-auto"
              >
                <option value={1}>Q1</option>
                <option value={2}>Q2</option>
                <option value={3}>Q3</option>
                <option value={4}>Q4</option>
              </select>
              <input
                type="number"
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                className="border rounded-lg px-3 sm:px-4 py-2 text-sm bg-white shadow-sm w-full sm:w-20"
                min="2020"
                max="2030"
              />
            </>
          )}

          {selectedPeriod === "year" && (
            <input
              type="number"
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              className="border rounded-lg px-3 sm:px-4 py-2 text-sm bg-white shadow-sm w-full sm:w-20"
              min="2020"
              max="2030"
            />
          )}

          {selectedPeriod === "custom" && (
            <>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="border rounded-lg px-3 sm:px-4 py-2 text-sm bg-white shadow-sm w-full sm:w-auto"
              />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="border rounded-lg px-3 sm:px-4 py-2 text-sm bg-white shadow-sm w-full sm:w-auto"
              />
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-10">
        <Card
          icon={<FaDollarSign />}
          title="Total Revenue"
          value={
            <span className="text-blue-600">
              ₹ <CountUp from={0} to={analytics?.totalRevenue || 0} duration={1.5} separator="," />
            </span>
          }
          color="text-blue-600"
        />
        {sellerModel === 'commission' && commissionPercentage !== null && (
          <>
            <Card
              icon={<FaDollarSign />}
              title={`Commission (${commissionPercentage}%)`}
              value={
                <span className="text-accent-orange-dark">
                  ₹ <CountUp from={0} to={totalCommission} duration={1.5} separator="," />
                </span>
              }
              color="text-accent-orange-dark"
            />
            <Card
              icon={<FaDollarSign />}
              title="Net Revenue"
              value={
                <span className="text-green-600">
                  ₹ <CountUp from={0} to={netRevenue} duration={1.5} separator="," />
                </span>
              }
              color="text-green-600"
            />
          </>
        )}
        <Card
          icon={<FaBox />}
          title="Total Orders"
          value={<CountUp from={0} to={analytics?.totalOrders || 0} duration={1.5} separator="," />}
          color="text-green-600"
        />
      </div>


      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-10">
        <Card
          icon={<FaTrophy />}
          title="Products Sold"
          value={<CountUp from={0} to={analytics?.totalProductsSold || 0} duration={1.5} separator="," />}
          color="text-yellow-600"
        />
        <Card
          icon={<FaChartLine />}
          title="Avg Order Value"
          value={
            <span className="text-red-600">
              ₹ <CountUp from={0} to={parseFloat((analytics?.averageOrderValue || 0).toFixed(2))} duration={1.5} separator="," />
            </span>
          }
          color="text-red-600"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-10">
        <div className="cursor-pointer" onClick={() => window.location.href = '/dashboard/seller/return'}>
          <Card
            icon={<FaUndo />}
            title="Total Returns"
            value={<CountUp from={0} to={analytics?.totalReturns || 0} duration={1.5} separator="," />}
            color="text-accent-orange-dark"
          />
        </div>
        <Card
          icon={<FaTimes />}
          title="Total Cancellations"
          value={<CountUp from={0} to={analytics?.totalCancellations || 0} duration={1.5} separator="," />}
          color="text-red-600"
        />
        <div className="cursor-pointer" onClick={() => window.location.href = '/dashboard/seller/return'}>
          <Card
            icon={<FaUndo />}
            title="Return Rate"
            value={
              <span className="text-accent-orange-dark">
                <CountUp from={0} to={parseFloat((analytics?.returnRate || 0).toFixed(1))} duration={1.5} />%
              </span>
            }
            color="text-accent-orange-dark"
          />
        </div>
        <Card
          icon={<FaTimes />}
          title="Cancellation Rate"
          value={
            <span className="text-red-600">
              <CountUp from={0} to={parseFloat((analytics?.cancellationRate || 0).toFixed(1))} duration={1.5} />%
            </span>
          }
          color="text-red-600"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-10">
        <Card
          icon={<FaSync />}
          title="Inventory Turnover"
          value={
            <span className="text-purple-600">
              <CountUp from={0} to={parseFloat((analytics?.inventoryTurnover || 0).toFixed(1))} duration={1.5} />x
            </span>
          }
          color="text-purple-600"
        />
        <Card
          icon={<FaPercent />}
          title="Avg Profit Margin"
          value={
            <span className="text-green-600">
              <CountUp from={0} to={parseFloat((analytics?.avgProfitMargin || 0).toFixed(1))} duration={1.5} />%
            </span>
          }
          color="text-green-600"
        />
        <Card
          icon={<FaStar />}
          title="Avg Rating"
          value={
            <span className="text-yellow-600">
              <CountUp from={0} to={parseFloat((analytics?.avgRating || 0).toFixed(1))} duration={1.5} /> ⭐
            </span>
          }
          color="text-yellow-600"
        />
        <Card
          icon={<FaTag />}
          title="Discount Impact"
          value={
            <span className="text-blue-600">
              <CountUp from={0} to={parseFloat((analytics?.discountImpact || 0).toFixed(1))} duration={1.5} />%
            </span>
          }
          color="text-blue-600"
        />
      </div>

      <div className="bg-white rounded-xl shadow-md border overflow-hidden mb-6 sm:mb-10">
        <div className="p-4 sm:p-6 border-b bg-gray-50">
          <h2 className="text-xl sm:text-2xl font-semibold text-gray-700 flex items-center gap-2">
            <FaTrophy className="text-yellow-500" />
            Top Products
          </h2>
        </div>
        <div className="p-4 sm:p-6">
          {analytics?.products?.length ? (
            <div className="space-y-4">
              {analytics.products.slice(0, 5).map((product, index) => (
                <div key={product.productId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    {product.image && (
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-12 h-12 object-cover rounded-lg border"
                      />
                    )}
                    <div>
                      <h3 className="font-medium text-gray-900">{product.name}</h3>
                      <p className="text-sm text-gray-500">{product.quantity} units sold</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-green-600">₹{product.revenue.toLocaleString()}</p>
                    <p className="text-xs text-gray-500">{product.orders} orders</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-gray-500 py-8">No product data available</p>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-md border overflow-hidden mb-6 sm:mb-10">
        <div className="p-4 sm:p-6 border-b bg-gray-50">
          <h2 className="text-xl sm:text-2xl font-semibold text-gray-700 flex items-center gap-2">
            <FaLayerGroup className="text-blue-500" />
            Revenue by Category
          </h2>
        </div>
        <div className="p-4 sm:p-6">
          {analytics?.categoryRevenue?.length ? (
            <div className="space-y-4">
              {analytics.categoryRevenue.slice(0, 5).map((cat, index) => (
                <div key={cat.category} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <h3 className="font-medium text-gray-900">{cat.category}</h3>
                    <p className="text-sm text-gray-500">{cat.orders} orders</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-green-600">₹{cat.revenue.toLocaleString()}</p>
                    <p className="text-xs text-gray-500">#{index + 1}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-gray-500 py-8">No category data available</p>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-md border overflow-hidden">
        <div className="p-4 sm:p-6 border-b bg-gray-50">
          <h2 className="text-xl sm:text-2xl font-semibold text-gray-700 flex items-center gap-2">
            <FaUsers className="text-green-500" />
            Top Customers
          </h2>
        </div>
        <div className="p-4 sm:p-6">
          {analytics?.topCustomers?.length ? (
            <div className="space-y-4">
              {analytics.topCustomers.map((customer, index) => (
                <div key={customer.email} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <h3 className="font-medium text-gray-900">{customer.name}</h3>
                    <p className="text-sm text-gray-500">{customer.email}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-blue-600">₹{customer.totalSpent.toLocaleString()}</p>
                    <p className="text-xs text-gray-500">{customer.totalOrders} orders</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-gray-500 py-8">No customer data available</p>
          )}
        </div>
      </div>
    </div>
  );
};

const Card = ({
  icon,
  title,
  value,
  color,
}: {
  icon: JSX.Element;
  title: string;
  value: React.ReactNode;
  color: string;
}) => (
  <div className="bg-white p-4 sm:p-6 rounded-xl shadow-md border border-gray-200 hover:shadow-lg transition duration-300">
    <div className="flex items-center mb-2 sm:mb-3 text-lg sm:text-xl font-semibold text-gray-700 gap-2 sm:gap-3">
      <span className={`text-xl sm:text-2xl ${color}`}>{icon}</span>
      <h2 className="text-sm sm:text-base">{title}</h2>
    </div>
    <p className={`text-2xl sm:text-3xl font-bold ${color}`}>{value}</p>
  </div>
);

export default SellerAnalyticsDashboard;