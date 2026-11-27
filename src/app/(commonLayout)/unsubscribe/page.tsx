"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import axios from "axios";
import { useSearchParams } from "next/navigation";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";

const UnsubscribeContent = () => {
  const [status, setStatus] = useState<"working" | "success" | "error">("working");
  const [message, setMessage] = useState("");

  const searchParams = useSearchParams();

  useEffect(() => {
    const token = searchParams.get("token");
    if (!token) {
      setStatus("error");
      setMessage("Invalid unsubscribe link.");
      return;
    }

    axios
      .post(`${process.env.NEXT_PUBLIC_API_URL}/newsletter/unsubscribe`, { token })
      .then((response) => {
        setStatus("success");
        setMessage(response.data?.message || "You have been unsubscribed.");
      })
      .catch((error: any) => {
        setStatus("error");
        setMessage(error.response?.data?.message || "This unsubscribe link is invalid or expired.");
      });
  }, [searchParams]);

  return (
    <div className="max-w-md mx-auto p-8 bg-white rounded-lg shadow-lg text-center">
      {status === "working" && (
        <>
          <Loader2 className="w-12 h-12 mx-auto text-accent-orange-dark animate-spin mb-4" />
          <h1 className="text-2xl font-bold text-accent-orange-dark">Processing...</h1>
        </>
      )}

      {status === "success" && (
        <>
          <CheckCircle className="w-12 h-12 mx-auto text-green-600 mb-4" />
          <h1 className="text-2xl font-bold text-green-600">Unsubscribed</h1>
          <p className="text-gray-600 mt-2">{message}</p>
        </>
      )}

      {status === "error" && (
        <>
          <XCircle className="w-12 h-12 mx-auto text-red-600 mb-4" />
          <h1 className="text-2xl font-bold text-red-600">Something Went Wrong</h1>
          <p className="text-gray-600 mt-2">{message}</p>
        </>
      )}

      <Link href="/" className="inline-block mt-6 text-accent-orange-dark hover:underline">
        Back to Home
      </Link>
    </div>
  );
};

export default function Unsubscribe() {
  return (
    <React.Suspense
      fallback={
        <div className="max-w-md mx-auto p-8 bg-white rounded-lg shadow-lg text-center">
          <Loader2 className="w-12 h-12 mx-auto text-accent-orange-dark animate-spin mb-4" />
          <h1 className="text-2xl font-bold text-accent-orange-dark">Loading...</h1>
        </div>
      }
    >
      <UnsubscribeContent />
    </React.Suspense>
  );
}
