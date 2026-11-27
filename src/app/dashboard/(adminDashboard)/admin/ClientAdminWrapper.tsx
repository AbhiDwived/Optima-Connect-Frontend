"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";

import { Loader2 } from "lucide-react";
import AdminSidebar from "./components/AdminSidebar";
import AdminNavbar from "./components/AdminNavbar";

export default function ClientAdminWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [isClient, setIsClient] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const role = useSelector((state: RootState) => state.auth?.user?.role);
  const isInitialized = useSelector((state: RootState) => state.auth?.isInitialized);

  const isMarketingAllowedRoute = role === "marketing" && pathname?.startsWith("/dashboard/admin/content");
  const isAllowed = role === "admin" || isMarketingAllowedRoute;

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!isClient || !isInitialized) return;

    if (!role) {
      router.replace("/login");
    } else if (!isAllowed) {
      router.replace("/unauthorized");
    }
  }, [isClient, isInitialized, role, isAllowed, router]);

  if (!isClient || !isInitialized || !role || !isAllowed) {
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
    <div className="flex min-h-screen min-w-0">
      <Suspense fallback={null}>
        <AdminSidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      </Suspense>

      <div className="flex-1 flex flex-col min-w-0 transition-all duration-300 md:ml-64">
        <AdminNavbar onMenuClick={() => setSidebarOpen((prev) => !prev)} />
        <main className="flex-grow pt-[64px] min-w-0 overflow-auto bg-gray-50">
          {children}
        </main>
      </div>
    </div>
  );
}
