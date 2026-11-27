"use client";

import { useState, useEffect } from "react";
import { MoreVertical, Search, LogOut, Home } from "lucide-react";
import Link from "next/link";
import { useDispatch } from "react-redux";
import { useRouter } from "next/navigation";
import { logoutUser } from "@/app/lib/redux/features/authSlice";
import { handleUserLogout } from "@/app/lib/utils/logoutApi";
import NotificationBell from "@/app/(commonLayout)/components/shared/NotificationBell";

interface AdminNavbarProps {
  onMenuClick: () => void;
}

const AdminNavbar = ({ onMenuClick }: AdminNavbarProps) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const dispatch = useDispatch();
  const router = useRouter();

  const userImage = ""; 
  const userName = "Admin"; 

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

        <Link href="/" className="flex items-center gap-2" aria-label="Optima Connect home">
          <span className="bg-white rounded-md px-2 py-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Optima Connect" width={120} height={38} className="h-8 w-auto" />
          </span>
          <span className="text-[#F47A20] font-bold text-lg">Admin</span>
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

        <NotificationBell className="text-white hover:text-[#F39C12] transition" />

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
                <img
                  src={userImage}
                  alt="User avatar"
                  title="User avatar"
                  className="w-full h-full object-cover"
                />
              ) : (
                userName[0]
              )}
            </div>

            {showDropdown && (
              <div
                className="mt-9 w-44 z-40 bg-white divide-y divide-gray-100 rounded-lg shadow-sm dark:bg-gray-700 absolute right-0"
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

export default AdminNavbar;
