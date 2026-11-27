"use client";

import WithAuth from "@/lib/utils/withAuth";
import { useEffect, useState } from "react";
import Axios from "axios";
import {
  FaDollarSign,
  FaBox,
  FaChartLine,
  FaTrophy,
  FaTruck,
  FaShippingFast,
  FaHourglassHalf,
  FaCalendarDay,
  FaWallet,
  FaClock,
  FaCheckCircle,
  FaPercent,
} from "react-icons/fa";
import { useAppSelector } from "@/app/lib/redux/hook";
import { Bar } from "react-chartjs-2";
import {
  Chart,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from "chart.js";
import CountUp from "@/app/(commonLayout)/components/reactbit/CountUp/CountUp";
import { Skeleton } from "@heroui/react";
import SkeletonCard from "../../components/SkeletonCard";
import SellerAnalyticsDashboard from "./components/SellerAnalyticsDashboard";
import { formatDate } from "@/lib/utils/date";
Chart.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend);

const SellerAnalytics = () => {
  const auth = useAppSelector((state: { auth: any }) => state.auth);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [totalSales, setTotalSales] = useState(0);
  const [totalOrders, setTotalOrders] = useState(0);
  const [totalProductsSold, setTotalProductsSold] = useState(0);
  const [averageOrderValue, setAverageOrderValue] = useState(0);
  const [todayProductSold, setTodayProductSold] = useState(0);

  const [sellerModel, setSellerModel] = useState<'subscription' | 'commission'>('subscription');
  const [commissionPercentage, setCommissionPercentage] = useState<number | null>(null);
  const [totalCommission, setTotalCommission] = useState(0);
  const [netRevenue, setNetRevenue] = useState(0);
  const [hasUnreadCommissionNotification, setHasUnreadCommissionNotification] = useState(false);
  const [currentEffectiveRate, setCurrentEffectiveRate] = useState<number | null>(null);

  const getEffectiveCommissionRate = (sellerData: any, orderDate: Date) => {
    if (!sellerData.commissionHistory || sellerData.commissionHistory.length === 0) {
      return sellerData.commissionPercentage || 0;
    }

    const sortedHistory = [...sellerData.commissionHistory].sort(
      (a, b) => new Date(a.effectiveDate).getTime() - new Date(b.effectiveDate).getTime()
    );

    let effectiveRate = 0; 

    console.log(`Checking commission for order date: ${orderDate.toDateString()}`);
    console.log('Commission history:', sortedHistory.map(h => ({
      date: h.effectiveDate,
      rate: h.percentage
    })));

    for (const entry of sortedHistory) {
      const entryDate = new Date(entry.effectiveDate);
      const orderDateOnly = new Date(orderDate.getFullYear(), orderDate.getMonth(), orderDate.getDate());
      const entryDateOnly = new Date(entryDate.getFullYear(), entryDate.getMonth(), entryDate.getDate());

      console.log(`Comparing ${entryDateOnly.toDateString()} <= ${orderDateOnly.toDateString()}: ${entryDateOnly <= orderDateOnly}`);
      if (entryDateOnly <= orderDateOnly) {
        effectiveRate = entry.percentage;
        console.log(`Using rate ${entry.percentage}% from ${entryDateOnly.toDateString()}`);
      } else {
        console.log(`Breaking at ${entryDateOnly.toDateString()} (after order date)`);
        break;
      }
    }

    if (effectiveRate === 0 && sortedHistory.length > 0) {
      effectiveRate = sortedHistory[0].percentage;
      console.log(`No applicable rate found, using first rate: ${effectiveRate}%`);
    }

    console.log(`Final effective rate: ${effectiveRate}%`);
    return effectiveRate;
  };

  const [availableBalance, setAvailableBalance] = useState(0);
  const [pendingWithdrawals, setPendingWithdrawals] = useState(0);
  const [totalWithdrawn, setTotalWithdrawn] = useState(0);

  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [statusCount, setStatusCount] = useState({
    Processing: 0,
    Shipped: 0,
    Delivered: 0,
  });

  const [filter, setFilter] = useState("monthly");
  const [chartData, setChartData] = useState<any>({
    labels: [],
    datasets: [],
  });

  useEffect(() => {
    if (!auth?.isInitialized) return;
    if (!auth?.user) {
      setError("Please log in to view seller dashboard.");
      setLoading(false);
      return;
    }

    const fetchOrders = async () => {
      try {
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

          const today = new Date();
          const effectiveRateToday = getEffectiveCommissionRate(sellerData, today);
          setCurrentEffectiveRate(effectiveRateToday);

          console.log('Seller data:', sellerData);
          console.log('Commission history:', sellerData.commissionHistory);
          console.log(`Today's effective rate: ${effectiveRateToday}%`);
        } else if (profileResult.status === "rejected" && userEmail) {
          const err: any = profileResult.reason;
          if (err?.response?.status === 404) {
            console.log("Seller profile not found - using default settings");
          } else {
            console.error("Failed to fetch seller profile:", err);
          }
        }

        if (ordersResult.status === "rejected") {
          throw ordersResult.reason;
        }
        const response = ordersResult.value;

        if (!response.data || !response.data.data) {
          console.error('Invalid response structure:', response.data);
          setError('Invalid data received from server.');
          setLoading(false);
          return;
        }

        const allOrders = response.data.data || [];

        if (!userEmail) {
          setError("User email not found. Please log in again.");
          setLoading(false);
          return;
        }
        const today = new Date().toDateString();

        const relevantOrders = allOrders.filter((order: any) =>
          order?.items?.some((item: any) => item.sellerEmail === userEmail)
        );

        const sellerItems = relevantOrders.flatMap((order: any) =>
          (order?.items || [])
            .filter((item: any) => item.sellerEmail === userEmail)
            .map((item: any) => ({
              ...item,
              createdAt: order.createdAt,
              status: order.status,
              orderId: order.id,
            }))
        );

        setOrders(relevantOrders);

        let totalAmount = 0;
        let totalItemCount = 0;
        let todaySold = 0;
        let commissionAmount = 0;

        const returnedOrderIds = new Set();
        if (returnResult.status === "fulfilled") {
          const returns = returnResult.value.data?.data || [];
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

        const productMap: Record<string, number> = {};
        const statusMap: { Processing: number; Shipped: number; Delivered: number } = {
          Processing: 0,
          Shipped: 0,
          Delivered: 0,
        };

        const dailyMap: Record<string, number> = {};
        const weeklyMap: Record<string, number> = {};
        const monthlyMap: Record<string, number> = {};

        let validOrdersCount = 0;

        relevantOrders.forEach((order: any) => {
          const orderIdStr = (order._id || order.id || "").toString();
          const isReturned = returnedOrderIds.has(orderIdStr);
          const orderStatus = order.status || "";
          const pm = (order.paymentMethod || "").toLowerCase().trim();
          const adminPayStatus = (order.adminPaymentStatus || "").toLowerCase().trim();

          // Determine if this order should be counted for sales
          let shouldCount = false;
          if (isReturned || /cancel/i.test(orderStatus) || adminPayStatus === "refunded" || adminPayStatus === "failed") {
            shouldCount = false;
          } else if (pm === "cod") {
            // COD: Only delivered orders count as completed sales
            shouldCount = orderStatus === "Delivered";
          } else {
            // Online payments (HDFC SmartGateway, Online Payment, UPI, Cards, etc.)
            const isConfirmedOrActive =
              ["Confirmed", "Processing", "Shipped", "Picked Up", "Delivered", "Partially Fulfilled", "Partially Delivered"].includes(orderStatus);

            const hasPaymentProof =
              adminPayStatus === "received" ||
              adminPayStatus === "paidtoseller" ||
              adminPayStatus === "done" ||
              adminPayStatus === "paid" ||
              !!order.transactionId ||
              !!order.gatewayOrderId ||
              !!order.paymentDetails?.paymentId;

            shouldCount = isConfirmedOrActive || hasPaymentProof || (adminPayStatus !== "pending" && orderStatus !== "Pending");
          }

          const sellerItemsInOrder = (order.items || []).filter(
            (item: any) => item.sellerEmail?.toLowerCase().trim() === userEmail.toLowerCase().trim()
          );

          if (shouldCount && sellerItemsInOrder.length > 0) {
            validOrdersCount++;

            // If all items in this order belong to this seller, use grandTotal / totalPrice
            const allItemsCount = (order.items || []).length;
            const isSingleSellerOrder = sellerItemsInOrder.length === allItemsCount;

            const orderGrandTotal = Number(order.grandTotal ?? order.totalPrice ?? order.totalAmount ?? 0);
            const itemsSum = sellerItemsInOrder.reduce(
              (sum: number, item: any) => sum + Number(item.price || 0) * Number(item.quantity || 1),
              0
            );

            const orderEffectiveAmount = (isSingleSellerOrder && orderGrandTotal > 0)
              ? orderGrandTotal
              : itemsSum;

            totalAmount += orderEffectiveAmount;

            const orderDate = new Date(order.createdAt || order.orderDate || Date.now());

            if (currentSellerModel === "commission" && currentCommissionPercentage && sellerData) {
              const effectiveRate = getEffectiveCommissionRate(sellerData, orderDate);
              const commission = (orderEffectiveAmount * effectiveRate) / 100;
              commissionAmount += commission;
            }

            const orderDay = orderDate.toDateString();
            const month = orderDate.toLocaleString("default", {
              month: "short",
            });
            const week = formatDate(
              new Date(orderDate.setDate(orderDate.getDate() - orderDate.getDay()))
            );

            dailyMap[orderDay] = (dailyMap[orderDay] || 0) + orderEffectiveAmount;
            weeklyMap[week] = (weeklyMap[week] || 0) + orderEffectiveAmount;
            monthlyMap[month] = (monthlyMap[month] || 0) + orderEffectiveAmount;

            sellerItemsInOrder.forEach((item: any) => {
              const itemQty = Number(item.quantity || 1);
              totalItemCount += itemQty;
              const itemName = item.name || "Product";
              productMap[itemName] = (productMap[itemName] || 0) + itemQty;

              if (orderDay === today) {
                todaySold += itemQty;
              }
            });
          }

          if (sellerItemsInOrder.length > 0) {
            if (orderStatus === "Processing") statusMap.Processing++;
            else if (orderStatus === "Shipped") statusMap.Shipped++;
            else if (orderStatus === "Delivered") statusMap.Delivered++;
          }
        });

        const sortedProducts = Object.entries(productMap)
          .sort((a: any, b: any) => b[1] - a[1])
          .slice(0, 5);

        setTopProducts(sortedProducts);
        setStatusCount(statusMap);
        setTotalSales(Math.round(totalAmount));
        setTotalOrders(validOrdersCount || relevantOrders.filter((o: any) => !/cancel/i.test(o.status || "")).length);
        setTotalProductsSold(totalItemCount);
        setAverageOrderValue(
          validOrdersCount > 0 ? parseFloat((totalAmount / validOrdersCount).toFixed(2)) : 0
        );
        setTodayProductSold(todaySold);

        const netRev = Math.round(totalAmount - commissionAmount);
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

        const selectedMap =
          filter === "daily"
            ? dailyMap
            : filter === "weekly"
              ? weeklyMap
              : monthlyMap;

        const sortedKeys = Object.keys(selectedMap).sort(
          (a, b) => new Date(a).getTime() - new Date(b).getTime()
        );

        setChartData({
          labels: sortedKeys,
          datasets: [
            {
              label:
                filter === "daily"
                  ? "Daily Sales (₹)"
                  : filter === "weekly"
                    ? "Weekly Sales (₹)"
                    : "Monthly Sales (₹)",
              data: sortedKeys.map((k) => selectedMap[k]),
              backgroundColor: "#F97316",
            },
          ],
        });

        setLoading(false);
      } catch (err: any) {
        if (err.response?.status === 401) {
          setError("Session expired or unauthorized. Please refresh the page.");
        } else {
          setError("Failed to fetch orders. Please try again.");
        }
        setLoading(false);
      }
    };

    fetchOrders();
  }, [auth?.user?.email, filter, sellerModel, commissionPercentage]);

  const checkCommissionNotifications = async () => {
    try {
      const response = await Axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/notifications`,
        {
          withCredentials: true,
        }
      );

      if (response.data?.data?.notifications) {
        const notifications = response.data.data.notifications;
        const hasUnreadCommission = notifications.some(
          (notif: any) =>
            notif.type === 'commission_update' &&
            !notif.isRead
        );
        setHasUnreadCommissionNotification(hasUnreadCommission);
      }
    } catch (error) {
      console.error("Failed to check commission notifications:", error);
    }
  };

  useEffect(() => {
    checkCommissionNotifications();

    const handleNotificationRead = () => {
      checkCommissionNotifications();
    };

    const handleAllNotificationsRead = () => {
      checkCommissionNotifications();
    };

    window.addEventListener('notificationRead', handleNotificationRead);
    window.addEventListener('allNotificationsRead', handleAllNotificationsRead);

    return () => {
      window.removeEventListener('notificationRead', handleNotificationRead);
      window.removeEventListener('allNotificationsRead', handleAllNotificationsRead);
    };
  }, []);

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <h1 className="text-4xl font-bold text-center text-gray-800 mb-10">
          Seller Analytics Dashboard
        </h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
          {Array(5)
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
    <div className="container mx-auto p-6">
      <h1 className="text-4xl font-bold text-center text-gray-800 mb-10">
        Store Panel
      </h1>

      {sellerModel === 'commission' && currentEffectiveRate !== null && hasUnreadCommissionNotification && (
        <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-full">
                <FaPercent className="text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold text-blue-900">Commission Rate Active</h3>
                <p className="text-sm text-blue-700">
                  Your current commission rate is <span className="font-bold">{currentEffectiveRate}%</span>
                </p>
              </div>
            </div>
            <div className="text-blue-600 cursor-pointer">🔔</div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
        <Card
          icon={<FaDollarSign />}
          title="Total Sales"
          value={
            <span className="text-blue-600">
              ₹{" "}
              <CountUp from={0} to={totalSales} duration={1.5} separator="," />
            </span>
          }
          color="text-blue-600"
        />
        {sellerModel === 'commission' && currentEffectiveRate !== null && (
          <>
            <Card
              icon={<FaDollarSign />}
              title={`Commission (${currentEffectiveRate}%)`}
              value={
                <span className="text-accent-orange-dark">
                  ₹{" "}
                  <CountUp from={0} to={totalCommission} duration={1.5} separator="," />
                </span>
              }
              color="text-accent-orange-dark"
            />
            <Card
              icon={<FaDollarSign />}
              title="Net Revenue"
              value={
                <span className="text-green-600">
                  ₹{" "}
                  <CountUp from={0} to={netRevenue} duration={1.5} separator="," />
                </span>
              }
              color="text-green-600"
            />
          </>
        )}
        <Card
          icon={<FaBox />}
          title="Total Orders"
          value={
            <CountUp from={0} to={totalOrders} duration={1.5} separator="," />
          }
          color="text-green-600"
        />
        <Card
          icon={<FaTrophy />}
          title="Products Sold"
          value={
            <CountUp
              from={0}
              to={totalProductsSold}
              duration={1.5}
              separator=","
            />
          }
          color="text-yellow-600"
        />
        <Card
          icon={<FaChartLine />}
          title="Avg Order Value"
          value={
            <span className="text-red-600">
              ₹{" "}
              <CountUp
                from={0}
                to={parseFloat(averageOrderValue.toFixed(2))}
                duration={1.5}
                separator=","
              />
            </span>
          }
          color="text-red-600"
        />
        <Card
          icon={<FaCalendarDay />}
          title="Today's Sales"
          value={
            <>
              <CountUp
                from={0}
                to={todayProductSold}
                duration={1.5}
                separator=","
              />{" "}
              pcs
            </>
          }
          color="text-emerald-600"
        />
      </div>


      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-10 text-center">
        <Card
          icon={<FaHourglassHalf />}
          title="Processing"
          value={
            <span className="text-orange-500">
              <CountUp
                from={0}
                to={statusCount.Processing}
                duration={1.5}
                separator=","
              />
            </span>
          }
          color="text-orange-500"
        />
        <Card
          icon={<FaShippingFast />}
          title="Shipped"
          value={
            <span className="text-purple-500">
              <CountUp
                from={0}
                to={statusCount.Shipped}
                duration={1.5}
                separator=","
              />
            </span>
          }
          color="text-purple-500"
        />
        <Card
          icon={<FaTruck />}
          title="Delivered"
          value={
            <span className="text-green-500">
              <CountUp
                from={0}
                to={statusCount.Delivered}
                duration={1.5}
                separator=","
              />
            </span>
          }
          color="text-green-500"
        />
      </div>

      <div className="mt-10 bg-white p-6 rounded-xl shadow-md border">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-semibold text-gray-700">
            📈 Sales Performance ({filter})
          </h2>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="border rounded px-3 py-1 text-sm text-gray-600"
          >
            <option value="monthly">Monthly</option>
            <option value="weekly">Weekly</option>
            <option value="daily">Daily</option>
          </select>
        </div>
        {chartData.labels.length > 0 ? (
          <div style={{ height: 320 }}>
            <Bar
              data={chartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: { display: true, position: "top" },
                  tooltip: { enabled: true },
                },
                scales: {
                  y: { beginAtZero: true },
                },
              }}
            />
          </div>
        ) : (
          <p className="text-gray-500 text-center py-10">No sales data available yet.</p>
        )}
      </div>

      <div className="mt-10 bg-white p-6 rounded-xl shadow-md border">
        <h2 className="text-2xl font-semibold text-gray-700 mb-4">
          💰 Top Selling Products
        </h2>
        <ul className="space-y-2">
          {topProducts.map(([name, qty], i) => (
            <li
              key={i}
              className="flex justify-between border-b py-2 text-gray-700"
            >
              <span>{name}</span>
              <span>{qty} pcs</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-10 bg-white p-6 rounded-xl shadow-md border">
        <h2 className="text-2xl font-semibold text-gray-700 mb-4">
          📦 Recent Orders
        </h2>
        <div className="overflow-x-auto">
          <table className="table-auto w-full text-left">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-2">Order ID</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2">Total Items</th>
                <th className="px-4 py-2">Date</th>
              </tr>
            </thead>
            <tbody>
              {orders.slice(0, 5).map((order, i) => {
                const itemCount = (order?.items || []).reduce(
                  (acc: number, item: any) =>
                    item.sellerEmail === auth?.user?.email
                      ? acc + item.quantity
                      : acc,
                  0
                );
                return (
                  <tr key={i} className="border-t">
                    <td className="px-4 py-2">{order.id ? order.id.slice(-6) : 'N/A'}</td>
                    <td className="px-4 py-2">{order.status}</td>
                    <td className="px-4 py-2">{itemCount}</td>
                    <td className="px-4 py-2">
                      {formatDate(order.createdAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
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
  <div className="bg-white p-6 rounded-xl shadow-md border border-gray-200 hover:shadow-lg transition duration-300">
    <div className="flex items-center mb-3 text-xl font-semibold text-gray-700 gap-3">
      <span className={`text-2xl ${color}`}>{icon}</span>
      <h2>{title}</h2>
    </div>
    <p className={`text-3xl font-bold ${color}`}>{value}</p>
  </div>
);

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["seller"]}>
      <SellerAnalytics />
    </WithAuth>
  );
}
