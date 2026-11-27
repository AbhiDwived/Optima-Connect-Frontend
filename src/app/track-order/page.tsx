"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Package, Truck, ArrowRight, ShieldCheck, HelpCircle } from "lucide-react";
import Link from "next/link";

export default function TrackOrderPage() {
  const router = useRouter();
  const [trackingId, setTrackingId] = useState("");
  const [error, setError] = useState("");

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = trackingId.trim().replace(/^#/, "");
    if (!cleanId) {
      setError("Please enter an Order ID or AWB tracking number");
      return;
    }
    setError("");
    router.push(`/track/${encodeURIComponent(cleanId)}`);
  };

  return (
    <div className="min-h-screen bg-gray-50/60 py-12 px-4 sm:px-6 lg:px-8 flex flex-col justify-center">
      <div className="max-w-xl mx-auto w-full">
        {/* Header Badge & Title */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-800 mb-3">
            <Truck className="w-3.5 h-3.5 text-orange-600" />
            <span>Live Shipment & Courier Tracking</span>
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight sm:text-4xl">
            Track Your Order
          </h1>
          <p className="mt-2 text-sm text-gray-600 max-w-md mx-auto">
            Enter your Order ID or Courier AWB number to see real-time dispatch, transit, and delivery updates.
          </p>
        </div>

        {/* Tracking Card Form */}
        <div className="bg-white rounded-2xl shadow-xl shadow-gray-200/50 border border-gray-200 p-6 sm:p-8">
          <form onSubmit={handleTrack} className="space-y-4">
            <div>
              <label htmlFor="trackingId" className="block text-sm font-semibold text-gray-800 mb-1.5">
                Order ID or AWB Number
              </label>
              <div className="relative">
                <input
                  id="trackingId"
                  type="text"
                  value={trackingId}
                  onChange={(e) => {
                    setTrackingId(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="e.g. 67a1b2c3... or AWB 143249823489"
                  className="w-full px-4 py-3.5 pl-11 text-sm bg-gray-50 border border-gray-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#F6550C] focus:border-[#F6550C] outline-none transition-all"
                  autoFocus
                />
                <Package className="w-5 h-5 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              </div>
              {error && <p className="mt-2 text-xs text-red-600 font-medium">{error}</p>}
            </div>

            <button
              type="submit"
              className="w-full py-3.5 px-4 bg-[#F6550C] hover:bg-[#e04b08] text-white font-bold text-sm rounded-xl transition-all shadow-md shadow-orange-500/25 flex items-center justify-center gap-2 active:scale-[0.99] cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span>Track Shipment Status</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Helper Section */}
          <div className="mt-6 pt-6 border-t border-gray-100 flex flex-col gap-3 text-xs text-gray-500">
            <div className="flex items-start gap-2">
              <HelpCircle className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
              <span>
                <strong>Where do I find my Order ID?</strong> Check your order confirmation SMS, WhatsApp message, or email received after checkout.
              </span>
            </div>
            <div className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
              <span>
                Verified Courier Partners: Shiprocket, Delhivery, Blue Dart, DTDC, Ekart & Speed Post.
              </span>
            </div>
          </div>
        </div>

        {/* Back Link */}
        <div className="text-center mt-6">
          <Link href="/" className="text-sm font-medium text-gray-600 hover:text-[#F6550C] transition-colors">
            ← Return to Optima Connect Store
          </Link>
        </div>
      </div>
    </div>
  );
}
