"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Settings,
  LogOut,
  X,
  Plus,
  PackageCheck,
  ShoppingBasket,
  FileWarning,
  BadgeCheck,
  Store,
  ClipboardList,
  ChevronDown,
  ChevronUp,
  Tags,
  Package,
  Percent,
  ChartLine,
  Wallet,
} from "lucide-react";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import { useRouter } from "next/navigation";
import { logoutUser } from "@/app/lib/redux/features/authSlice";
import { handleUserLogout } from "@/app/lib/utils/logoutApi";
import axios from "axios";
import { FaBell } from "react-icons/fa";

interface SellerSidebarProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

const SellerSidebar = ({ isOpen, setIsOpen }: SellerSidebarProps) => {
  const pathname = usePathname();
  const user = useSelector((state: RootState) => state.auth.user);
  const dispatch = useDispatch();
  const router = useRouter();
  const [sellerSlug, setSellerSlug] = useState<string | null>(null);

  const [openDropdowns, setOpenDropdowns] = useState<{
    [key: string]: boolean;
  }>({
    products: false,
    orders: false,
    settings: false,
  });

  const toggleDropdown = (key: string) => {
    setOpenDropdowns((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    const fetchSellerProfile = async () => {
      if (!user?.email || user.role !== "seller") {
        setSellerSlug(null);
        return;
      }

      try {
        const res = await axios.get(
          `${process.env.NEXT_PUBLIC_API_URL}/seller/profile/${user.email}`,
          { 
            validateStatus: (status) => status < 500,
            timeout: 5000
          }
        );
        
        if (res.status === 200 && res.data?.success) {
          setSellerSlug(res.data.data?.brand?.slug || null);
        } else {
          setSellerSlug(null);
        }
      } catch (error: any) {
        setSellerSlug(null);
        if (error.response?.status >= 500) {
        }
      }
    };

    fetchSellerProfile();
  }, [user?.email, user?.role]);

  const linkStyle = (href: string) =>
    `flex items-center gap-3 px-3 py-2 rounded-md font-medium text-sm transition ${
      pathname === href
        ? "bg-[#F6550C]/10 text-[#F6550C]"
        : "text-gray-700 hover:bg-gray-100"
    }`;

  return (
    <>
      <div
        className={`fixed inset-0 top-[62px] bg-black/30 z-20 transition-opacity duration-300 md:hidden ${
          isOpen ? "opacity-100 visible" : "opacity-0 invisible"
        }`}
        onClick={() => setIsOpen(false)}
      ></div>

      <aside
        className={`fixed top-[62px] left-0 h-[calc(100vh-62px)] w-64 z-30 bg-white shadow-md transform transition-transform duration-300 ease-in-out flex flex-col ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0`}
      >
        <div className="flex md:hidden items-center justify-between px-4 py-2.5 border-b flex-shrink-0 bg-gray-50">
          <span className="text-xs font-semibold text-gray-600 uppercase tracking-wider">Navigation</span>
          <button
            onClick={() => setIsOpen(false)}
            className="text-gray-500 hover:text-gray-700"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 px-4 pt-5 pb-6 space-y-6 text-sm font-medium text-gray-700 overflow-y-auto">
          <div>
            <p className="text-xs uppercase font-semibold text-gray-500 mb-2 tracking-wide">
              Store Overview
            </p>
            <Link
              href="/dashboard/seller"
              className={linkStyle("/dashboard/seller")}
            >
              <LayoutDashboard size={18} className="text-[#EA580C]" />
              Dashboard
            </Link>
          </div>

          <div>
            <p className="text-xs uppercase font-semibold text-gray-500 mb-2 tracking-wide">
              Products
            </p>
            <div className="space-y-1 ml-2">
              <Link
                href="/dashboard/seller/addproduct"
                className={linkStyle("/dashboard/seller/addproduct")}
              >
                <Plus size={16} className="text-[#EA580C]" />
                Add Product
              </Link>
              <Link
                href="/dashboard/seller/products"
                className={linkStyle("/dashboard/seller/products")}
              >
                <ShoppingBasket size={16} className="text-[#EA580C]" />
                Product Management
              </Link>
              <Link
                href="/dashboard/seller/inventory"
                className={linkStyle("/dashboard/seller/inventory")}
              >
                <Package size={16} className="text-[#EA580C]" />
                Inventory
              </Link>
              <Link
                href="/dashboard/seller/inactive-draft"
                className={linkStyle("/dashboard/seller/inactive-draft")}
              >
                <FileWarning size={16} className="text-yellow-600" />
                Inactive / Under-review
              </Link>
              <Link
                href="/dashboard/seller/categories"
                className={linkStyle("/dashboard/seller/categories")}
              >
                <Tags size={16} className="text-[#EA580C]" />
                Categories
              </Link>
              <Link
                href="/dashboard/seller/brands"
                className={linkStyle("/dashboard/seller/brands")}
              >
                <Store size={16} className="text-[#EA580C]" />
                Brands
              </Link>
              <Link
                href="/dashboard/seller/slugs"
                className={linkStyle("/dashboard/seller/slugs")}
              >
                <Tags size={16} className="text-[#EA580C]" />
                Slugs
              </Link>
              <Link
                href="/dashboard/seller/subslugs"
                className={linkStyle("/dashboard/seller/subslugs")}
              >
                <Tags size={16} className="text-[#EA580C]" />
                SubSlugs
              </Link>
            </div>
          </div>

          <div>
            <p className="text-xs uppercase font-semibold text-gray-500 mb-2 tracking-wide">
              Orders & Sales
            </p>
            <Link
              href="/dashboard/seller/orders"
              className={linkStyle("/dashboard/seller/orders")}
            >
              <PackageCheck size={18} className="text-[#EA580C]" />
              Order Management
            </Link>
            <Link
              href="/dashboard/seller/return"
              className={linkStyle("/dashboard/seller/return")}
            >
              <ClipboardList size={18} className="text-[#EA580C]" />
              Return & Refund
            </Link>
            <Link
              href="/dashboard/seller/analytics"
              className={linkStyle("/dashboard/seller/analytics")}
            >
              <ChartLine size={18} className="text-[#EA580C]" />
              Analytics
            </Link>
            <Link
              href="/dashboard/seller/notifications"
              className={linkStyle("/dashboard/seller/notifications")}
            >
              <FaBell size={18} className="text-[#EA580C]" />
              Notifications
            </Link>
          </div>

          <div>
            <p className="text-xs uppercase font-semibold text-gray-500 mb-2 tracking-wide">
              Pricing & Discounts
            </p>
            <Link
              href="/dashboard/seller/coupons"
              className={linkStyle("/dashboard/seller/coupons")}
            >
              <Percent size={18} className="text-[#EA580C]" />
              Discount Coupons
            </Link>
          </div>

          <div>
            <p className="text-xs uppercase font-semibold text-gray-500 mb-2 tracking-wide">
              Settings
            </p>
            <Link
              href="/dashboard/seller/profile"
              className={linkStyle("/dashboard/seller/profile")}
            >
              <Settings size={18} className="text-[#EA580C]" />
              Profile Settings
            </Link>
          </div>
        </nav>

        <div className="mt-auto pt-4 px-4 pb-4 border-t border-gray-200 flex-shrink-0">
          <button 
            onClick={() => {
              handleUserLogout(dispatch);
            }}
            className="flex items-center gap-3 px-3 py-2 w-full text-sm font-medium text-red-500 hover:bg-red-50 rounded-md transition"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
};

export default SellerSidebar;
