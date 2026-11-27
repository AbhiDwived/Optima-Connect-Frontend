"use client";

import React, { useState, useMemo } from "react";
import { HiChevronDown, HiChevronUp } from "react-icons/hi2";
import { SlidersHorizontal } from "lucide-react";
import { normalizeProductSpecs, NormalizedSpec } from "@/lib/utils/productHighlights";

interface Specification {
  key: string;
  value: string;
}

interface ProductSpecificationsProps {
  specifications?: Specification[];
  description?: string;
  className?: string;
  limit?: number;
}

export const ProductSpecifications: React.FC<ProductSpecificationsProps> = ({
  specifications,
  description,
  className = "",
  limit = 6,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const validSpecs = useMemo(() => {
    let raw = specifications && Array.isArray(specifications) ? specifications : [];
    let normalized = normalizeProductSpecs(raw);

    // If normalized specs are empty, attempt fallback extraction from description
    if (normalized.length === 0 && description && typeof description === "string") {
      const extracted: Specification[] = [];
      const lines = description.split(/[\n•-]/).map((l) => l.trim()).filter(Boolean);
      for (const line of lines) {
        if (/^technical specifications/i.test(line)) continue;
        if (line.includes(":")) {
          const [k, ...v] = line.split(":");
          if (k.trim().length > 1 && k.trim().length < 40 && v.join(":").trim().length > 0) {
            extracted.push({ key: k.trim(), value: v.join(":").trim() });
          }
        } else {
          const numMatch = line.match(/^([A-Za-z][a-zA-Z\s/(),.-]*?[A-Za-z)])\s+([0-9±].*)$/);
          if (numMatch && numMatch[1].length < 35) {
            extracted.push({ key: numMatch[1].trim(), value: numMatch[2].trim() });
          }
        }
      }
      if (extracted.length > 0) {
        normalized = normalizeProductSpecs(extracted);
      }
    }

    return normalized;
  }, [specifications, description]);

  if (validSpecs.length === 0) {
    return null;
  }

  const COLLAPSE_LIMIT = limit;
  const hasMore = validSpecs.length > COLLAPSE_LIMIT;
  const visibleSpecs = isExpanded || !hasMore ? validSpecs : validSpecs.slice(0, COLLAPSE_LIMIT);

  return (
    <div className={`bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs ${className}`} id="specifications">
      <div className="bg-slate-50/80 px-4 py-3.5 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-orange-600" />
          <h2 className="text-base font-bold text-slate-900 tracking-tight">Product Specifications</h2>
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-700">
            {validSpecs.length} specs
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <tbody className="divide-y divide-slate-100">
            {visibleSpecs.map((spec, index) => (
              <tr
                key={index}
                className={`${index % 2 === 0 ? "bg-white" : "bg-slate-50/40"} hover:bg-orange-50/30 transition-colors`}
              >
                <td className="py-2.5 px-4 font-medium text-slate-700 w-1/3 sm:w-2/5 border-r border-slate-100 align-top">
                  {spec.key || "Specification"}
                </td>
                <td className="py-2.5 px-4 text-slate-800 font-normal align-top leading-relaxed whitespace-pre-line">
                  {spec.value}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {hasMore && (
        <div className="p-3 bg-slate-50/60 border-t border-slate-200 flex justify-center">
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600 hover:text-orange-700 px-4 py-1.5 rounded-lg hover:bg-orange-50 transition-colors cursor-pointer"
          >
            {isExpanded ? (
              <>
                <span>Show Less</span>
                <HiChevronUp className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                <span>Show All {validSpecs.length} Specifications</span>
                <HiChevronDown className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};

export default ProductSpecifications;
