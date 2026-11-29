"use client";

import React, { useState, useEffect, Suspense } from "react";
import axios from "axios";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "@/app/lib/toast";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";

const VerifyEmailForm = () => {
  const [status, setStatus] = useState<"verifying" | "success" | "error">("verifying");
  const [message, setMessage] = useState("");

  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const token = searchParams.get("token");
    if (!token) {
      setStatus("error");
      setMessage("Invalid verification link.");
      return;
    }

    axios
      .post(`${process.env.NEXT_PUBLIC_API_URL}/auth/verify-email/confirm`, { token })
      .then((response) => {
        setStatus("success");
        setMessage(response.data?.message || "Email verified successfully!");
        toast.success(response.data?.message || "Email verified successfully!", {
          position: "top-center",
          autoClose: 3000,
        });
        setTimeout(() => router.push("/login"), 3000);
      })
      .catch((error: any) => {
        setStatus("error");
        setMessage(error.response?.data?.message || "Verification link is invalid or expired.");
      });
  }, [searchParams, router]);

  return (
    <div className="max-w-md mx-auto p-8 bg-white rounded-lg shadow-lg text-center">
      {status === "verifying" && (
        <>
          <Loader2 className="w-12 h-12 mx-auto text-accent-orange-dark animate-spin mb-4" />
          <h1 className="text-2xl font-bold text-accent-orange-dark">Verifying your email...</h1>
        </>
      )}

      {status === "success" && (
        <>
          <CheckCircle className="w-12 h-12 mx-auto text-green-600 mb-4" />
          <h1 className="text-2xl font-bold text-green-600">Email Verified!</h1>
          <p className="text-gray-600 mt-2">{message}</p>
          <p className="text-sm text-gray-500 mt-2">Redirecting to login...</p>
        </>
      )}

      {status === "error" && (
        <>
          <XCircle className="w-12 h-12 mx-auto text-red-600 mb-4" />
          <h1 className="text-2xl font-bold text-red-600">Verification Failed</h1>
          <p className="text-gray-600 mt-2">{message}</p>
          <a href="/login" className="inline-block mt-4 text-accent-orange-dark hover:underline">
            Back to Login
          </a>
        </>
      )}
    </div>
  );
};

export default function VerifyEmail() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="w-8 h-8 border-4 border-[#F85606] border-t-transparent rounded-full animate-spin"></div>
        </div>
      }
    >
      <VerifyEmailForm />
    </Suspense>
  );
}

