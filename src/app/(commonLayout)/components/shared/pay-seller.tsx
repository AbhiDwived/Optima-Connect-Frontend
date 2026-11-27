"use client";

import { Copy } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import axios from "axios";
import { toast } from "react-hot-toast";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";

type Order = {
  _id: string;
  status?: string;
  paymentMethod: string;
  adminPaymentStatus?: string;
  transactionId?: string;
};

interface PaymentCellProps {
  order: Order;
  refetch: () => void;
}

const PaymentCell = ({ order, refetch }: PaymentCellProps) => {
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);
  const user = useSelector((state: RootState) => state.auth.user);
  const token = useSelector((state: RootState) => state.auth.token);
  const pm = (order.paymentMethod || "").toLowerCase();

  const handleCopy = async (text: string, orderId: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedOrderId(orderId);
      setTimeout(() => setCopiedOrderId(null), 2000);
    } catch (err) {
      toast.error("Failed to copy!");
    }
  };

  const handleMarkAsPaid = async (orderId: string) => {
    toast
      .promise(
        axios.patch(
          `${process.env.NEXT_PUBLIC_API_URL}/checkout/pay-seller/${orderId}`,
          {},
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        ),
        {
          loading: "Marking as paid...",
          success: "Marked as paid to seller!",
          error: "Failed to mark as paid.",
        }
      )
      .then(() => refetch());
  };

  const showMarkPaidBtn = false; // adminBkash removed — no manual mark-paid flow needed

  const renderPaymentStatusBadge = () => {
    const status = (order.adminPaymentStatus || "").toLowerCase();

    if (status === "refunded") {
      return (
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
          Refunded
        </span>
      );
    }
    if (status === "refund_pending") {
      return (
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-800">
          Refund Pending
        </span>
      );
    }

    if (status === "failed" || status === "payment_failed") {
      return (
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">
          Failed
        </span>
      );
    }

    if (["hdfc", "online", "online payment", "juspay"].includes(pm)) {
      if (order.transactionId || status === "received") {
        return (
          <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
            Done
          </span>
        );
      }
      return (
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800">
          Pending
        </span>
      );
    }

    if (order.status === "Delivered") {
      return (
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
          COD (Paid)
        </span>
      );
    }
    if (order.status === "Canceled") {
      return (
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-600">
          COD (Canceled)
        </span>
      );
    }
    return (
      <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">
        COD (Pending)
      </span>
    );
  };

  return (
    <>
      <td className="py-3 px-4 text-center whitespace-nowrap">
        <div className="flex flex-col items-center justify-center space-y-1">
          {["hdfc", "online", "online payment", "juspay"].includes(pm) ? (
            <span className="font-semibold text-blue-600 text-xs">Online Payment</span>
          ) : (
            <span className="font-semibold text-gray-800 text-xs">Cash on Delivery</span>
          )}

          <div className="flex items-center gap-1">
            {order.transactionId ? (
              <>
                <span
                  className="text-xs font-mono bg-gray-100 text-gray-800 px-2 py-0.5 rounded border border-gray-200"
                  title={`Transaction ID: ${order.transactionId}`}
                >
                  ID: {order.transactionId}
                </span>
                <div className="relative">
                  <button
                    onClick={() => handleCopy(order.transactionId!, order._id)}
                    className="text-blue-600 hover:text-blue-800 transition"
                    aria-label="Copy Transaction ID"
                  >
                    <Copy className="w-3.5 h-3.5" strokeWidth={2} />
                  </button>
                  <AnimatePresence>
                    {copiedOrderId === order._id && (
                      <motion.div
                        key="tooltip"
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.3 }}
                        className="absolute -top-6 left-1/2 -translate-x-1/2 bg-black text-white text-[10px] px-2 py-1 rounded shadow z-10 whitespace-nowrap"
                      >
                        Copied!
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            ) : (
              <span className="text-xs font-mono bg-gray-50 text-gray-400 px-2 py-0.5 rounded border border-dashed border-gray-200">
                ID: {["hdfc", "online", "online payment", "juspay"].includes(pm) ? (status === "failed" ? "Failed" : "Pending") : "N/A"}
              </span>
            )}
          </div>

          {showMarkPaidBtn && (
            <button
              onClick={() => handleMarkAsPaid(order._id)}
              className="text-[10px] bg-green-100 text-green-800 px-2 py-0.5 rounded-full mt-1 font-semibold hover:bg-green-200 transition"
            >
              Mark as Paid to Seller
            </button>
          )}
        </div>
      </td>

      <td className="py-3 px-4 text-center whitespace-nowrap">
        {renderPaymentStatusBadge()}
      </td>
    </>
  );
};

export default PaymentCell;
