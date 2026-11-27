"use client";

import { useState, useEffect } from "react";
import { MoreVertical, Search, LogOut, Home, User } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useDispatch } from "react-redux";
import { useRouter } from "next/navigation";
import { logoutUser } from "@/app/lib/redux/features/authSlice";
import { handleUserLogout } from "@/app/lib/utils/logoutApi";
import NotificationBell from "@/app/(commonLayout)/components/shared/NotificationBell";

interface SellerNavbarProps {
  onMenuClick: () => void;
  onNotificationRead?: () => void;
}

const SellerNavbar = ({ onMenuClick, onNotificationRead }: SellerNavbarProps) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const dispatch = useDispatch();
  const router = useRouter();

  const userImage = ""; 
  const userName = "Seller"; 

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const toggleDropdown = () => {
    if (isMobile) setShowDropdown((prev) => !prev);
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-30 w-full bg-[#0A3D62] shadow-lg px-4 py-3 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="md:hidden text-white p-2 rounded hover:bg-gray-700 transition"
          aria-label="Toggle sidebar"
        >
          <MoreVertical size={24} />
        </button>

        <Link href="/" className="text-white font-bold text-xl tracking-wide hover:opacity-80 transition-opacity cursor-pointer">
          <span className="text-[#F39C12]">Industry</span>
          <span className="text-white">Guru</span>
          <span className="text-[#F6550C] ml-2">Seller</span>
        </Link>
      </div>

      <div className="flex items-center gap-4 relative">
        <div className="hidden md:flex items-center bg-white bg-opacity-20 px-3 py-1 rounded-md">
          <Search size={18} className="text-white mr-2" />
          <input
            type="text"
            placeholder="Search"
            className="bg-transparent outline-none text-sm w-36 placeholder-white text-white"
          />
        </div>

        <NotificationBell className="text-white hover:text-[#F39C12] transition" onNotificationRead={onNotificationRead} />

        <div
          className="relative"
          onMouseEnter={() => !isMobile && setShowDropdown(true)}
          onMouseLeave={() => !isMobile && setShowDropdown(false)}
        >
          <div className="flex flex-col items-end">
            <div
              onClick={toggleDropdown}
              className="w-9 h-9 rounded-full border-2 border-[#F39C12] cursor-pointer overflow-hidden flex items-center justify-center bg-gray-200 text-sm font-bold text-[#F39C12]"
              title="Profile"
            >
              {userImage ? (
                <Image
                  src={userImage}
                  alt="User avatar"
                  title="User avatar"
                  fill
                  className="object-cover"
                  unoptimized
                />
              ) : (
                userName[0]
              )}
            </div>

            {showDropdown && (
              <div
                className="mt-9 w-44 z-50 bg-white divide-y divide-gray-100 rounded-lg shadow-lg dark:bg-gray-700 absolute right-0"
                role="menu"
                aria-labelledby="dropdown-button"
              >
                <ul className="py-2 text-sm text-gray-700 dark:text-gray-200">
                  <li>
                    <Link
                      href="/"
                      role="menuitem"
                      className="block px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-600 dark:hover:text-white transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <Home size={16} className="text-[#F39C12]" />
                        <span>Go to Home</span>
                      </div>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/dashboard/seller/profile"
                      role="menuitem"
                      onClick={() => setShowDropdown(false)}
                      className="block px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-600 dark:hover:text-white transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <User size={16} className="text-[#F39C12]" />
                        <span>Manage Profile</span>
                      </div>
                    </Link>
                  </li>
                  <li>
                    <button
                      onClick={() => {
                        handleUserLogout(dispatch);
                      }}
                      role="menuitem"
                      className="block w-full text-left px-4 py-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-600 dark:hover:text-white transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <LogOut size={16} />
                        <span>Logout</span>
                      </div>
                    </button>
                  </li>
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default SellerNavbar;
