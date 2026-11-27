"use client";

import { ReactNode } from "react";
import CountUp from "@/app/(commonLayout)/components/reactbit/CountUp/CountUp";

interface StatCardProps {
  icon: ReactNode;
  title: string;
  value: string | number | ReactNode;
  color?: string;
  subtext?: string;
}

const StatCard = ({
  icon,
  title,
  value,
  color = "text-[#F6550C]",
  subtext,
}: StatCardProps) => {
  const isNumber = typeof value === "number";

  return (
    <div className="bg-white p-6 rounded-xl shadow-md border border-gray-200 hover:shadow-lg transition duration-300">
      <div className="flex items-center mb-3 text-lg sm:text-xl font-semibold text-gray-700 gap-3">
        <span className={`text-2xl ${color}`}>{icon}</span>
        <h2 className="truncate">{title}</h2>
      </div>
      <p className={`text-2xl sm:text-3xl font-bold ${color}`}>
        {isNumber ? (
          <CountUp from={0} to={value as number} duration={1.5} separator="," />
        ) : (
          value
        )}
      </p>
      {subtext && <p className="text-xs text-gray-500 mt-2">{subtext}</p>}
    </div>
  );
};

export default StatCard;

