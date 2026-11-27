"use client";

import { useState, useEffect } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { Phone, RefreshCw } from "lucide-react";

const VerifyOTP = () => {
  const [otp, setOtp] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [resendLoading, setResendLoading] = useState<boolean>(false);
  const [otpSent, setOtpSent] = useState<boolean>(false);

  const router = useRouter();

  useEffect(() => {
    if (typeof window !== "undefined") {
      const storedPhone = localStorage.getItem("signUpPhone");
      if (storedPhone) {
        setPhone(storedPhone);
        const fromLogin = localStorage.getItem("otpFromLogin");
        if (fromLogin === "true") {
          localStorage.removeItem("otpFromLogin");
          sendOTP(storedPhone);
        } else {
          setOtpSent(true);
        }
      }
    }
  }, []);

  const logDelivery = (data: any) => {
    const { smsDelivered, emailDelivered } = data || {};
    console.log(
      `[${new Date().toISOString()}] OTP DELIVERY — sms=${smsDelivered ? "✅ sent" : "❌ failed"} email=${
        emailDelivered ? "✅ sent" : "❌ failed"
      }`
    );
  };

  const sendOTP = async (phoneNumber: string) => {
    setResendLoading(true);
    setError("");
    try {
      const response = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/auth/resend-otp`, { phone: phoneNumber });
      logDelivery(response.data?.data);
      setOtpSent(true);
      setError("OTP sent to your phone and email successfully");
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to send OTP");
    } finally {
      setResendLoading(false);
    }
  };

  const handleVerify = async () => {
    if (!otp.trim()) {
      setError("Please enter the OTP");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/auth/verify-otp`, {
        phone,
        otp,
      });

      localStorage.removeItem("signUpEmail");
      localStorage.removeItem("signUpPhone");
      router.push("/login?verified=true&diwaliGift=true");
    } catch (err: any) {
      setError(err.response?.data?.message || "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResendLoading(true);
    setError("");
    try {
      const response = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/auth/resend-otp`, { phone });
      logDelivery(response.data?.data);
      setError("OTP resent to your phone and email successfully");
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to resend OTP");
    } finally {
      setResendLoading(false);
    }
  };

  if (!phone) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-100">
        <div className="w-full max-w-md bg-white p-8 rounded-lg shadow-md text-center">
          <h2 className="text-2xl font-semibold text-[#EA580C] mb-4">
            No Verification Data Found
          </h2>
          <p className="text-gray-600 mb-4">
            Please register first to verify your account.
          </p>
          <a
            href="/register"
            className="inline-block bg-[#EA580C] text-white px-6 py-2 rounded-md hover:bg-[#DC2626]"
          >
            Go to Register
          </a>
        </div>
      </div>
    );
  }

  if (resendLoading && !otpSent) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-100">
        <div className="w-full max-w-md bg-white p-8 rounded-lg shadow-md text-center">
          <p className="text-gray-600">Sending OTP to your phone...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100">
      <div className="w-full max-w-md bg-white p-8 rounded-lg shadow-md">
        <h2 className="text-2xl font-semibold text-center text-[#EA580C] mb-6">
          Verify Your Phone
        </h2>

        <p className="text-sm text-gray-600 text-center mb-6">
          An OTP has been sent to <strong>{phone}</strong> and your registered email. Enter it below to verify your account.
        </p>

        {error && (
          <p
            className={`text-center text-sm mb-4 ${
              error.includes("successfully") ? "text-green-500" : "text-red-500"
            }`}
          >
            {error}
          </p>
        )}

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Phone OTP
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-[#EA580C] w-5 h-5" />
              <input
                type="text"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="Enter 6-digit OTP"
                className="w-full pl-10 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                maxLength={6}
              />
            </div>
            <button
              onClick={() => sendOTP(phone)}
              disabled={resendLoading}
              className="px-3 py-2 border border-[#EA580C] text-[#EA580C] rounded-md disabled:opacity-50"
              title="Resend OTP"
            >
              {resendLoading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        <button
          onClick={handleVerify}
          disabled={loading}
          className="w-full py-2 bg-[#EA580C] text-white rounded-md disabled:opacity-50"
        >
          {loading ? "Verifying..." : "Verify Account"}
        </button>

        <p className="mt-6 text-sm text-center">
          Need help?{" "}
          <a href="/contact" className="text-accent-orange-dark hover:underline">
            Contact Support
          </a>
        </p>
      </div>
    </div>
  );
};

export default VerifyOTP;
