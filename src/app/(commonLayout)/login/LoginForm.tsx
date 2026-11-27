"use client";

import React, { useState, useEffect } from "react";
import axios from "axios";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "@/app/lib/toast";
import { useAppDispatch } from "@/app/lib/redux/hook";
import { loginUser } from "@/app/lib/redux/features/authSlice";
import { DotLottieReact } from "@lottiefiles/dotlottie-react";
import clsx from "clsx";
import { Mail, Lock, Eye, EyeOff, Sparkles, Copy, Check } from "lucide-react";
import { identifyUserOnLogin } from "@/app/lib/tracker";
import GoogleOneTap from "@/app/components/GoogleOneTap";

const LoginForm = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);

  const router = useRouter();
  const dispatch = useAppDispatch();
  const searchParams = useSearchParams();

  const getRedirectPath = (role: string) => {
    if (role === "admin") return "/dashboard/admin";
    return "/";
  };

  useEffect(() => {
    const signUpEmail = localStorage.getItem("signUpEmail");
    if (signUpEmail) {
      setEmail(signUpEmail);
      localStorage.removeItem("signUpEmail");
    }

    const savedEmail = localStorage.getItem("rememberEmail");
    localStorage.removeItem("rememberPassword");
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }

    const verified = searchParams.get("verified");
    if (verified === "true") {
      {
        toast.success("Account verified successfully! You can now login.", {
          position: "top-center",
          autoClose: 3000,
        });
      }
    }

    const checkGoogleLogin = async () => {
      if (searchParams.get("googleAuth") !== "1") return;

      try {
        const response = await axios.get(
          `${process.env.NEXT_PUBLIC_API_URL}/users/me`,
          { withCredentials: true }
        );

        const user = response.data?.data;

        if (!user || !user.role) {
          toast.error("Login failed: Missing user info.");
          return;
        }

        dispatch(loginUser({ user, token: 'cookie-session' }));
        if (user._id || user.id) {
          identifyUserOnLogin(user._id || user.id);
        }

        toast.success("Google login successful!", {
          position: "top-center",
          autoClose: 1500,
        });

        const redirectParam = searchParams.get("redirect");
        const destination = redirectParam && redirectParam.startsWith("/") ? redirectParam : getRedirectPath(user.role);
        setTimeout(() => {
          router.push(destination);
        }, 1500);
      } catch (error) {
        toast.error("Google login failed.", {
          position: "top-center",
        });
      }
    };

    checkGoogleLogin();
  }, [searchParams, dispatch, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/login`,
        { email, password },
        { withCredentials: true }
      );

      const { data } = response.data;

      if (rememberMe) {
        localStorage.setItem("rememberEmail", email);
      } else {
        localStorage.removeItem("rememberEmail");
      }

      localStorage.removeItem("rememberPassword");
      dispatch(loginUser({ user: data, token: 'cookie-session' }));
      if (data?._id || data?.id) {
        identifyUserOnLogin(data._id || data.id);
      }

      toast.success("Login successful! Redirecting...", {
        position: "top-center",
        autoClose: 2000,
      });

      const redirectParam = searchParams.get("redirect");
      const destination = redirectParam && redirectParam.startsWith("/") ? redirectParam : getRedirectPath(data.role);
      setTimeout(() => {
        router.push(destination);
      }, 2000);
    } catch (error: any) {
      const message = error.response?.data?.message || "Invalid credentials.";
      if (message.toLowerCase().includes("verify your phone")) {
        const phone = error.response?.data?.data?.phone;
        if (phone) localStorage.setItem("signUpPhone", phone);
        setUnverifiedEmail(email);
      } else {
        toast.error(message, { position: "top-center", autoClose: 3000 });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLogin = () => {
    setIsGoogleLoading(true);
    const currentPath = window.location.pathname + window.location.search;

    window.open(
      `${process.env.NEXT_PUBLIC_API_URL}/auth/google?redirect=${encodeURIComponent(
        currentPath
      )}`,
      "_self"
    );
  };

  return (
    <div className="max-w-md mx-auto my-8 p-8 bg-white rounded-lg shadow-lg">
      <GoogleOneTap />
      <h1 className="text-4xl font-bold mb-4 text-center text-accent-orange-dark">
        Welcome Back!
      </h1>


      {unverifiedEmail && (
        <div className="mb-4 p-4 bg-yellow-50 border border-yellow-300 rounded-lg text-sm text-yellow-800">
          <p className="font-medium mb-2">⚠️ Phone number not verified yet.</p>
          <p className="mb-3">Please verify your phone number to login.</p>
          <button
            onClick={() => {
              localStorage.setItem("otpFromLogin", "true");
              router.push("/verify-otp");
            }}
            className="w-full py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 transition"
          >
            Go to Verify OTP
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-gray-700 font-medium mb-2">Email</label>
          <div className="relative">
            <Mail className="absolute top-1/2 left-3 transform -translate-y-1/2 text-orange-500 w-5 h-5" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 transition duration-200"
              placeholder="Enter your email"
            />
          </div>
        </div>
        <div>
          <label className="block text-gray-700 font-medium mb-2">
            Password
          </label>
          <div className="relative">
            <Lock className="absolute top-1/2 left-3 transform -translate-y-1/2 text-orange-500 w-5 h-5" />
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 transition duration-200"
              placeholder="Enter your password"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-3 my-auto flex items-center justify-center h-5 w-5 p-0 leading-none text-gray-500 hover:text-orange-500 transition focus:outline-none focus:scale-100 focus:shadow-none"
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
        </div>
        
        <div className="flex items-center">
          <input
            type="checkbox"
            id="rememberMe"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="w-4 h-4 text-accent-orange-dark border-gray-300 rounded focus:ring-2 focus:ring-orange-500 cursor-pointer"
          />
          <label htmlFor="rememberMe" className="ml-2 text-sm text-gray-700 cursor-pointer">
            Remember me
          </label>
        </div>
        
        <div className="text-right">
          <a 
            href="/forgot-password" 
            className="text-sm text-accent-orange-dark hover:text-orange-700 hover:underline"
          >
            Forgot Password?
          </a>
        </div>
        
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full p-4 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition duration-300 disabled:opacity-50"
        >
          {isSubmitting ? "Logging in..." : "Login"}
        </button>
      </form>

      <div className="mt-6 text-center">
        <button
          onClick={handleGoogleLogin}
          disabled={isGoogleLoading}
          className={clsx(
            "w-full bg-blue-600 text-white rounded-lg flex items-center justify-center gap-3 hover:bg-blue-700 transition duration-300 disabled:opacity-50",
            isGoogleLoading ? "py-4 px-4" : "p-0"
          )}
        >
          {isGoogleLoading ? (
            "Redirecting..."
          ) : (
            <>
              <div className="w-14 h-14">
                <DotLottieReact
                  src="https://lottie.host/2813fd69-6326-4035-a1ee-bac91495e432/CCR4vrA6n4.lottie"
                  autoplay
                  loop
                  style={{ width: "100%", height: "100%" }}
                />
              </div>
              <span className="text-base font-medium">Login with Google</span>
            </>
          )}
        </button>
      </div>

      <div className="mt-4 text-center">
        <a href="/register" className="text-sm font-semibold text-orange-600 hover:text-orange-700 hover:underline">
          Don&apos;t have an account? Sign Up →
        </a>
      </div>
    </div>
  );
};

export default LoginForm;
