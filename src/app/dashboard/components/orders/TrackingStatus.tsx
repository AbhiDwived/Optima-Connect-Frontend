"use client";

import React from "react";

interface TrackingStatusProps {
  status?: string;
  awbNumber?: string;
  onTrack?: () => void;
}

const TrackingStatus: React.FC<TrackingStatusProps> = ({
  status,
  awbNumber,
  onTrack,
}) => {
  const getStatusInfo = (status?: string) => {
    if (!status) return { color: "bg-gray-100 text-gray-800", icon: "❓", label: "Unknown" };
    const statusLower = status.toLowerCase();

    if (statusLower.includes("partially delivered")) {
      return { color: "bg-teal-100 text-teal-800", icon: "🚧", label: "Partially Delivered" };
    }
    if (statusLower.includes("partially fulfilled")) {
      return { color: "bg-amber-100 text-amber-800", icon: "⚠️", label: "Partially Fulfilled" };
    }
    if (statusLower.includes("delivered")) {
      return { color: "bg-green-100 text-green-800", icon: "✅", label: "Delivered" };
    }
    if (statusLower.includes("out for delivery")) {
      return { color: "bg-blue-100 text-blue-800", icon: "🚚", label: "Out for Delivery" };
    }
    if (statusLower.includes("in transit")) {
      return { color: "bg-yellow-100 text-yellow-800", icon: "📦", label: "In Transit" };
    }
    if (statusLower.includes("picked")) {
      return { color: "bg-purple-100 text-purple-800", icon: "📋", label: "Picked Up" };
    }
    if (statusLower.includes("shipped")) {
      return { color: "bg-orange-100 text-orange-800", icon: "🚛", label: "Shipped" };
    }
    
    return { color: "bg-gray-100 text-gray-800", icon: "⏳", label: status };
  };

  const statusInfo = getStatusInfo(status);

  return (
    <div className="flex items-center justify-center space-x-2">
      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${statusInfo.color}`}>
        <span className="mr-1">{statusInfo.icon}</span>
        {statusInfo.label}
      </span>
      
      {(awbNumber || (status === "Shipped" || status === "Delivered")) && onTrack && (
        <button
          onClick={onTrack}
          className="text-xs text-blue-600 hover:text-blue-800 underline"
        >
          Track
        </button>
      )}
    </div>
  );
};

export default TrackingStatus;