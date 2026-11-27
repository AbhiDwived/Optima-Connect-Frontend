"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { IIndustrialHubData, INDEXED_CITY_SET } from "./[citySlug]/hubData";

interface IProps {
  hubs: IIndustrialHubData[];
}

const REGIONS = ["All", "North", "West", "South", "East", "Central"] as const;

export default function LocationsDirectoryClient({ hubs }: IProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRegion, setSelectedRegion] = useState<typeof REGIONS[number]>("All");

  const filteredHubs = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    return hubs
      .filter((hub) => {
        const matchesRegion = selectedRegion === "All" || hub.region === selectedRegion;
        const matchesSearch =
          !term ||
          hub.cityName.toLowerCase().includes(term) ||
          hub.state.toLowerCase().includes(term) ||
          hub.primaryIndustries.some((ind) => ind.toLowerCase().includes(term));
        return matchesRegion && matchesSearch;
      })
      .sort((a, b) => {
        const aKey = INDEXED_CITY_SET.has(a.slug) ? 1 : 0;
        const bKey = INDEXED_CITY_SET.has(b.slug) ? 1 : 0;
        return bKey - aKey;
      });
  }, [hubs, searchTerm, selectedRegion]);

  return (
    <div className="space-y-6">
      {/* Search & Filter Toolbar */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-gray-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by city, state, or industry (e.g. Pune, Morbi, Steel, Coimbatore)..."
              className="w-full pl-9 pr-4 py-2.5 text-xs sm:text-sm rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
            />
            <span className="absolute left-3 top-3 text-gray-400 text-sm">🔍</span>
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="absolute right-3 top-2.5 text-xs text-gray-400 hover:text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-full w-5 h-5 flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
          <div className="text-xs sm:text-sm font-semibold text-gray-500 shrink-0 text-right">
            Showing <span className="text-orange-700 font-bold">{filteredHubs.length}</span> of {hubs.length} Hubs
          </div>
        </div>

        {/* Region Pills */}
        <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-gray-100">
          <span className="text-xs font-semibold text-gray-500 mr-1 hidden sm:inline">Region:</span>
          {REGIONS.map((region) => {
            const count = region === "All" ? hubs.length : hubs.filter((h) => h.region === region).length;
            const isSelected = selectedRegion === region;
            return (
              <button
                key={region}
                type="button"
                onClick={() => setSelectedRegion(region)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? "bg-orange-600 text-white shadow-xs"
                    : "bg-gray-100 hover:bg-gray-200 text-gray-700"
                }`}
              >
                {region} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid of Industrial Hubs */}
      {filteredHubs.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-4">
          {filteredHubs.map((hub) => (
            <div
              key={hub.slug}
              className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-200 hover:border-orange-500 hover:shadow-sm transition-all flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <h3 className="text-base font-bold text-gray-900 group-hover:text-orange-700 transition-colors">
                    {hub.cityName}
                  </h3>
                  <div className="flex items-center gap-1 shrink-0">
                    {INDEXED_CITY_SET.has(hub.slug) && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 bg-orange-100 text-orange-800 rounded">
                        ★ Key Hub
                      </span>
                    )}
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 bg-gray-100 text-gray-600 rounded">
                      {hub.region}
                    </span>
                  </div>
                </div>
                <div className="text-xs text-gray-500 mb-2 font-medium">
                  {hub.state}
                </div>
                <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed mb-3">
                  {hub.heroTagline}
                </p>
                <div className="text-[11px] text-gray-500 space-y-1 mb-2">
                  <div>
                    <span className="font-semibold text-gray-700">Industries:</span>{" "}
                    <span className="text-gray-600">{hub.primaryIndustries.slice(0, 2).join(", ")}</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
                <span className="text-[11px] text-emerald-700 font-medium flex items-center gap-1">
                  <span>⚡</span> {hub.region === "North" || hub.region === "Central" ? "2–3 Days" : "3–4 Days"}
                </span>
                <Link
                  href={`/locations/${hub.slug}`}
                  prefetch={false}
                  className="font-bold text-orange-600 group-hover:text-orange-700 group-hover:underline inline-flex items-center gap-1"
                >
                  View City Hub &rarr;
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white p-8 rounded-2xl border border-gray-200 text-center">
          <p className="text-sm font-semibold text-gray-700 mb-1">No industrial hubs match &ldquo;{searchTerm}&rdquo;</p>
          <p className="text-xs text-gray-500 mb-4">
            Try searching by city name, state, or general industry (e.g. Auto, Steel, Pharma).
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchTerm("");
              setSelectedRegion("All");
            }}
            className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-semibold"
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
}

