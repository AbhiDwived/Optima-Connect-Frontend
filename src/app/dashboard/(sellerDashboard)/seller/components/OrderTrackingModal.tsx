"use client";

import React, { useState, useEffect } from "react";
import toast from "@/app/lib/toast";
import Axios from "axios";
import { formatTrackingData } from "../../../../../lib/utils/shiprocketTracking";

interface TrackingEvent {
  date: string;
  status: string;
  location: string;
  description: string;
}

interface TrackingData {
  awbNumber: string;
  courierName: string;
  currentStatus: string;
  estimatedDelivery: string;
  events: TrackingEvent[];
}

interface OrderTrackingModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: string;
  awbNumber?: string;
  courierName?: string;
  trackingLink?: string;
}

const OrderTrackingModal: React.FC<OrderTrackingModalProps> = ({
  isOpen,
  onClose,
  orderId,
  awbNumber,
  courierName,
  trackingLink,
}) => {
  const [trackingData, setTrackingData] = useState<TrackingData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && (orderId || awbNumber)) {
      fetchTrackingData();
    }
  }, [isOpen, orderId, awbNumber]);

  const fetchTrackingData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const endpoint = awbNumber
        ? `/shiprocket/courier/track/${awbNumber}`
        : `/shiprocket/track/order/${orderId}`;
      
      const response = await Axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}${endpoint}`,
        {
          withCredentials: true,
        }
      );
      
      if (response.data.success && response.data.data) {
        const formattedData = formatTrackingData(response.data.data);
        if (formattedData) {
          setTrackingData(formattedData);
        } else {
          setError("This order has been confirmed but hasn't been scanned by the courier yet. Please check back soon.");
        }
      } else {
        setError(response.data.message || "No tracking information available");
      }
    } catch (error: any) {
      console.error("Failed to fetch tracking data:", error);
      setError(error?.response?.data?.message || "Failed to fetch tracking information");
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    if (!status) return "text-gray-600 bg-gray-50";
    const statusLower = status.toLowerCase();
    if (statusLower.includes("delivered")) return "text-green-600 bg-green-50";
    if (statusLower.includes("out for delivery")) return "text-blue-600 bg-blue-50";
    if (statusLower.includes("in transit")) return "text-yellow-600 bg-yellow-50";
    if (statusLower.includes("picked")) return "text-purple-600 bg-purple-50";
    return "text-gray-600 bg-gray-50";
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Order Tracking</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            ✕
          </button>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
            <span className="ml-2">Loading tracking information...</span>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
            <p className="text-red-800 text-sm">{error}</p>
            {trackingLink && (
              <div className="mt-3 pt-3 border-t border-red-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="text-xs text-red-900">
                  <span className="font-medium">{courierName ? `Dispatched via ${courierName}` : "Direct carrier tracking"}:</span> AWB {awbNumber || "N/A"}
                </div>
                <a
                  href={trackingLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold transition"
                >
                  Track on {courierName || "Courier"} Portal ↗
                </a>
              </div>
            )}
            <button
              onClick={fetchTrackingData}
              className="mt-2.5 text-xs bg-red-100 hover:bg-red-200 text-red-800 px-3 py-1 rounded"
            >
              Retry Shiprocket
            </button>
          </div>
        )}

        {trackingData && (
          <div className="space-y-6">
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">AWB Number</p>
                  <p className="font-medium">{trackingData.awbNumber || awbNumber}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Courier Partner</p>
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{trackingData.courierName || courierName}</p>
                    {trackingLink && (
                      <a
                        href={trackingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-600 hover:text-blue-800 underline inline-flex items-center gap-0.5"
                      >
                        Portal ↗
                      </a>
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Current Status</p>
                  <span className={`inline-block px-2 py-1 rounded-full text-sm font-medium ${getStatusColor(trackingData.currentStatus)}`}>
                    {trackingData.currentStatus}
                  </span>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Expected Delivery</p>
                  <p className="font-medium">{trackingData.estimatedDelivery || "Not available"}</p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-medium mb-4">Tracking Timeline</h3>
              <div className="space-y-4">
                {trackingData.events.map((event, index) => (
                  <div key={index} className="flex items-start space-x-3">
                    <div className={`w-3 h-3 rounded-full mt-2 ${
                      index === 0 ? 'bg-blue-500' : 'bg-gray-300'
                    }`}></div>
                    <div className="flex-1">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium">{event.status}</p>
                          <p className="text-sm text-gray-600">{event.description}</p>
                          {event.location && (
                            <p className="text-sm text-gray-500">📍 {event.location}</p>
                          )}
                        </div>
                        <span className="text-sm text-gray-500">{event.date}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-end space-x-3">
          <button
            onClick={fetchTrackingData}
            disabled={loading}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
          >
            Refresh
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrderTrackingModal;