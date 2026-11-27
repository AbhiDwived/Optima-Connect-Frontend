"use client";

import { useState, useEffect, useRef } from "react";
import { MoreVertical, Search, LogOut, Home, User } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useDispatch } from "react-redux";
import { useRouter } from "next/navigation";
import { handleUserLogout } from "@/app/lib/utils/logoutApi";
import NotificationBell from "@/app/(commonLayout)/components/shared/NotificationBell";
import { marketingApi } from "../lib/marketingApi";
import { ALL_NAV_LINKS, NavLink } from "../lib/navGroups";
import { MarketingSearchResult } from "@/app/types/marketing.types";

interface MarketingNavbarProps {
  onMenuClick: () => void;
  onNotificationRead?: () => void;
}

const MarketingNavbar = ({ onMenuClick, onNotificationRead }: MarketingNavbarProps) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const dispatch = useDispatch();
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [pageMatches, setPageMatches] = useState<NavLink[]>([]);
  const [recordMatches, setRecordMatches] = useState<MarketingSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  const userImage = "";
  const userName = "Marketing";

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setPageMatches([]);
      setRecordMatches([]);
      return;
    }

    setPageMatches(
      ALL_NAV_LINKS.filter((l) => l.label.toLowerCase().includes(q.toLowerCase())).slice(0, 5)
    );

    setSearching(true);
    const timeout = setTimeout(() => {
      marketingApi
        .get("/search", { params: { q } })
        .then((res) => setRecordMatches(res.data.data))
        .catch(() => setRecordMatches([]))
        .finally(() => setSearching(false));
    }, 300);

    return () => clearTimeout(timeout);
  }, [query]);

  const toggleDropdown = () => {
    if (isMobile) setShowDropdown((prev) => !prev);
  };

  const goTo = (href: string) => {
    setSearchOpen(false);
    setQuery("");
    router.push(href);
  };

  const hasResults = pageMatches.length > 0 || recordMatches.length > 0;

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

        <Link
          href="/dashboard/marketing"
          className="text-white font-bold text-xl tracking-wide hover:opacity-80 transition-opacity cursor-pointer"
        >
          <span className="text-[#F39C12]">Industry</span>
          <span className="text-white">Guru</span>
          <span className="text-[#F6550C] ml-2">Marketing</span>
        </Link>
      </div>

      <div className="flex items-center gap-4 relative">
        <div ref={searchBoxRef} className="hidden md:block relative">
          <div className="flex items-center bg-white bg-opacity-20 px-3 py-1 rounded-md">
            <Search size={18} className="text-white mr-2 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setSearchOpen(true)}
              placeholder="Search marketing modules, tasks..."
              className="bg-transparent outline-none text-sm w-56 placeholder-white text-white"
            />
          </div>

          {searchOpen && query.trim().length >= 2 && (
            <div className="absolute right-0 mt-2 w-80 max-h-96 overflow-y-auto bg-white rounded-lg shadow-xl border border-gray-200 z-50">
              {searching && !hasResults && (
                <p className="px-4 py-3 text-sm text-gray-400">Searching...</p>
              )}
              {!searching && !hasResults && (
                <p className="px-4 py-3 text-sm text-gray-400">No matches for &quot;{query}&quot;</p>
              )}
              {pageMatches.length > 0 && (
                <div className="py-2">
                  <p className="px-4 pb-1 text-[10px] font-semibold uppercase text-gray-400">Pages</p>
                  {pageMatches.map((p) => (
                    <button
                      key={p.href}
                      onClick={() => goTo(p.href)}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              )}
              {recordMatches.length > 0 && (
                <div className="py-2 border-t border-gray-100">
                  <p className="px-4 pb-1 text-[10px] font-semibold uppercase text-gray-400">Records</p>
                  {recordMatches.map((r, i) => (
                    <button
                      key={`${r.module}-${i}`}
                      onClick={() => goTo(r.href)}
                      className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
                    >
                      <span className="text-gray-800">{r.label}</span>
                      <span className="ml-2 text-xs text-gray-400">
                        {r.module}
                        {r.sublabel ? ` · ${r.sublabel}` : ""}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <NotificationBell
          className="text-white hover:text-[#F39C12] transition"
          onNotificationRead={onNotificationRead}
        />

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
                className="mt-9 w-44 z-50 bg-white divide-y divide-gray-100 rounded-lg shadow-lg absolute right-0"
                role="menu"
                aria-labelledby="dropdown-button"
              >
                <ul className="py-2 text-sm text-gray-700">
                  <li>
                    <Link
                      href="/"
                      role="menuitem"
                      onClick={() => setShowDropdown(false)}
                      className="block px-4 py-2 hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <Home size={16} className="text-[#F39C12]" />
                        <span>Go to Home</span>
                      </div>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/dashboard/marketing/settings"
                      role="menuitem"
                      onClick={() => setShowDropdown(false)}
                      className="block px-4 py-2 hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <User size={16} className="text-[#F39C12]" />
                        <span>Settings</span>
                      </div>
                    </Link>
                  </li>
                  <li>
                    <button
                      onClick={() => {
                        handleUserLogout(dispatch);
                      }}
                      role="menuitem"
                      className="block w-full text-left px-4 py-2 text-red-500 hover:bg-red-50 transition-colors"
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

export default MarketingNavbar;

