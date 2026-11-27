import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PaginationMeta } from "../types/customerJourney.types";

interface CustomerJourneyPaginationProps {
  meta: PaginationMeta;
  onPageChange: (newPage: number) => void;
  onLimitChange: (newLimit: number) => void;
}

export const CustomerJourneyPagination: React.FC<CustomerJourneyPaginationProps> = ({
  meta,
  onPageChange,
  onLimitChange,
}) => {
  const { page, limit, total, totalPage } = meta;
  if (total <= 0) return null;

  const startRecord = (page - 1) * limit + 1;
  const endRecord = Math.min(page * limit, total);

  return (
    <div className="bg-white rounded-xl border border-gray-200 px-4 py-3 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-600">
      <div className="flex items-center gap-3">
        <span>
          Showing <strong className="font-semibold text-gray-900">{startRecord}</strong> to{" "}
          <strong className="font-semibold text-gray-900">{endRecord}</strong> of{" "}
          <strong className="font-semibold text-gray-900">{total}</strong> visitor journeys
        </span>

        <div className="hidden sm:flex items-center gap-1.5 pl-3 border-l border-gray-200">
          <span>Per page:</span>
          <select
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            className="border border-gray-200 rounded px-2 py-0.5 text-xs bg-gray-50 focus:outline-none cursor-pointer"
          >
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
            <option value={200}>200</option>
          </select>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-gray-500 mr-1">
          Page <strong>{page}</strong> of <strong>{Math.max(totalPage, 1)}</strong>
        </span>

        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
          aria-label="Previous Page"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPage}
          className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
          aria-label="Next Page"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
