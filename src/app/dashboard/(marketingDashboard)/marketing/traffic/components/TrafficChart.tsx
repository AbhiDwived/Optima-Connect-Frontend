"use client";

import React from "react";
import {
  Line,
  LineChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface TrafficChartProps {
  chartData: Array<{ date: string; value: number }>;
  chartMetric: string;
}

export default function TrafficChart({ chartData, chartMetric }: TrafficChartProps) {
  if (chartData.length === 0) {
    return (
      <p className="text-sm text-gray-400 py-10 text-center">
        No {chartMetric} entries yet — log a manual KPI to start the chart.
      </p>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="date" fontSize={12} />
        <YAxis fontSize={12} />
        <Tooltip />
        <Legend />
        <Line type="monotone" dataKey="value" stroke="#F6550C" strokeWidth={2} name={chartMetric} />
      </LineChart>
    </ResponsiveContainer>
  );
}
