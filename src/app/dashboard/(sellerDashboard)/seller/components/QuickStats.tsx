"use client";

import { useEffect, useState } from "react";
import Axios from "axios";
import { FaDollarSign, FaBox, FaTrophy, FaCalendarDay } from "react-icons/fa";
import CountUp from "@/app/(commonLayout)/components/reactbit/CountUp/CountUp";

interface QuickStatsData {
  totalRevenue: number;
  totalOrders: number;
  totalProductsSold: number;
  todayRevenue: number;
}

const QuickStats = () => {
  const [stats, setStats] = useState<QuickStatsData>({
    totalRevenue: 0,
    totalOrders: 0,
    totalProductsSold: 0,
    todayRevenue: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchQuickStats = async () => {
      try {
        const [todayResponse, allTimeResponse] = await Promise.all([
          Axios.get(
            `${process.env.NEXT_PUBLIC_API_URL}/analytics/seller-analytics?period=today`,
            { withCredentials: true }
          ),
          Axios.get(
            `${process.env.NEXT_PUBLIC_API_URL}/analytics/seller-analytics?period=year&year=2020`,
            { withCredentials: true }
          ),
        ]);

        const todayData = todayResponse.data.data;
        const allTimeData = allTimeResponse.data.data;

        setStats({
          totalRevenue: allTimeData.totalRevenue,
          totalOrders: allTimeData.totalOrders,
          totalProductsSold: allTimeData.totalProductsSold,
          todayRevenue: todayData.totalRevenue,
        });
      } catch (error) {

      } finally {
        setLoading(false);
      }
    };

    fetchQuickStats();
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {Array(4).fill(null).map((_, i) => (
          <div key={i} className="bg-white p-4 rounded-lg shadow animate-pulse">
            <div className="h-4 bg-gray-200 rounded mb-2"></div>
            <div className="h-8 bg-gray-200 rounded"></div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      <StatCard
        icon={<FaDollarSign />}
        title="Total Revenue"
        value={`₹${stats.totalRevenue.toLocaleString()}`}
        color="text-blue-600"
      />
      <StatCard
        icon={<FaBox />}
        title="Total Orders"
        value={stats.totalOrders.toString()}
        color="text-green-600"
      />
      <StatCard
        icon={<FaTrophy />}
        title="Products Sold"
        value={stats.totalProductsSold.toString()}
        color="text-yellow-600"
      />
      <StatCard
        icon={<FaCalendarDay />}
        title="Today's Revenue"
        value={`₹${stats.todayRevenue.toLocaleString()}`}
        color="text-purple-600"
      />
    </div>
  );
};

const StatCard = ({
  icon,
  title,
  value,
  color,
}: {
  icon: JSX.Element;
  title: string;
  value: string;
  color: string;
}) => (
  <div className="bg-white p-4 rounded-lg shadow-sm border">
    <div className="flex items-center gap-2 mb-2">
      <span className={`text-lg ${color}`}>{icon}</span>
      <h3 className="text-sm font-medium text-gray-600">{title}</h3>
    </div>
    <p className={`text-2xl font-bold ${color}`}>{value}</p>
  </div>
);

export default QuickStats;