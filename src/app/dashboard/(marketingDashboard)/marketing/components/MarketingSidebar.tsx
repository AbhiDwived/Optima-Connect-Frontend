"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LayoutDashboard, Star, X, LogOut } from "lucide-react";
import { useDispatch } from "react-redux";
import { handleUserLogout } from "@/app/lib/utils/logoutApi";
import { NAV_GROUPS, ALL_NAV_LINKS } from "../lib/navGroups";
import { useFavorites } from "../lib/useFavorites";

interface MarketingSidebarProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

const MarketingSidebar = ({ isOpen, setIsOpen }: MarketingSidebarProps) => {
  const pathname = usePathname();
  const dispatch = useDispatch();
  const { favorites, isFavorite, toggleFavorite } = useFavorites();

  const favoriteLinks = ALL_NAV_LINKS.filter((l) => favorites.includes(l.href));

  const linkStyle = (href: string) =>
    `flex items-center justify-between gap-3 px-3 py-2 rounded-md font-medium text-sm transition ${
      pathname === href
        ? "bg-[#F6550C]/10 text-[#F6550C]"
        : "text-gray-700 hover:bg-gray-100"
    }`;

  return (
    <>
      <div
        className={`fixed inset-0 top-[57px] bg-black/30 z-20 transition-opacity duration-300 md:hidden ${
          isOpen ? "opacity-100 visible" : "opacity-0 invisible"
        }`}
        onClick={() => setIsOpen(false)}
      ></div>

      <aside
        className={`fixed top-[57px] left-0 h-[calc(100vh-57px)] w-64 z-30 bg-white shadow-md transform transition-transform duration-300 ease-in-out flex flex-col ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0`}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b flex-shrink-0">
          <h2 className="text-lg font-bold text-[#F6550C]">Marketing Guru</h2>
          <button
            onClick={() => setIsOpen(false)}
            className="md:hidden text-gray-500 hover:text-gray-700"
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-6 text-sm font-medium text-gray-700 overflow-y-auto">
          <div>
            <p className="text-xs uppercase font-semibold text-gray-500 mb-2 tracking-wide">
              Overview
            </p>
            <Link
              href="/dashboard/marketing"
              className={linkStyle("/dashboard/marketing")}
            >
              <span className="flex items-center gap-3">
                <LayoutDashboard size={18} className="text-[#EA580C] shrink-0" />
                <span className="whitespace-nowrap">Dashboard</span>
              </span>
            </Link>
          </div>

          {favoriteLinks.length > 0 && (
            <div>
              <p className="text-xs uppercase font-semibold text-gray-500 mb-2 tracking-wide">
                Favorites
              </p>
              <div className="space-y-1">
                {favoriteLinks.map(({ href, label, icon: Icon }) => (
                  <Link key={href} href={href} className={linkStyle(href)} title={label}>
                    <span className="flex items-center gap-3">
                      <Icon size={18} className="text-[#EA580C] shrink-0" />
                      <span className="whitespace-nowrap">{label}</span>
                    </span>
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        toggleFavorite(href);
                      }}
                      className="shrink-0 text-[#F39C12] hover:scale-110 transition-transform"
                      title="Remove from favorites"
                    >
                      <Star size={14} fill="currentColor" />
                    </button>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="text-xs uppercase font-semibold text-gray-500 mb-2 tracking-wide">
                {group.label}
              </p>
              <div className="space-y-1">
                {group.links.map(({ href, label, icon: Icon, soon }) => (
                  <Link
                    key={href}
                    href={href}
                    className={`${linkStyle(href)} group`}
                    title={label}
                  >
                    <span className="flex items-center gap-3">
                      <Icon size={18} className="text-[#EA580C] shrink-0" />
                      <span className="whitespace-nowrap">{label}</span>
                    </span>
                    <span className="flex items-center gap-1 shrink-0">
                      {soon && (
                        <span className="text-[10px] font-semibold text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
                          Soon
                        </span>
                      )}
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          toggleFavorite(href);
                        }}
                        className={`opacity-0 group-hover:opacity-100 transition-opacity ${
                          isFavorite(href) ? "text-[#F39C12] opacity-100" : "text-gray-300 hover:text-gray-500"
                        }`}
                        title={isFavorite(href) ? "Remove from favorites" : "Add to favorites"}
                      >
                        <Star size={13} fill={isFavorite(href) ? "currentColor" : "none"} />
                      </button>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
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

export default MarketingSidebar;

