"use client";

import { useEffect, useState } from "react";
import { Filter, X } from "lucide-react";
import ListingFilters, { type BrandOption, type ListingFacets, type ListingFilterValue } from "./ListingFilters";
import type { CategoryTreeNode } from "@/lib/catalog/categoryTree";

/** "Filters" button for phones and tablets (below lg) that opens the listing filters in a side drawer. */
export default function MobileListingFilters(props: {
  tree: CategoryTreeNode[];
  facets: ListingFacets | null;
  allBrands: BrandOption[];
  value: ListingFilterValue;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 border border-gray-300 px-3 py-1.5 rounded-lg bg-white shadow-sm text-xs font-semibold text-gray-800"
      >
        <Filter size={14} /> Filters
      </button>
      {open && <div className="fixed inset-0 bg-black/40 z-[70]" onClick={() => setOpen(false)} />}
      <div
        className={`fixed top-0 left-0 h-full w-[72%] max-w-[280px] bg-white z-[71] flex flex-col shadow-2xl transition-transform duration-300 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-hidden={!open}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b shrink-0">
          <span className="font-semibold text-gray-800">Filters</span>
          <button onClick={() => setOpen(false)} aria-label="Close filters">
            <X size={20} className="text-gray-600" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {open && <ListingFilters {...props} hideHeading onNavigate={() => setOpen(false)} />}
        </div>
      </div>
    </div>
  );
}
