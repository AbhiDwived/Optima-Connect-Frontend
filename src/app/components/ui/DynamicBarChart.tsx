"use client";

import React, { useEffect, useState } from "react";

interface DynamicBarChartProps {
  data: any;
  options?: any;
}

export default function DynamicBarChart({ data, options }: DynamicBarChartProps) {
  const [ChartComponent, setChartComponent] = useState<React.ComponentType<any> | null>(null);

  useEffect(() => {
    let isMounted = true;
    Promise.all([
      import("react-chartjs-2"),
      import("chart.js"),
    ]).then(([{ Bar }, { Chart, BarElement, CategoryScale, LinearScale, Tooltip, Legend }]) => {
      if (!isMounted) return;
      Chart.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend);
      setChartComponent(() => Bar);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  if (!ChartComponent) {
    return <div className="h-64 flex items-center justify-center bg-gray-50 text-gray-400 rounded">Loading chart...</div>;
  }

  return <ChartComponent data={data} options={options} />;
}
