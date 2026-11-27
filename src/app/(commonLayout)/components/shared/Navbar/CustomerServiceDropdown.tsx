"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Headphones, ChevronDown } from "lucide-react";

const navLinkClass =
  "relative flex items-center gap-1.5 text-white text-sm font-medium hover:text-white/90 transition-colors group";

const MENU_ITEMS = [
  { href: "/contact", label: "Contact Us" },
  { href: "/faq", label: "FAQs" },
  { href: "/shipping-policy", label: "Shipping Policy" },
  { href: "/return-policy", label: "Return & Refund Policy" },
];

export default function CustomerServiceDropdown() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div
      className="relative group"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      <button
        className={`${navLinkClass} cursor-pointer min-h-[44px]`}
        aria-haspopup="true"
        aria-expanded={isOpen}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <Headphones className="w-4 h-4 shrink-0" strokeWidth={2} />
        <span>Customer Service</span>
        <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-90" />
      </button>

      {isOpen && (
        <div
          className="absolute top-full left-0 mt-2 w-56 bg-white rounded-lg border border-gray-200 shadow-xl z-50 p-2 space-y-1"
          role="menu"
        >
          {MENU_ITEMS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              prefetch={false}
              className="block px-3 py-2.5 text-sm text-gray-700 hover:text-[#ff6600] hover:bg-orange-50 rounded-md transition-colors min-h-[44px] flex items-center"
              role="menuitem"
            >
              {label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
