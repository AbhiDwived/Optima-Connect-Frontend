"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Axios from "axios";
import { formatTrackingData } from "../../../lib/utils/shiprocketTracking";
import { formatDateTime } from "../../../lib/utils/date";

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

const TrackingPage: React.FC = () => {
  const params = useParams();
  const trackingId = params.id as string;
  
  const [trackingData, setTrackingData] = useState<TrackingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (trackingId) {
      fetchTrackingData();
    }
  }, [trackingId]);

  const fetchTrackingData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await Axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/shiprocket/public/track/${trackingId}`
      );

      if (response.data.success && response.data.data) {
        const formattedData = formatTrackingData(response.data.data);
        if (formattedData) {
          setTrackingData(formattedData);
        } else {
          setError("Your order has been confirmed but hasn't been scanned by the courier yet. Please check back soon.");
        }
      } else {
        setError(response.data.message || "No tracking information available for this ID");
      }
    } catch (error: any) {
      console.error("Failed to fetch tracking data:", error);
      setError(error?.response?.data?.message || "Unable to fetch tracking information. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    const statusLower = status.toLowerCase();
    if (statusLower.includes("delivered")) return "text-green-600 bg-green-50 border-green-200";
    if (statusLower.includes("out for delivery")) return "text-blue-600 bg-blue-50 border-blue-200";
    if (statusLower.includes("in transit")) return "text-yellow-600 bg-yellow-50 border-yellow-200";
    if (statusLower.includes("picked")) return "text-purple-600 bg-purple-50 border-purple-200";
    return "text-gray-600 bg-gray-50 border-gray-200";
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading tracking information...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md mx-4">
          <div className="text-center">
            <div className="text-orange-500 text-6xl mb-4">📦</div>
            <h1 className="text-2xl font-bold text-gray-800 mb-2">Tracking Not Found</h1>
            <p className="text-gray-600 mb-6 text-sm">{error}</p>
            <div className="flex flex-col sm:flex-row justify-center gap-3">
              <button
                onClick={fetchTrackingData}
                className="bg-[#F6550C] hover:bg-orange-700 text-white px-5 py-2.5 rounded-xl font-medium text-sm transition-colors cursor-pointer"
              >
                Try Again
              </button>
              <Link
                href="/track-order"
                className="bg-gray-100 hover:bg-gray-200 text-gray-800 px-5 py-2.5 rounded-xl font-medium text-sm transition-colors text-center inline-block"
              >
                Search Another Order
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/70 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="bg-white rounded-2xl shadow-xl shadow-gray-200/50 border border-gray-200 overflow-hidden">
          <div className="bg-gradient-to-r from-[#F6550C] to-orange-600 text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/20 text-white mb-2">
                <span>Shipment Tracking</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">📦 Live Order Tracking</h1>
              <p className="text-orange-100 text-sm mt-1">Real-time status from verified courier networks</p>
            </div>
            <Link
              href="/track-order"
              className="self-start sm:self-auto text-xs font-semibold bg-white/10 hover:bg-white/20 border border-white/30 text-white px-3.5 py-2 rounded-xl transition-colors"
            >
              Track Another Order
            </Link>
          </div>

          {trackingData && (
            <div className="p-6">
              <div className="grid md:grid-cols-2 gap-6 mb-8">
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">AWB Number</label>
                    <p className="text-lg font-mono font-semibold">{trackingData.awbNumber}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Courier Partner</label>
                    <p className="text-lg font-semibold">{trackingData.courierName}</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Current Status</label>
                    <div className={`inline-block px-4 py-2 rounded-lg border-2 font-semibold ${getStatusColor(trackingData.currentStatus)}`}>
                      {trackingData.currentStatus}
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Expected Delivery</label>
                    <p className="text-lg font-semibold">{trackingData.estimatedDelivery || "Not available"}</p>
                  </div>
                </div>
              </div>

              <div className="mb-8">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-500">Delivery Progress</span>
                  <button
                    onClick={fetchTrackingData}
                    className="text-sm text-blue-600 hover:text-blue-800"
                  >
                    🔄 Refresh
                  </button>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-blue-500 to-green-500 h-2 rounded-full transition-all duration-500"
                    style={{ 
                      width: trackingData.currentStatus.toLowerCase().includes('delivered') ? '100%' : 
                             trackingData.currentStatus.toLowerCase().includes('out for delivery') ? '80%' :
                             trackingData.currentStatus.toLowerCase().includes('in transit') ? '60%' : '30%'
                    }}
                  ></div>
                </div>
              </div>

              <div>
                <h2 className="text-xl font-semibold mb-6">📍 Tracking Timeline</h2>
                <div className="space-y-4">
                  {trackingData.events.map((event, index) => (
                    <div key={index} className="flex items-start space-x-4">
                      <div className={`w-4 h-4 rounded-full mt-2 flex-shrink-0 ${
                        index === 0 ? 'bg-green-500' : 'bg-gray-300'
                      }`}></div>
                      <div className="flex-1 pb-4">
                        <div className="bg-gray-50 rounded-lg p-4">
                          <div className="flex justify-between items-start mb-2">
                            <h3 className="font-semibold text-gray-800">{event.status}</h3>
                            <span className="text-sm text-gray-500">{event.date}</span>
                          </div>
                          <p className="text-gray-600 mb-1">{event.description}</p>
                          {event.location && (
                            <p className="text-sm text-blue-600">📍 {event.location}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-gray-200 text-center">
                <p className="text-sm text-gray-500">
                  Last updated: {formatDateTime(new Date())}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  Tracking information is updated in real-time from our courier partners
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TrackingPage;