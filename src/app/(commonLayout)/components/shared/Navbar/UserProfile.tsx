"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { logoutUser } from "@/app/lib/redux/features/authSlice";
import { RootState } from "@/app/lib/redux/store";
import { handleUserLogout } from "@/app/lib/utils/logoutApi";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";
import {
  LogIn,
  UserPlus,
  User,
  LogOut,
  ShoppingCart,
  PackageCheck,
  LayoutDashboard,
  Store,
  BarChart2,
  Settings,
  Plus,
  Users,
  ClipboardList,
  Home,
  ShoppingBasket,
  FileWarning,
  PlusCircle,
  CalendarCheck,
  BadgeCheck,
  UserCheck,
  LayoutDashboardIcon,
} from "lucide-react";

const UserProfile = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [sellerSlug, setSellerSlug] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const user = useSelector((state: RootState) => state.auth.user);

  const resolveUserPhoto = (photo?: string) => {
    if (!photo) return "https://img.icons8.com/ios-glyphs/30/user--v1.png";
    return getOptimizedImageUrl(photo, '400') || photo;
  };

  const [imgSrc, setImgSrc] = useState(resolveUserPhoto(user?.photo));

  useEffect(() => {
    setImgSrc(resolveUserPhoto(user?.photo));
  }, [user?.photo]);

  const handleLogout = () => {
    setIsOpen(false);
    handleUserLogout(dispatch);
  };

  const handleToggle = () => {
    setIsOpen(!isOpen);
  };

  const handleLinkClick = () => {
    setIsOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (!isOpen || !user?.email || user.role !== "seller" || sellerSlug) return;

    const fetchSellerProfile = async () => {
      if (typeof window !== "undefined") {
        const cachedSlug = sessionStorage.getItem(`sellerSlug_${user.email}`);
        if (cachedSlug !== null) {
          setSellerSlug(cachedSlug);
          return;
        }
      }

      try {
        const { default: axios } = await import("axios");
        const res = await axios.get(
          `${process.env.NEXT_PUBLIC_API_URL}/seller/profile/${user.email}`
        );
        const slug = res.data?.data?.brand?.slug || "";
        setSellerSlug(slug);
        if (typeof window !== "undefined") {
          sessionStorage.setItem(`sellerSlug_${user.email}`, slug);
        }
      } catch (error: any) {
        if (error?.response?.status !== 404) {
        }
      }
    };

    fetchSellerProfile();
  }, [isOpen, user?.email, user?.role, sellerSlug]);

  return (
    <div ref={dropdownRef} className="relative hidden lg:block">
      <button
        onClick={handleToggle}
        tabIndex={0}
        className="flex items-center justify-center w-12 h-12 min-w-[48px] min-h-[48px] rounded-full border-2 border-white bg-[#ff6600] overflow-hidden hover:bg-[#e55a00] transition shrink-0 cursor-pointer"
        aria-label="User menu"
      >
        {mounted && user?.photo ? (
          <Image
            src={imgSrc}
            alt={user?.name ? `${user.name} Profile` : "User Profile"}
            title={user?.name ? `${user.name} Profile` : "User Profile"}
            width={40}
            height={40}
            unoptimized={!imgSrc.includes('cloudfront.net') && !imgSrc.includes('industryguru.s3')}
            className="w-full h-full object-cover"
            onError={() =>
              setImgSrc("https://img.icons8.com/ios-glyphs/30/user--v1.png")
            }
          />
        ) : (
          <User className="w-5 h-5 text-white" strokeWidth={2} />
        )}
      </button>

      {isOpen && (
        <ul
          tabIndex={0}
          className="absolute right-0 top-full mt-3 w-48 z-50 bg-white text-black rounded-lg shadow-lg"
        >
          {user ? (
            <>
              <li>
                <Link
                  href={user?.role === "seller" ? "/seller/profile" : "/profile"}
                  prefetch={false}
                  onClick={handleLinkClick}
                  className="hover:bg-gray-100 p-2 rounded-lg flex items-center gap-2"
                >
                  <UserCheck className="w-5 h-5 text-[#EA580C]" />
                  Profile
                </Link>
              </li>

              {user?.role === "admin" && (
                <>
                  <li>
                    <Link
                      href="/dashboard/admin"
                      prefetch={false}
                      onClick={handleLinkClick}
                      className="hover:bg-gray-100 p-2 rounded-lg flex items-center gap-2"
                    >
                      <LayoutDashboardIcon className="w-5 h-5 text-[#EA580C]" />
                      Dashboard
                    </Link>
                  </li>
                </>
              )}

              {user?.role === "seller" && (
                <>
                  <li>
                    <Link
                      href="/dashboard/seller"
                      prefetch={false}
                      onClick={handleLinkClick}
                      className="hover:bg-gray-100 p-2 rounded-lg flex items-center gap-2"
                    >
                      <LayoutDashboardIcon className="w-5 h-5 text-[#EA580C]" />
                      Dashboard
                    </Link>
                  </li>
                </>
              )}

              {user?.role === "user" && (
                <>
                  <li>
                    <Link
                      href="/products"
                      prefetch={false}
                      onClick={handleLinkClick}
                      className="hover:bg-gray-100 p-2 rounded-lg flex items-center gap-2"
                    >
                      <ShoppingBasket className="w-5 h-5 text-[#EA580C]" />
                      Product
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/cart"
                      prefetch={false}
                      onClick={handleLinkClick}
                      className="hover:bg-gray-100 p-2 rounded-lg flex items-center gap-2"
                    >
                      <ShoppingCart className="w-5 h-5 text-[#EA580C]" />
                      Shopping Cart
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/cart/checkout"
                      prefetch={false}
                      onClick={handleLinkClick}
                      className="hover:bg-gray-100 p-2 rounded-lg flex items-center gap-2"
                    >
                      <PackageCheck className="w-5 h-5 text-[#EA580C]" />
                      Checkout
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/order-history"
                      prefetch={false}
                      onClick={handleLinkClick}
                      className="hover:bg-gray-100 p-2 rounded-lg flex items-center gap-2"
                    >
                      <ClipboardList className="w-5 h-5 text-[#EA580C]" />
                      Order History
                    </Link>
                  </li>
                </>
              )}

              <li>
                <button
                  onClick={handleLogout}
                  className="hover:bg-gray-100 p-2 rounded-lg flex items-center gap-2"
                >
                  <LogOut className="w-5 h-5 text-[#EA580C]" />
                  Logout
                </button>
              </li>
            </>
          ) : (
            <>
              <li>
                <Link
                  href="/login"
                  prefetch={false}
                  onClick={handleLinkClick}
                  className="hover:bg-gray-100 p-2 rounded-lg flex items-center gap-2"
                >
                  <LogIn className="w-5 h-5 text-[#EA580C]" />
                  Login
                </Link>
              </li>
              <li>
                <Link
                  href="/register"
                  prefetch={false}
                  onClick={handleLinkClick}
                  className="hover:bg-gray-100 p-2 rounded-lg flex items-center gap-2"
                >
                  <UserPlus className="w-5 h-5 text-[#EA580C]" />
                  Register
                </Link>
              </li>
            </>
          )}
        </ul>
      )}
    </div>
  );
};

export default UserProfile;
