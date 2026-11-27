"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";

import { Loader2 } from "lucide-react";
import MarketingSidebar from "./components/MarketingSidebar";
import MarketingNavbar from "./components/MarketingNavbar";

export default function ClientMarketingWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const role = useSelector((state: any) => state.auth?.user?.role);
  const isInitialized = useSelector((state: any) => state.auth?.isInitialized);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !isInitialized) return;

    if (!role) {
      router.replace("/login");
    } else if (role !== "marketing" && role !== "admin") {
      router.replace("/unauthorized");
    }
  }, [mounted, isInitialized, role, router]);

  if (!mounted || !isInitialized || !role || (role !== "marketing" && role !== "admin")) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-[#F6550C]" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen min-w-0 bg-gray-50">
      <MarketingSidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />

      <div className="flex-1 flex flex-col min-w-0 transition-all duration-300 md:ml-64">
        <MarketingNavbar onMenuClick={() => setSidebarOpen((prev) => !prev)} />
        <main className="flex-grow pt-[60px] min-w-0 overflow-auto bg-gray-50">
          {children}
        </main>
      </div>
    </div>
  );
}

