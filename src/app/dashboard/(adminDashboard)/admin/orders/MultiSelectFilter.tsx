"use client";

import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Check, X, Search } from "lucide-react";

export interface FilterOption {
  label: string;
  value: string;
  count?: number;
  badgeColor?: string;
}

interface MultiSelectFilterProps {
  label: string;
  options: FilterOption[];
  selectedValues: string[];
  onChange: (selected: string[]) => void;
  placeholder?: string;
  searchable?: boolean;
  icon?: React.ReactNode;
}

export const MultiSelectFilter: React.FC<MultiSelectFilterProps> = ({
  label,
  options,
  selectedValues,
  onChange,
  placeholder = "Search...",
  searchable = true,
  icon,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const toggleOption = (value: string) => {
    if (selectedValues.includes(value)) {
      onChange(selectedValues.filter((v) => v !== value));
    } else {
      onChange([...selectedValues, value]);
    }
  };

  const selectAll = () => {
    const allFilteredValues = filteredOptions.map((opt) => opt.value);
    const combined = Array.from(new Set([...selectedValues, ...allFilteredValues]));
    onChange(combined);
  };

  const clearSelection = () => {
    if (searchQuery) {
      const currentFilteredSet = new Set(filteredOptions.map((opt) => opt.value));
      onChange(selectedValues.filter((v) => !currentFilteredSet.has(v)));
    } else {
      onChange([]);
    }
  };

  const filteredOptions = options.filter((opt) =>
    opt.label.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const isAllSelected =
    filteredOptions.length > 0 &&
    filteredOptions.every((opt) => selectedValues.includes(opt.value));

  return (
    <div className="relative inline-block text-left" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`inline-flex items-center justify-between gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-all duration-200 ${
          selectedValues.length > 0
            ? "bg-blue-50/80 border-blue-500 text-blue-800 font-semibold shadow-xs ring-1 ring-blue-500/20"
            : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400"
        }`}
      >
        <div className="flex items-center gap-1.5 truncate max-w-[160px] sm:max-w-[200px]">
          {icon && <span className="text-gray-500 shrink-0">{icon}</span>}
          <span className="truncate">{label}</span>
          {selectedValues.length > 0 && (
            <span className="inline-flex items-center justify-center px-1.5 py-0.5 text-[11px] font-bold bg-blue-600 text-white rounded-full min-w-[18px]">
              {selectedValues.length}
            </span>
          )}
        </div>
        <ChevronDown
          className={`w-4 h-4 transition-transform duration-200 text-gray-500 ${
            isOpen ? "rotate-180 text-blue-600" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 sm:left-auto z-50 mt-1.5 w-64 sm:w-72 bg-white rounded-xl shadow-xl border border-gray-200 py-2.5 animate-in fade-in zoom-in-95 duration-150">
          <div className="px-3 pb-2 border-b border-gray-100">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                {label}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={selectAll}
                  className="text-[11px] font-medium text-blue-600 hover:text-blue-800 hover:underline"
                >
                  All
                </button>
                <span className="text-gray-300 text-xs">|</span>
                <button
                  type="button"
                  onClick={clearSelection}
                  className="text-[11px] font-medium text-gray-500 hover:text-red-600 hover:underline"
                >
                  Clear
                </button>
              </div>
            </div>

            {searchable && options.length > 5 && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={placeholder}
                  className="w-full pl-8 pr-7 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="max-h-60 overflow-y-auto px-1 py-1 space-y-0.5">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => {
                const isSelected = selectedValues.includes(option.value);
                return (
                  <label
                    key={option.value}
                    onClick={() => toggleOption(option.value)}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-blue-50 text-blue-900 font-medium"
                        : "text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 pr-2">
                      <div
                        className={`w-4 h-4 rounded border flex items-center justify-center transition-colors shrink-0 ${
                          isSelected
                            ? "bg-blue-600 border-blue-600 text-white"
                            : "border-gray-300 bg-white"
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[2.5]" />}
                      </div>
                      {option.badgeColor && (
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${option.badgeColor}`}
                        />
                      )}
                      <span className="truncate">{option.label}</span>
                    </div>

                    {option.count !== undefined && (
                      <span
                        className={`text-[11px] px-1.5 py-0.5 rounded-full font-mono shrink-0 ${
                          isSelected
                            ? "bg-blue-200/60 text-blue-800 font-bold"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {option.count}
                      </span>
                    )}
                  </label>
                );
              })
            ) : (
              <div className="py-4 text-center text-xs text-gray-400">
                No matching options
              </div>
            )}
          </div>

          {selectedValues.length > 0 && (
            <div className="pt-2 px-3 border-t border-gray-100 mt-1 flex items-center justify-between text-[11px] text-gray-500">
              <span>{selectedValues.length} selected</span>
              <button
                type="button"
                onClick={() => onChange([])}
                className="text-red-500 hover:underline font-medium"
              >
                Reset
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
