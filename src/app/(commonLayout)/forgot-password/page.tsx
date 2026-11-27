"use client";

import React, { useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import toast from "@/app/lib/toast";
import { Mail, Phone, ArrowLeft, Lock, Eye, EyeOff } from "lucide-react";

const ForgotPassword = () => {
  const router = useRouter();
  const [method, setMethod] = useState<"email" | "phone">("email");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [email, setEmail] = useState("");

  const [phone, setPhone] = useState("");
  const [phoneStep, setPhoneStep] = useState<"enter-phone" | "enter-otp">("enter-phone");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/forgot-password`,
        { email }
      );

      console.log(
        `[${new Date().toISOString()}] ✅ MAIL SENT — forgot-password to=${email} message="${response.data?.message}"`
      );

      toast.success("Password reset link sent to your email!", {
        position: "top-center",
        autoClose: 3000,
      });

      setEmail("");
    } catch (error: any) {
      console.error(
        `[${new Date().toISOString()}] ❌ MAIL FAILED — forgot-password to=${email} error="${
          error.response?.data?.message || error.message
        }"`
      );

      toast.error(
        error.response?.data?.message || "Failed to send reset email.",
        { position: "top-center", autoClose: 3000 }
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/forgot-password`,
        { phone }
      );

      if (response.data?.data?.smsDelivered === false) {
        toast.error("Could not confirm OTP delivery — check your phone or try again.", {
          position: "top-center",
          autoClose: 3000,
        });
      } else {
        toast.success("OTP sent to your phone!", {
          position: "top-center",
          autoClose: 3000,
        });
      }

      setPhoneStep("enter-otp");
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || "Failed to send OTP.",
        { position: "top-center", autoClose: 3000 }
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmPhoneReset = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match!");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters long!");
      return;
    }

    setIsSubmitting(true);
    try {
      await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/reset-password-phone`,
        { phone, otp, newPassword }
      );

      toast.success("Password reset successful! Redirecting to login...", {
        position: "top-center",
        autoClose: 3000,
      });

      setTimeout(() => router.push("/login"), 2500);
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || "Failed to reset password.",
        { position: "top-center", autoClose: 3000 }
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto p-8 bg-white rounded-lg shadow-lg">
      <div className="mb-6">
        <a
          href="/login"
          className="inline-flex items-center text-accent-orange-dark hover:text-orange-700 mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Login
        </a>
        <h1 className="text-3xl font-bold text-center text-accent-orange-dark">
          Forgot Password?
        </h1>
        <p className="text-gray-600 text-center mt-2">
          Reset your password using your email or your phone number.
        </p>
      </div>

      <div className="flex mb-6 border border-gray-200 rounded-lg overflow-hidden">
        <button
          type="button"
          onClick={() => setMethod("email")}
          className={`flex-1 py-2 flex items-center justify-center gap-2 font-medium ${
            method === "email" ? "bg-orange-600 text-white" : "bg-gray-50 text-gray-600"
          }`}
        >
          <Mail className="w-4 h-4" /> Email
        </button>
        <button
          type="button"
          onClick={() => setMethod("phone")}
          className={`flex-1 py-2 flex items-center justify-center gap-2 font-medium ${
            method === "phone" ? "bg-orange-600 text-white" : "bg-gray-50 text-gray-600"
          }`}
        >
          <Phone className="w-4 h-4" /> Phone
        </button>
      </div>

      {method === "email" && (
        <form onSubmit={handleEmailSubmit} className="space-y-6">
          <div>
            <label className="block text-gray-700 font-medium mb-2">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute top-1/2 left-3 transform -translate-y-1/2 text-orange-500 w-5 h-5" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 transition duration-200"
                placeholder="Enter your email address"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full p-4 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition duration-300 disabled:opacity-50"
          >
            {isSubmitting ? "Sending..." : "Send Reset Link"}
          </button>
        </form>
      )}

      {method === "phone" && phoneStep === "enter-phone" && (
        <form onSubmit={handleSendPhoneOtp} className="space-y-6">
          <div>
            <label className="block text-gray-700 font-medium mb-2">
              Phone Number
            </label>
            <div className="relative">
              <Phone className="absolute top-1/2 left-3 transform -translate-y-1/2 text-orange-500 w-5 h-5" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 transition duration-200"
                placeholder="Enter your registered phone number"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full p-4 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition duration-300 disabled:opacity-50"
          >
            {isSubmitting ? "Sending..." : "Send OTP"}
          </button>
        </form>
      )}

      {method === "phone" && phoneStep === "enter-otp" && (
        <form onSubmit={handleConfirmPhoneReset} className="space-y-6">
          <div>
            <label className="block text-gray-700 font-medium mb-2">
              OTP
            </label>
            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              maxLength={6}
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 transition duration-200"
              placeholder={`6-digit OTP sent to ${phone}`}
            />
          </div>

          <div>
            <label className="block text-gray-700 font-medium mb-2">
              New Password
            </label>
            <div className="relative">
              <Lock className="absolute top-1/2 left-3 transform -translate-y-1/2 text-orange-500 w-5 h-5" />
              <input
                type={showPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={6}
                className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 transition duration-200"
                placeholder="Enter new password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-3 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-gray-700 font-medium mb-2">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="absolute top-1/2 left-3 transform -translate-y-1/2 text-orange-500 w-5 h-5" />
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={6}
                className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 transition duration-200"
                placeholder="Confirm new password"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full p-4 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition duration-300 disabled:opacity-50"
          >
            {isSubmitting ? "Resetting..." : "Reset Password"}
          </button>

          <button
            type="button"
            onClick={() => setPhoneStep("enter-phone")}
            className="w-full text-sm text-gray-500 hover:text-gray-700"
          >
            Use a different phone number
          </button>
        </form>
      )}

      <div className="mt-6 text-center">
        <p className="text-sm text-gray-600">
          Remember your password?{" "}
          <a href="/login" className="text-accent-orange-dark hover:underline">
            Sign In
          </a>
        </p>
      </div>
    </div>
  );
};

export default ForgotPassword;
