"use client";

import WithAuth from "@/lib/utils/withAuth";
import { useEffect, useMemo, useState } from "react";
import Axios from "axios";
import {
  FaDollarSign,
  FaBox,
  FaChartLine,
  FaUsers,
  FaMoneyBillWave,
  FaChartBar,
  FaChartPie,
  FaChartArea,
  FaUndo,
} from "react-icons/fa";
import {
  getOrderFinancialSummary,
  isOrderFullyRefunded,
  isOrderPartiallyRefunded,
} from "./orders/orderFinancials";
import { useAppSelector } from "@/app/lib/redux/hook";
import { Bar, Line, Doughnut, Pie, PolarArea } from "react-chartjs-2";
import {
  Chart,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  RadialLinearScale,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import Loading from "@/app/components/ui/Loading";
import SkeletonCard from "../../components/SkeletonCard";
import Skeleton from "react-loading-skeleton";
import { formatDate } from "@/lib/utils/date";

Chart.register(
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  RadialLinearScale,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Filler
);

const PALETTE = [
  "#3B82F6", // Blue
  "#10B981", // Emerald
  "#F59E0B", // Amber
  "#8B5CF6", // Purple
  "#EC4899", // Pink
  "#06B6D4", // Cyan
  "#F97316", // Orange
  "#6366F1", // Indigo
  "#14B8A6", // Teal
  "#E11D48", // Rose
];

const AdminAnalytics = () => {
  const auth = useAppSelector((state: { auth: any }) => state.auth);
  const [orders, setOrders] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [totalAmountReceived, setTotalAmountReceived] = useState(0);
  const [totalSales, setTotalSales] = useState(0);
  const [totalOrders, setTotalOrders] = useState(0);
  const [totalProductsSold, setTotalProductsSold] = useState(0);
  const [totalCodOrders, setTotalCodOrders] = useState(0);
  const [uniqueSellers, setUniqueSellers] = useState(0);
  const [totalUsers, setTotalUsers] = useState(0); 
  const [totalsellers, setTotalsellers] = useState(0); 
  const [totalRefunds, setTotalRefunds] = useState(0);
  const [totalRefundOrders, setTotalRefundOrders] = useState(0);
  const [sellerSalesMap, setSellerSalesMap] = useState<any>({});
  const [sellerStatusMap, setSellerStatusMap] = useState<any>({});
  const [categories, setCategories] = useState<any[]>([]);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [newCategory, setNewCategory] = useState({ name: "", slug: "", bannerImage: "" });

  const [chartData, setChartData] = useState<any>({
    labels: [],
    datasets: [],
  });

  const [trendGranularity, setTrendGranularity] = useState<"daily" | "monthly" | "yearly">("daily");
  const [trendSeller, setTrendSeller] = useState<string>("all");

  const [currentPage, setCurrentPage] = useState(1);
  const [usersPerPage] = useState(10); 

  // Check if an order has received payment
  const isOrderPaymentReceived = (order: any): boolean => {
    if (!order) return false;
    const status = (order.adminPaymentStatus || "").toLowerCase();
    const pm = (order.paymentMethod || "").toLowerCase();

    // Failed, fully refunded, or canceled orders are never counted as received revenue
    if (status === "failed" || status === "payment_failed" || isOrderFullyRefunded(order)) {
      return false;
    }
    if (order.status === "Canceled" && !isOrderPartiallyRefunded(order)) {
      return false;
    }

    // Explicitly marked received or paid to seller
    if (status === "received" || status === "paidtoseller" || status === "paid") {
      return true;
    }

    // Online payment gateways with valid transaction ID or received/completed status
    if (
      ["hdfc", "online", "online payment", "juspay", "cards", "upi", "card", "netbanking", "wallet"].some((m) =>
        pm.includes(m)
      ) &&
      (!!order.transactionId || status === "received" || status === "paidtoseller" || status === "paid")
    ) {
      return true;
    }

    // Cash on Delivery (COD) collected upon Delivery or marked received
    if (
      (pm === "cod" || pm.includes("cash")) &&
      (order.status === "Delivered" || status === "received" || status === "paidtoseller" || status === "paid")
    ) {
      return true;
    }

    return false;
  };

  useEffect(() => {
    if (!auth?.isInitialized) return;
    if (!auth?.user || auth?.user?.role !== "admin") {
      setError("No admin permissions. Please log in.");
      setLoading(false);
      return;
    }

    const fetchOrdersAndUsers = async () => {
      try {
        const [ordersResponse, usersResponse, categoriesData] = await Promise.all([
          Axios.get(`${process.env.NEXT_PUBLIC_API_URL}/checkout`, {
            withCredentials: true,
          }),
          Axios.get(`${process.env.NEXT_PUBLIC_API_URL}/users?all=true`, {
            withCredentials: true,
          }),
          fetch(`${process.env.NEXT_PUBLIC_API_URL}/category`).then((r) => r.json()),
        ]);

        const allOrders = ordersResponse.data.data || [];
        const allUsers = usersResponse.data.data || [];

        const sellerMap: any = {};
        const sellerStatus: any = {}; 
        let totalAmount = 0;
        let totalReceived = 0;
        let totalRefundAmount = 0;
        let refundOrdersCount = 0;
        let totalItemCount = 0;
        const totalUniqueSellers = new Set<string>();

        const sellerEmails = new Set<string>();

        allOrders.forEach((order: any) => {
          const fin = getOrderFinancialSummary(order);
          const isReceived = isOrderPaymentReceived(order);
          const orderId = String(order._id || order.id);
          const st = (order.status || "").toLowerCase();
          const orderNetTotal = fin.netFinalAmount;

          const status = (order.adminPaymentStatus || "").toLowerCase();
          const pm = (order.paymentMethod || "").toLowerCase();
          const isCod = pm === "cod" || pm.includes("cash");
          const isOnline = ["hdfc", "online", "online payment", "juspay", "cards", "upi", "card", "netbanking", "wallet"].some((m) => pm.includes(m));

          const wasPaymentReceived =
            status === "received" ||
            status === "paidtoseller" ||
            status === "paid" ||
            status === "refunded" ||
            status === "partially_refunded" ||
            fin.hasRefund ||
            (isOnline && !!order.transactionId && status !== "failed" && status !== "payment_failed") ||
            (isCod && (order.status === "Delivered" || status === "received" || status === "paid"));

          if (wasPaymentReceived) {
            totalReceived += fin.grossTotal;
          }

          if (isReceived) {
            totalAmount += orderNetTotal;
          }

          if (fin.hasRefund) {
            totalRefundAmount += fin.refundAmount;
            refundOrdersCount++;
          }

          const orderItems = order.items || [];
          const orderItemsSum = orderItems.reduce(
            (sum: number, it: any) => sum + (it.price || 0) * (it.quantity || 1),
            0
          );

          orderItems.forEach((item: any) => {
            const sellerEmail = (item.sellerEmail || "platform").toLowerCase().trim();
            const sellerName = item.sellerName || sellerEmail;
            sellerEmails.add(sellerEmail); 
            if (item.sellerEmail) {
              totalUniqueSellers.add(item.sellerEmail);
            }

            const sellerKey = sellerEmail;
            const itemVal = (item.price || 0) * (item.quantity || 1);
            const itemQty = item.quantity || 1;
            const itemProportionalGrandTotal =
              orderItemsSum > 0 ? (itemVal / orderItemsSum) * orderNetTotal : itemVal;

            const pm = (order.paymentMethod || "").toLowerCase();
            const isCod = pm === "cod" || pm.includes("cash");

            if (!sellerStatus[sellerKey]) {
              sellerStatus[sellerKey] = {
                sellerName: sellerName,
                sellerEmail: sellerEmail,
                totalSales: 0,
                baseProductSales: 0,
                productsSoldQty: 0,
                paidOrdersSet: new Set<string>(),
                codOrdersSet: new Set<string>(),
                deliveredOrdersSet: new Set<string>(),
                deliveredItems: 0,
                shippedOrdersSet: new Set<string>(),
                shippedItems: 0,
                processingOrdersSet: new Set<string>(),
                processingItems: 0,
                pendingOrdersSet: new Set<string>(),
                pendingItems: 0,
              };
            }

            if (item.sellerName && item.sellerName !== sellerEmail) {
              sellerStatus[sellerKey].sellerName = item.sellerName;
            }

            if (isCod) {
              sellerStatus[sellerKey].codOrdersSet.add(orderId);
            }

            if (isReceived) {
              totalItemCount += itemQty;
              if (!sellerMap[sellerKey]) sellerMap[sellerKey] = 0;
              sellerMap[sellerKey] += itemProportionalGrandTotal;

              sellerStatus[sellerKey].totalSales += itemProportionalGrandTotal;
              sellerStatus[sellerKey].baseProductSales += itemVal;
              sellerStatus[sellerKey].productsSoldQty += itemQty;
              sellerStatus[sellerKey].paidOrdersSet.add(orderId);
            }

            if (st === "delivered" || st === "partially delivered") {
              sellerStatus[sellerKey].deliveredItems += itemQty;
              sellerStatus[sellerKey].deliveredOrdersSet.add(orderId);
            } else if (st === "processing" || st === "partially fulfilled") {
              sellerStatus[sellerKey].processingItems += itemQty;
              sellerStatus[sellerKey].processingOrdersSet.add(orderId);
            } else if (st === "shipped" || st === "picked up") {
              sellerStatus[sellerKey].shippedItems += itemQty;
              sellerStatus[sellerKey].shippedOrdersSet.add(orderId);
            } else if (st === "pending" || st === "confirmed") {
              sellerStatus[sellerKey].pendingItems += itemQty;
              sellerStatus[sellerKey].pendingOrdersSet.add(orderId);
            }
          });
        });

        setTotalUsers(allUsers.length);

        const sellers = allUsers.filter(
          (user: { role: string }) => user.role === "seller"
        );
        setTotalsellers(sellers.length);

        const paidOrdersTotalCount = allOrders.filter(isOrderPaymentReceived).length;
        const codOrdersTotalCount = allOrders.filter((o: any) => {
          const pm = (o.paymentMethod || "").toLowerCase();
          return pm === "cod" || pm.includes("cash");
        }).length;

        setOrders(allOrders);
        setUsers(allUsers);
        setTotalAmountReceived(totalReceived);
        setTotalSales(totalAmount);
        setTotalRefunds(totalRefundAmount);
        setTotalRefundOrders(refundOrdersCount);
        setTotalOrders(allOrders.length);
        setTotalProductsSold(paidOrdersTotalCount);
        setTotalCodOrders(codOrdersTotalCount);
        setUniqueSellers(totalUniqueSellers.size);
        setSellerSalesMap(sellerMap);
        setSellerStatusMap(sellerStatus);
        
        setCategories(categoriesData.data || []);

        const sellerLabels = Object.keys(sellerMap);
        const sellerData = Object.values(sellerMap);

        setChartData({
          labels: sellerLabels,
          datasets: [
            {
              label: "Sales by Seller (₹)",
              data: sellerData,
              backgroundColor: "#F97316",
            },
          ],
        });
        setLoading(false);
      } catch (err: any) {
        console.error("Error fetching data:", err);
        setError(`Failed to fetch data: ${err.response?.data?.message || err.message || 'Unknown error'}`);
        setLoading(false);
      }
    };

    if (auth?.user?.role === "admin") {
      fetchOrdersAndUsers();
    } else {
      setError("You are not authorized to view this page.");
    }
  }, [auth?.user?.role]);

  const shouldCountOrder = (order: any) => {
    return isOrderPaymentReceived(order);
  };

  const trendSellerOptions = useMemo(() => {
    const map = new Map<string, string>();
    orders.forEach((order: any) => {
      (order.items || []).forEach((item: any) => {
        if (item.sellerEmail && !map.has(item.sellerEmail)) {
          map.set(item.sellerEmail, item.sellerName || item.sellerEmail);
        }
      });
    });
    return Array.from(map.entries()).map(([email, name]) => ({ email, name }));
  }, [orders]);

  const sellerChartData = useMemo(() => {
    const sellerLabels = Object.keys(sellerSalesMap);
    const sellerData = Object.values(sellerSalesMap) as number[];
    const backgroundColors = sellerLabels.map((_, i) => PALETTE[i % PALETTE.length]);

    return {
      labels: sellerLabels.map((email) => {
        const s = sellerStatusMap[email];
        return s && s.sellerName ? s.sellerName : email;
      }),
      datasets: [
        {
          label: "Sales (₹)",
          data: sellerData,
          backgroundColor: backgroundColors,
          borderColor: backgroundColors,
          borderWidth: 1,
        },
      ],
    };
  }, [sellerSalesMap, sellerStatusMap]);

  const trendChartData = useMemo(() => {
    const buckets: Record<string, { label: string; amount: number }> = {};

    orders.forEach((order: any) => {
      if (!shouldCountOrder(order)) return;
      const orderDate = new Date(order.createdAt);
      if (Number.isNaN(orderDate.getTime())) return;

      const fin = getOrderFinancialSummary(order);
      const orderNetTotal = fin.netFinalAmount;
      const orderItems = order.items || [];
      const orderItemsSum = orderItems.reduce(
        (sum: number, it: any) => sum + (it.price || 0) * (it.quantity || 1),
        0
      );

      orderItems.forEach((item: any) => {
        const sellerEmail = (item.sellerEmail || "platform").toLowerCase().trim();
        if (trendSeller !== "all" && sellerEmail !== trendSeller) return;

        let key: string;
        let label: string;
        if (trendGranularity === "daily") {
          key = orderDate.toISOString().slice(0, 10);
          label = formatDate(orderDate);
        } else if (trendGranularity === "yearly") {
          key = String(orderDate.getFullYear());
          label = key;
        } else {
          key = `${orderDate.getFullYear()}-${String(orderDate.getMonth() + 1).padStart(2, "0")}`;
          label = orderDate.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
        }

        const itemVal = (item.price || 0) * (item.quantity || 1);
        const itemProp =
          orderItemsSum > 0 ? (itemVal / orderItemsSum) * orderNetTotal : itemVal;

        if (!buckets[key]) buckets[key] = { label, amount: 0 };
        buckets[key].amount += itemProp;
      });
    });

    const sortedKeys = Object.keys(buckets).sort();
    return {
      labels: sortedKeys.map((k) => buckets[k].label),
      datasets: [
        {
          label: `Sales (₹) — ${trendGranularity}`,
          data: sortedKeys.map((k) => buckets[k].amount),
          backgroundColor: "rgba(249, 115, 22, 0.25)",
          borderColor: "#F97316",
          borderWidth: 2.5,
          fill: true,
          tension: 0.35,
          pointBackgroundColor: "#F97316",
          pointBorderColor: "#ffffff",
          pointBorderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
        },
      ],
    };
  }, [orders, trendGranularity, trendSeller]);

  const orderStatusChartData = useMemo(() => {
    let delivered = 0;
    let shipped = 0;
    let processing = 0;
    let pending = 0;
    let canceled = 0;

    orders.forEach((o: any) => {
      const st = (o.status || "").toLowerCase();
      if (st === "delivered" || st === "partially delivered") delivered++;
      else if (st === "shipped" || st === "picked up") shipped++;
      else if (st === "processing" || st === "partially fulfilled") processing++;
      else if (st === "canceled" || st === "cancelled") canceled++;
      else pending++;
    });

    return {
      labels: [
        "Delivered",
        "Shipped / In Transit",
        "Processing",
        "Pending / Confirmed",
        "Canceled",
      ],
      datasets: [
        {
          label: "Orders Count",
          data: [delivered, shipped, processing, pending, canceled],
          backgroundColor: ["#10B981", "#8B5CF6", "#3B82F6", "#F59E0B", "#EF4444"],
          borderColor: ["#10B981", "#8B5CF6", "#3B82F6", "#F59E0B", "#EF4444"],
          borderWidth: 1,
        },
      ],
    };
  }, [orders]);

  const paymentChartData = useMemo(() => {
    let onlinePaid = 0;
    let codCount = 0;
    let pendingCount = 0;

    orders.forEach((o: any) => {
      const pm = (o.paymentMethod || "").toLowerCase();
      const isReceived = isOrderPaymentReceived(o);
      if (pm === "cod" || pm.includes("cash")) {
        codCount++;
      } else if (isReceived) {
        onlinePaid++;
      } else {
        pendingCount++;
      }
    });

    return {
      labels: ["Online Paid", "COD (Cash on Delivery)", "Pending / Unpaid"],
      datasets: [
        {
          label: "Orders Count",
          data: [onlinePaid, codCount, pendingCount],
          backgroundColor: ["#059669", "#6366F1", "#F59E0B"],
          borderColor: ["#059669", "#6366F1", "#F59E0B"],
          borderWidth: 1,
        },
      ],
    };
  }, [orders]);

  if (loading) {
    return (
      <div className="w-full p-4 sm:p-6">
        <h1 className="text-3xl sm:text-4xl font-bold text-center text-gray-800 mb-8 sm:mb-10">
          Admin Analytics Dashboard
        </h1>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
          {Array(5)
            .fill(null)
            .map((_, i) => (
              <SkeletonCard key={i} />
            ))}
        </div>

        <div className="mt-10 bg-white p-6 rounded-xl shadow-md border">
          <div className="mb-4">
            <Skeleton style={{ height: 32, width: 200 }} />
          </div>
          <Skeleton style={{ height: 200 }} />
        </div>

        <div className="mt-10 bg-white p-6 rounded-xl shadow-md border">
          <div className="mb-4">
            <Skeleton style={{ height: 32, width: 250 }} />
          </div>
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} style={{ height: 24 }} className="mb-2" />
          ))}
        </div>

        <div className="mt-10 bg-white p-6 rounded-xl shadow-md border">
          <div className="mb-4">
            <Skeleton style={{ height: 32, width: 250 }} />
          </div>
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} style={{ height: 24 }} className="mb-2" />
          ))}
        </div>
      </div>
    );
  }
  if (error) return <p className="text-center text-red-500 mt-10">{error}</p>;

  const indexOfLastUser = currentPage * usersPerPage;
  const indexOfFirstUser = indexOfLastUser - usersPerPage;
  const currentUsers = users.slice(indexOfFirstUser, indexOfLastUser);

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategory.name || !newCategory.slug) {
      alert("Name and slug are required");
      return;
    }

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/category`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newCategory)
      });
      
      if (response.ok) {
        alert("Category created successfully!");
        setNewCategory({ name: "", slug: "", bannerImage: "" });
        setShowCategoryForm(false);
        const categoriesResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/category`);
        const categoriesData = await categoriesResponse.json();
        setCategories(categoriesData.data || []);
      }
    } catch (error) {
      alert("Failed to create category");
    }
  };

  const deleteCategory = async (categoryId: string) => {
    if (!confirm("Are you sure you want to delete this category?")) return;
    
    try {
      await fetch(`${process.env.NEXT_PUBLIC_API_URL}/category/${categoryId}`, {
        method: "DELETE",
        credentials: "include",
      });
      alert("Category deleted successfully!");
      const categoriesResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/category`);
      const categoriesData = await categoriesResponse.json();
      setCategories(categoriesData.data || []);
    } catch (error) {
      alert("Failed to delete category");
    }
  };

  const generateSlug = (name: string) => {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  };

  return (
    <div className="w-full p-4 sm:p-6">
      <h1 className="text-3xl sm:text-4xl font-bold text-center text-gray-800 mb-8 sm:mb-10">
        Admin Analytics Dashboard
      </h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card
          icon={<FaMoneyBillWave />}
          title="Total Amount Received"
          value={`₹ ${Math.round(totalAmountReceived).toLocaleString("en-IN")}`}
          color="text-emerald-600"
          subtext="Gross payments collected"
        />
        <Card
          icon={<FaUndo />}
          title="Total Refunded"
          value={`₹ ${Math.round(totalRefunds).toLocaleString("en-IN")}`}
          color="text-purple-600"
          subtext={`${totalRefundOrders} orders refunded`}
        />
        <Card
          icon={<FaDollarSign />}
          title="Total Net Sales"
          value={`₹ ${Math.round(totalSales).toLocaleString("en-IN")}`}
          color="text-blue-600"
          subtext="Net retained revenue"
        />
        <Card
          icon={<FaChartLine />}
          title="Paid Orders"
          value={totalProductsSold.toString()}
          color="text-teal-600"
          subtext="Verified payment orders"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-6">
        <Card
          icon={<FaBox />}
          title="Total Orders"
          value={totalOrders.toString()}
          color="text-gray-700"
        />
        <Card
          icon={<FaMoneyBillWave />}
          title="COD Orders"
          value={totalCodOrders.toString()}
          color="text-indigo-600"
        />
        <Card
          icon={<FaUsers />}
          title="Total Users"
          value={totalUsers.toString()}
          color="text-red-600"
        />
        <Card
          icon={<FaUsers />}
          title="Total Sellers"
          value={totalsellers.toString()}
          color="text-amber-600"
        />
      </div>

      {/* Charts Grid: Row 1 - Sales Trend (Area) & Revenue by Seller (Pie) */}
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Sales Trend Timeline (Area Chart) */}
        <div className="bg-white p-5 sm:p-6 rounded-xl shadow-md border flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <div>
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                  📊 Sales Trend Timeline
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Platform revenue trajectory across days, months, or years (Area Chart)
                </p>
              </div>

              {/* Filter controls */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                  <span>View:</span>
                  <select
                    value={trendGranularity}
                    onChange={(e) => setTrendGranularity(e.target.value as "daily" | "monthly" | "yearly")}
                    className="border rounded-md px-2.5 py-1 text-xs text-gray-700 bg-white font-medium focus:ring-1 focus:ring-orange-500"
                  >
                    <option value="daily">Daily</option>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                  <span>Seller:</span>
                  <select
                    value={trendSeller}
                    onChange={(e) => setTrendSeller(e.target.value)}
                    className="border rounded-md px-2.5 py-1 text-xs text-gray-700 bg-white font-medium focus:ring-1 focus:ring-orange-500 max-w-[170px] truncate"
                  >
                    <option value="all">All Sellers</option>
                    {trendSellerOptions.map((s) => (
                      <option key={s.email} value={s.email}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="border-b border-gray-100 mb-4" />
          </div>

          <div className="relative min-h-[300px] flex items-center justify-center">
            {trendChartData.labels && trendChartData.labels.length > 0 ? (
              <div className="w-full h-[300px]">
                <Line
                  data={trendChartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: { display: false },
                      tooltip: {
                        callbacks: {
                          label: (ctx: any) => ` Sales: ₹${Math.round(ctx.raw || 0).toLocaleString("en-IN")}`,
                        },
                      },
                    },
                    scales: {
                      y: {
                        beginAtZero: true,
                        ticks: {
                          callback: (v: any) => `₹${Number(v).toLocaleString("en-IN")}`,
                        },
                      },
                    },
                  }}
                />
              </div>
            ) : (
              <p className="text-gray-400 text-sm text-center py-12">No sales data available for this timeline filter.</p>
            )}
          </div>
        </div>

        {/* Chart 2: Revenue by Seller (Pie Chart) */}
        <div className="bg-white p-5 sm:p-6 rounded-xl shadow-md border flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <div>
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                  📈 Revenue by Seller
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Comparative contribution and sales market share (Pie Chart)
                </p>
              </div>
            </div>
            <div className="text-xs text-gray-500 mb-4 pb-3 border-b border-gray-100 flex items-center justify-between">
              <span>Total Active Sellers: <strong className="text-gray-800">{uniqueSellers}</strong></span>
              <span>Total Received Revenue: <strong className="text-emerald-600">₹{Math.round(totalSales).toLocaleString("en-IN")}</strong></span>
            </div>
          </div>

          <div className="relative min-h-[300px] flex items-center justify-center">
            {sellerChartData.labels && sellerChartData.labels.length > 0 ? (
              <div className="w-full h-[300px]">
                <Pie
                  data={sellerChartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: { display: true, position: "bottom" },
                      tooltip: {
                        callbacks: {
                          label: (ctx: any) => ` ${ctx.label}: ₹${Math.round(ctx.raw || 0).toLocaleString("en-IN")}`,
                        },
                      },
                    },
                  }}
                />
              </div>
            ) : (
              <p className="text-gray-400 text-sm text-center py-12">No seller revenue data available yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Charts Grid: Row 2 - Order Fulfillment (Doughnut) & Payment Methods (Bar) */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 3: Order Fulfillment Breakdown (Doughnut Chart) */}
        <div className="bg-white p-5 sm:p-6 rounded-xl shadow-md border flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <div>
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                  📦 Order Fulfillment Breakdown
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Live status distribution of all customer orders (Doughnut Chart)
                </p>
              </div>
            </div>
            <div className="text-xs text-gray-500 mb-4 pb-3 border-b border-gray-100">
              Total Tracked Orders: <strong className="text-gray-800">{orders.length}</strong>
            </div>
          </div>

          <div className="relative min-h-[280px] flex items-center justify-center">
            {orders.length > 0 ? (
              <div className="w-full h-[280px]">
                <Doughnut
                  data={orderStatusChartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: { display: true, position: "bottom" },
                      tooltip: {
                        callbacks: {
                          label: (ctx: any) => ` ${ctx.label}: ${ctx.raw} orders`,
                        },
                      },
                    },
                  }}
                />
              </div>
            ) : (
              <p className="text-gray-400 text-sm text-center py-12">No orders recorded yet.</p>
            )}
          </div>
        </div>

        {/* Chart 4: Payment Methods Breakdown (Bar Chart) */}
        <div className="bg-white p-5 sm:p-6 rounded-xl shadow-md border flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <div>
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                  💳 Payment Methods Breakdown
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Online Gateway payments vs Cash on Delivery (COD) (Bar Chart)
                </p>
              </div>
            </div>
            <div className="text-xs text-gray-500 mb-4 pb-3 border-b border-gray-100 flex items-center justify-between">
              <span>Paid Orders: <strong className="text-emerald-600">{totalProductsSold}</strong></span>
              <span>COD Orders: <strong className="text-indigo-600">{totalCodOrders}</strong></span>
            </div>
          </div>

          <div className="relative min-h-[280px] flex items-center justify-center">
            {orders.length > 0 ? (
              <div className="w-full h-[280px]">
                <Bar
                  data={paymentChartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: { display: false },
                      tooltip: {
                        callbacks: {
                          label: (ctx: any) => ` ${ctx.label}: ${ctx.raw} orders`,
                        },
                      },
                    },
                    scales: {
                      y: {
                        beginAtZero: true,
                        ticks: { precision: 0 },
                      },
                    },
                  }}
                />
              </div>
            ) : (
              <p className="text-gray-400 text-sm text-center py-12">No payment data recorded yet.</p>
            )}
          </div>
        </div>
      </div>

      <div className="mt-10 bg-white p-6 rounded-xl shadow-md border">
        <h2 className="text-2xl font-semibold text-gray-700 mb-4">
          👤 seller Information
        </h2>
        <div className="overflow-x-auto">
          <table className="table-auto w-full text-left">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Email</th>
                <th className="px-4 py-2">Phone</th>
                <th className="px-4 py-2">Address</th>
              </tr>
            </thead>
            <tbody>
              {currentUsers
                .filter((user) => user.role === "seller") 
                .map((user, index) => (
                  <tr key={index} className="border-t">
                    <td className="px-4 py-2">{user.name}</td>
                    <td className="px-4 py-2">{user.email}</td>
                    <td className="px-4 py-2">{user.phone}</td>
                    <td className="px-4 py-2">{user.address}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <div className="flex justify-center mt-4">
          <button
            onClick={() => paginate(currentPage - 1)}
            disabled={currentPage === 1}
            className="px-4 py-2 bg-gray-300 text-gray-800 rounded-md mr-2"
          >
            Previous
          </button>
          <button
            onClick={() => paginate(currentPage + 1)}
            disabled={indexOfLastUser >= users.length}
            className="px-4 py-2 bg-gray-300 text-gray-800 rounded-md"
          >
            Next
          </button>
        </div>
      </div>
      <div className="mt-10 bg-white p-6 rounded-xl shadow-md border">
        <h2 className="text-2xl font-semibold text-gray-700 mb-4">
          👤 Users Information
        </h2>
        <div className="overflow-x-auto">
          <table className="table-auto w-full text-left">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Email</th>
                <th className="px-4 py-2">Phone</th>
                <th className="px-4 py-2">Address</th>
              </tr>
            </thead>
            <tbody>
              {currentUsers
                .filter((user) => user.role === "user") 
                .map((user, index) => (
                  <tr key={index} className="border-t">
                    <td className="px-4 py-2">{user.name}</td>
                    <td className="px-4 py-2">{user.email}</td>
                    <td className="px-4 py-2">{user.phone}</td>
                    <td className="px-4 py-2">{user.address}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <div className="flex justify-center mt-4">
          <button
            onClick={() => paginate(currentPage - 1)}
            disabled={currentPage === 1}
            className="px-4 py-2 bg-gray-300 text-gray-800 rounded-md mr-2"
          >
            Previous
          </button>
          <button
            onClick={() => paginate(currentPage + 1)}
            disabled={indexOfLastUser >= users.length}
            className="px-4 py-2 bg-gray-300 text-gray-800 rounded-md"
          >
            Next
          </button>
        </div>
      </div>

      <div className="mt-10 bg-white p-6 rounded-xl shadow-md border">
        <h2 className="text-2xl font-semibold text-gray-700 mb-4">
          📦 Product Status by Seller
        </h2>
        <div className="overflow-x-auto">
          <table className="table-auto w-full text-left text-sm">
            <thead className="bg-gray-100 text-gray-700 uppercase text-xs">
              <tr>
                <th className="px-4 py-3">Seller</th>
                <th className="px-4 py-3">Total Sales (₹)</th>
                <th className="px-4 py-3 text-center">Paid Orders</th>
                <th className="px-4 py-3 text-center">COD Orders</th>
                <th className="px-4 py-3 text-center">Delivered</th>
                <th className="px-4 py-3 text-center">Shipped</th>
                <th className="px-4 py-3 text-center">Processing</th>
                <th className="px-4 py-3 text-center">Pending</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {Object.keys(sellerStatusMap).length > 0 ? (
                Object.keys(sellerStatusMap).map((sellerEmail, index) => {
                  const status = sellerStatusMap[sellerEmail] || {};
                  const sales = status.totalSales || 0;
                  const qty = status.productsSoldQty || 0;
                  const paidOrdersCount = status.paidOrdersSet?.size || 0;
                  const codOrdersCount = status.codOrdersSet?.size || 0;
                  const deliveredOrdersCount = status.deliveredOrdersSet?.size || 0;
                  const deliveredItems = status.deliveredItems || 0;
                  const shippedOrdersCount = status.shippedOrdersSet?.size || 0;
                  const shippedItems = status.shippedItems || 0;
                  const processingOrdersCount = status.processingOrdersSet?.size || 0;
                  const processingItems = status.processingItems || 0;
                  const pendingOrdersCount = status.pendingOrdersSet?.size || 0;
                  const pendingItems = status.pendingItems || 0;

                  return (
                    <tr key={index} className="hover:bg-gray-50/80 transition-colors">
                      <td className="px-4 py-3 font-medium text-gray-900">
                        <div>{status.sellerName || sellerEmail}</div>
                        {status.sellerEmail && status.sellerName !== status.sellerEmail && (
                          <div className="text-[11px] text-gray-400 font-normal">{status.sellerEmail}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold text-emerald-600">
                        ₹{Math.round(sales).toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3 text-center text-gray-700 font-semibold">
                        {paidOrdersCount}
                      </td>
                      <td className="px-4 py-3 text-center text-indigo-600 font-semibold">
                        {codOrdersCount}
                      </td>
                      <td className="px-4 py-3 text-center text-green-600 font-semibold">
                        {deliveredOrdersCount}
                      </td>
                      <td className="px-4 py-3 text-center text-purple-600 font-semibold">
                        {shippedOrdersCount}
                      </td>
                      <td className="px-4 py-3 text-center text-blue-600 font-semibold">
                        {processingOrdersCount}
                      </td>
                      <td className="px-4 py-3 text-center text-amber-600 font-semibold">
                        {pendingOrdersCount}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-gray-400">
                    No seller status records found.
                  </td>
                </tr>
              )}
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
  subtext,
}: {
  icon: JSX.Element;
  title: string;
  value: string;
  color: string;
  subtext?: string;
}) => (
  <div className="bg-white p-6 rounded-xl shadow-md border border-gray-200 hover:shadow-lg transition duration-300">
    <div className="flex items-center mb-3 text-xl font-semibold text-gray-700 gap-3">
      <span className={`text-2xl ${color}`}>{icon}</span>
      <h2>{title}</h2>
    </div>
    <p className={`text-3xl font-bold ${color}`}>{value}</p>
    {subtext && <p className="text-xs text-gray-500 mt-1 font-medium">{subtext}</p>}
  </div>
);

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <AdminAnalytics />
    </WithAuth>
  );
}
