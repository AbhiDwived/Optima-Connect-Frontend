"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Search, PackageOpen, Loader2, X } from "lucide-react";
import Image from "next/image";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";
import { trackSearchQuery, dispatchTelemetryEvent } from "@/app/lib/tracker";

interface SuggestionProduct {
  _id: string;
  name: string;
  price?: number;
  discountPrice?: number;
  category?: string | { name?: string };
  sku?: string;
  urlSlug?: string;
  productImages?: string[];
}

const SearchBar = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<SuggestionProduct[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);

  const router = useRouter();
  const desktopSearchRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);
  const desktopInputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);

  // Focus mobile input on modal open
  useEffect(() => {
    if (showSearch) {
      mobileInputRef.current?.focus();
      setIsOpen(true);
    }
  }, [showSearch]);

  // Fetch suggestions with debounce & abort controller
  const fetchSuggestions = useCallback((query: string, signal: AbortSignal) => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSuggestions([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const apiBase = (process.env.NEXT_PUBLIC_API_URL || "https://api.optimaconnect.in/api").replace(/\/+$/, "");
    const url = `${apiBase}/product/search-suggestions?query=${encodeURIComponent(trimmed)}`;

    fetch(url, { signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        const list: SuggestionProduct[] = Array.isArray(data)
          ? data
          : Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data?.suggestions)
          ? data.suggestions
          : [];
        setSuggestions(list);
        setSelectedIndex(-1);
        setIsLoading(false);
      })
      .catch((err) => {
        if (err?.name !== "AbortError") {
          setSuggestions([]);
          setIsLoading(false);
        }
      });
  }, []);

  useEffect(() => {
    const trimmed = searchTerm.trim();
    if (!trimmed) {
      setSuggestions([]);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      fetchSuggestions(trimmed, controller.signal);
    }, 250);

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [searchTerm, fetchSuggestions]);

  // Handle outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const insideDesktop = desktopSearchRef.current?.contains(target);
      const insideMobile = mobileSearchRef.current?.contains(target);

      if (!insideDesktop && !insideMobile) {
        setIsOpen(false);
        setShowSearch(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearch = () => {
    const trimmed = searchTerm.trim();
    if (trimmed) {
      setIsOpen(false);
      setShowSearch(false);
      trackSearchQuery(trimmed);
      router.push(`/search?query=${encodeURIComponent(trimmed)}`);
    }
  };

  const handleSelectSuggestion = (product: SuggestionProduct) => {
    setIsOpen(false);
    setShowSearch(false);
    dispatchTelemetryEvent({
      eventType: "productClick",
      metadata: {
        productId: product._id,
        productName: product.name,
        fromSearchQuery: searchTerm.trim() || undefined,
        source: "search_suggestions",
      },
    });
    setSearchTerm("");
    const slug =
      product.urlSlug ||
      product.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") ||
      product._id;
    router.push(`/product/${slug}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || suggestions.length === 0) {
      if (e.key === "Enter") handleSearch();
      return;
    }

    const maxIndex = Math.min(suggestions.length, 10) - 1;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < maxIndex ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : maxIndex));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (selectedIndex >= 0 && selectedIndex <= maxIndex) {
        handleSelectSuggestion(suggestions[selectedIndex]);
      } else {
        handleSearch();
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  const renderCategoryName = (category?: string | { name?: string }) => {
    if (!category) return "General";
    if (typeof category === "string") return category;
    return category.name || "General";
  };

  const renderDropdown = () => {
    if (!isOpen || !searchTerm.trim()) return null;

    return (
      <div className="absolute top-full left-0 mt-2 w-full min-w-[280px] xl:min-w-[340px] bg-white border border-gray-200 rounded-2xl shadow-2xl z-50 max-h-[85vh] md:max-h-[680px] flex flex-col overflow-hidden animate-in fade-in-50 duration-150">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center gap-2.5 px-4 py-8 text-center text-gray-500">
            <Loader2 size={24} className="animate-spin text-[#ff6600]" />
            <p className="text-xs font-medium text-gray-600">Searching products...</p>
          </div>
        ) : suggestions.length > 0 ? (
          <div className="flex flex-col h-full overflow-hidden">
            <div className="px-4 py-2.5 bg-gray-50/90 border-b border-gray-100 flex items-center justify-between text-xs text-gray-500 font-semibold shrink-0">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#ff6600] animate-pulse"></span>
                Product Suggestions
              </span>
              <span className="bg-orange-100 text-[#ff6600] px-2 py-0.5 rounded-full text-[11px] font-bold">
                {Math.min(suggestions.length, 10)} Results
              </span>
            </div>

            <ul className="divide-y divide-gray-100 overflow-y-auto max-h-[75vh] md:max-h-[580px] overscroll-contain">
              {suggestions.slice(0, 10).map((product, index) => {
                const isSelected = selectedIndex === index;
                const displayPrice = product.price ?? 0;
                const hasDiscount = product.discountPrice && product.discountPrice < displayPrice;

                return (
                  <li
                    key={product._id || index}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelectSuggestion(product);
                    }}
                    onMouseEnter={() => setSelectedIndex(index)}
                    className={`flex items-center gap-3 px-3.5 py-2 cursor-pointer transition group ${
                      isSelected ? "bg-orange-50/90" : "hover:bg-orange-50/60"
                    }`}
                  >
                    <div className="relative h-10 w-10 flex-shrink-0 rounded-lg bg-gray-50 border border-gray-200/70 overflow-hidden">
                      {product.productImages?.[0] ? (
                        <Image
                          src={getOptimizedImageUrl(product.productImages[0], '400')}
                          alt={product.name || "Product"}
                          title={product.name || "Product"}
                          fill
                          sizes="40px"
                          className="object-contain p-0.5 group-hover:scale-105 transition duration-200"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-400">
                          <PackageOpen size={18} />
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col flex-grow min-w-0">
                      <p
                        className={`text-xs font-semibold line-clamp-1 leading-snug transition ${
                          isSelected ? "text-[#ff6600]" : "text-gray-800 group-hover:text-[#ff6600]"
                        }`}
                        title={product.name}
                      >
                        {product.name}
                      </p>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <span className="text-[11px] text-gray-400 truncate">
                          {renderCategoryName(product.category)}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0 text-xs">
                          {hasDiscount ? (
                            <>
                              <span className="text-gray-400 line-through text-[11px]">
                                ₹{displayPrice.toLocaleString()}
                              </span>
                              <span className="text-[#ff6600] font-bold text-xs">
                                ₹{product.discountPrice?.toLocaleString()}
                              </span>
                            </>
                          ) : (
                            <span className="text-[#ff6600] font-bold text-xs">
                              ₹{displayPrice.toLocaleString()}
                            </span>
                          )}
                          <span className="text-[10px] text-gray-500">+ GST</span>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div
              onMouseDown={(e) => {
                e.preventDefault();
                handleSearch();
              }}
              className="p-3 text-center text-xs font-bold text-[#ff6600] bg-orange-50/70 hover:bg-orange-100 cursor-pointer border-t border-gray-200 transition flex items-center justify-center gap-2 shrink-0 shadow-inner"
            >
              <Search size={14} />
              <span>View all results for &quot;{searchTerm}&quot;</span>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 px-4 py-8 text-center text-gray-500">
            <PackageOpen size={32} className="text-gray-400" />
            <p className="text-sm font-medium">No products found</p>
            <p className="text-xs text-gray-400">Try a different search term</p>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Desktop Search Bar */}
      <div
        className="hidden lg:flex w-full min-w-[200px] max-w-[280px] xl:max-w-[340px] relative"
        ref={desktopSearchRef}
      >
        <input
          ref={desktopInputRef}
          id="desktop-search-input"
          name="search"
          type="text"
          placeholder="Search Products..."
          value={searchTerm}
          onFocus={() => {
            setIsOpen(true);
            if (searchTerm.trim() && suggestions.length === 0 && !isLoading) {
              const controller = new AbortController();
              fetchSuggestions(searchTerm.trim(), controller.signal);
            }
          }}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className="pl-11 pr-8 py-2.5 h-11 min-h-[44px] w-full rounded-full bg-white border-0 focus:outline-none focus:ring-2 focus:ring-[#ff6600] text-gray-700 placeholder-gray-400 text-sm shadow-sm transition"
        />

        <button
          onClick={handleSearch}
          type="button"
          aria-label="Search"
          className="absolute left-1.5 top-1/2 -translate-y-1/2 bg-[#ff6600] text-white w-9 h-9 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full hover:bg-[#e55a00] transition shadow"
        >
          <Search size={14} />
        </button>

        {searchTerm && (
          <button
            type="button"
            onClick={() => {
              setSearchTerm("");
              setSuggestions([]);
              setIsOpen(false);
              desktopInputRef.current?.focus();
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
            aria-label="Clear search"
          >
            <X size={14} />
          </button>
        )}

        {renderDropdown()}
      </div>

      {/* Mobile & Tablet Search Trigger Button */}
      <button
        className="lg:hidden mr-1 sm:mr-2 flex items-center justify-center text-white bg-[#F85606] hover:bg-[#e04d00] rounded-full w-11 h-11 min-w-[44px] min-h-[44px] p-2 shadow transition transform hover:scale-105 border border-white cursor-pointer"
        onClick={() => setShowSearch(!showSearch)}
        aria-label={showSearch ? "Close search" : "Open search"}
      >
        <Search size={18} className="sm:w-[20px] sm:h-[20px]" />
      </button>

      {/* Mobile & Tablet Search Overlay */}
      {showSearch && (
        <div
          className="absolute top-[var(--navbar-height)] left-0 right-0 px-3 sm:px-4 pt-2 z-50 transition-all duration-300 ease-out translate-y-0 opacity-100 lg:hidden"
          ref={mobileSearchRef}
        >
          <div className="relative w-full">
            <input
              ref={mobileInputRef}
              id="mobile-search-input"
              name="mobileSearch"
              type="text"
              placeholder="Search Products..."
              value={searchTerm}
              onFocus={() => {
                setIsOpen(true);
                if (searchTerm.trim() && suggestions.length === 0 && !isLoading) {
                  const controller = new AbortController();
                  fetchSuggestions(searchTerm.trim(), controller.signal);
                }
              }}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setIsOpen(true);
              }}
              onKeyDown={handleKeyDown}
              className="pl-12 pr-10 py-2.5 rounded-full border border-gray-300 w-full focus:outline-none focus:ring-2 focus:ring-[#F85606] text-gray-800 placeholder-gray-500 text-sm shadow-md bg-white"
            />

            <button
              onClick={handleSearch}
              type="button"
              aria-label="Search"
              className="absolute left-1 top-1/2 transform -translate-y-1/2 bg-white text-[#F85606] border border-[#F85606] w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full shadow hover:bg-[#F85606] hover:text-white transition duration-200 cursor-pointer"
            >
              <Search size={16} />
            </button>

            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setSuggestions([]);
                  mobileInputRef.current?.focus();
                }}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {renderDropdown()}
        </div>
      )}
    </>
  );
};

export default SearchBar;

