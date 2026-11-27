"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import axios from "axios";
import toast from "react-hot-toast";
import { Plus, ShoppingCart, Check, ShieldCheck } from "lucide-react";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";
import { calculateFinalPrice, formatPrice } from "@/lib/utils/productUtils";

interface RecommendationItem {
  _id: string;
  name: string;
  price: number;
  discountPrice?: number;
  finalPrice?: number;
  discountPercentage?: number;
  productImages?: string[];
  urlSlug?: string;
  sku?: string;
  sellerEmail?: string;
  sellerName?: string;
  stockQuantity?: number;
}

interface BundleData {
  targetProduct: RecommendationItem;
  recommendations: RecommendationItem[];
  bundleRegularTotal: number;
  bundleDiscountTotal: number;
  bundleSavings: number;
}

interface FrequentlyBoughtTogetherProps {
  productId: string;
}

export default function FrequentlyBoughtTogether({ productId }: FrequentlyBoughtTogetherProps) {
  const [data, setData] = useState<BundleData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const [isVisible, setIsVisible] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible || !productId) return;
    let isMounted = true;
    const fetchBundle = async () => {
      try {
        const res = await axios.get(
          `${process.env.NEXT_PUBLIC_API_URL}/product/${productId}/frequently-bought-together`
        );
        if (isMounted && res.data?.success && res.data?.data) {
          const bundle: BundleData = res.data.data;
          if (bundle.recommendations && bundle.recommendations.length > 0) {
            setData(bundle);
            // Default: all items (target + recommendations) selected
            setSelectedIds([bundle.targetProduct._id, ...bundle.recommendations.map((r) => r._id)]);
          }
        }
      } catch {
        // Non-critical: gracefully hide bundle if not available
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchBundle();
    return () => {
      isMounted = false;
    };
  }, [isVisible, productId]);

  const allItems = useMemo(() => {
    if (!data) return [];
    return [data.targetProduct, ...data.recommendations];
  }, [data]);

  const toggleSelect = useCallback((id: string) => {
    // Target product cannot be unchecked if it's the anchor of this page
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev; // Keep at least one item
        return prev.filter((i) => i !== id);
      } else {
        return [...prev, id];
      }
    });
  }, []);

  const { totalPrice, totalRegularPrice, savings } = useMemo(() => {
    if (!data) return { totalPrice: 0, totalRegularPrice: 0, savings: 0 };
    let finalSum = 0;
    let regularSum = 0;

    for (const item of allItems) {
      if (selectedIds.includes(item._id)) {
        const itemFinal = item.finalPrice ?? item.discountPrice ?? item.price;
        finalSum += itemFinal;
        regularSum += item.price;
      }
    }

    return {
      totalPrice: finalSum,
      totalRegularPrice: regularSum,
      savings: Math.max(0, regularSum - finalSum),
    };
  }, [data, allItems, selectedIds]);

  const handleAddBundleToCart = async () => {
    if (!data || isAdding) return;
    setIsAdding(true);

    try {
      const selectedProducts = allItems.filter((item) => selectedIds.includes(item._id));
      let currentCart: any[] = [];
      try {
        currentCart = JSON.parse(localStorage.getItem("cart") || "[]");
      } catch {
        currentCart = [];
      }

      let user: any = null;
      try {
        const rawUser = localStorage.getItem("user");
        if (rawUser) user = JSON.parse(rawUser);
      } catch {}

      const userId = user?._id || user?.id || "guest";
      let addedCount = 0;

      for (const prod of selectedProducts) {
        const prodPrice = prod.finalPrice ?? prod.discountPrice ?? prod.price;
        const exists = currentCart.some(
          (c: any) => c.productId === prod._id && c.userId === userId
        );

        if (!exists) {
          currentCart.push({
            userId,
            productId: prod._id,
            quantity: 1,
            name: prod.name,
            price: prodPrice,
            originalPrice: prod.price,
            productImages: prod.productImages || [],
            sellerEmail: prod.sellerEmail || "",
            sellerName: prod.sellerName || "",
            stockQuantity: prod.stockQuantity ?? 10,
            sku: prod.sku || "",
            color: "",
            size: "",
            innerSlug: "",
            innerSubSlug: "",
          });
          addedCount++;
        }

        // Sync with backend cart if logged in
        if (user?._id) {
          axios
            .post(
              `${process.env.NEXT_PUBLIC_API_URL}/cart/add`,
              { productId: prod._id, quantity: 1 },
              { withCredentials: true }
            )
            .catch(() => {});
        }
      }

      localStorage.setItem("cart", JSON.stringify(currentCart));
      window.dispatchEvent(new Event("cartUpdated"));

      // Trigger cart activity heartbeat
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      axios
        .post(
          `${process.env.NEXT_PUBLIC_API_URL}/cart-activity/ping`,
          {},
          {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            withCredentials: true,
          }
        )
        .catch(() => {});

      setJustAdded(true);
      toast.success(
        addedCount > 0
          ? `Added ${addedCount} item${addedCount > 1 ? "s" : ""} to cart!`
          : "Items already in cart!"
      );

      setTimeout(() => {
        setJustAdded(false);
      }, 3000);
    } catch {
      toast.error("Failed to add bundle to cart");
    } finally {
      setIsAdding(false);
    }
  };

  if (loading || !data || data.recommendations.length === 0) {
    return <div ref={containerRef} className="min-h-[1px]" />;
  }

  return (
    <section ref={containerRef} className="w-full my-8 bg-white border border-gray-200 rounded-2xl p-4 sm:p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-gray-100 gap-2">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
            Frequently Bought Together
          </h3>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Engineers & industrial buyers frequently pair these items
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          Verified Compatible
        </div>
      </div>

      <div className="mt-6 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-6">
        {/* Products Visual Bundle Row */}
        <div className="flex-1 flex flex-wrap items-center gap-3 sm:gap-4">
          {allItems.map((item, idx) => {
            const isTarget = item._id === data.targetProduct._id;
            const isChecked = selectedIds.includes(item._id);
            const itemFinalPrice = item.finalPrice ?? item.discountPrice ?? item.price;
            const imgSrc =
              item.productImages && item.productImages[0]
                ? getOptimizedImageUrl(item.productImages[0])
                : "/placeholder-product.png";

            return (
              <React.Fragment key={item._id}>
                {idx > 0 && (
                  <div className="flex items-center justify-center w-7 h-7 rounded-full bg-gray-100 text-gray-500 font-bold text-sm shrink-0">
                    <Plus className="w-4 h-4" />
                  </div>
                )}

                <div
                  onClick={() => toggleSelect(item._id)}
                  className={`flex flex-col items-center p-3 rounded-xl border transition-all cursor-pointer select-none max-w-[170px] sm:max-w-[190px] ${
                    isChecked
                      ? "border-[#F85606]/40 bg-orange-50/20 shadow-sm"
                      : "border-gray-200 bg-gray-50 opacity-60 hover:opacity-90"
                  }`}
                >
                  <div className="relative w-24 h-24 sm:w-28 sm:h-28 bg-white rounded-lg p-1.5 border border-gray-100 flex items-center justify-center overflow-hidden">
                    <Image
                      src={imgSrc}
                      alt={item.name}
                      fill
                      sizes="112px"
                      className="object-contain p-1"
                    />
                    {isTarget && (
                      <span className="absolute top-1 left-1 bg-gray-900 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded shadow">
                        This item
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5 w-full text-center">
                    <p className="text-xs font-semibold text-gray-800 line-clamp-2 h-8 leading-tight">
                      {item.name}
                    </p>
                    <div className="mt-1 flex items-center justify-center gap-1.5 flex-wrap">
                      <span className="text-xs sm:text-sm font-bold text-[#c2410c]">
                        &#8377;{itemFinalPrice.toLocaleString("en-IN")}
                      </span>
                      {item.price > itemFinalPrice && (
                        <span className="text-[11px] text-gray-500 line-through">
                          &#8377;{item.price.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>
                  </div>

                  <label
                    htmlFor={`fbt-item-${item._id}`}
                    className="mt-2 flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      id={`fbt-item-${item._id}`}
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleSelect(item._id)}
                      aria-label={`Include ${item.name || "item"} in bundle`}
                      className="w-4 h-4 rounded text-[#c2410c] focus:ring-[#c2410c] accent-[#c2410c] cursor-pointer"
                    />
                    <span className="text-[11px] font-medium">
                      {isChecked ? "Included" : "Add item"}
                    </span>
                  </label>
                </div>
              </React.Fragment>
            );
          })}
        </div>

        {/* Action / Checkout Summary Card */}
        <div className="w-full lg:w-72 bg-gradient-to-br from-gray-50 to-orange-50/30 border border-gray-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between shrink-0 shadow-sm">
          <div>
            <span className="text-xs font-medium uppercase tracking-wider text-gray-500">
              Bundle Total ({selectedIds.length} item{selectedIds.length > 1 ? "s" : ""})
            </span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-gray-900">
                &#8377;{totalPrice.toLocaleString("en-IN")}
              </span>
              {totalRegularPrice > totalPrice && (
                <span className="text-sm text-gray-500 line-through">
                  &#8377;{totalRegularPrice.toLocaleString("en-IN")}
                </span>
              )}
            </div>

            {savings > 0 && (
              <div className="mt-2 inline-flex items-center text-xs font-semibold text-emerald-700 bg-emerald-100/80 px-2.5 py-0.5 rounded-full">
                Save &#8377;{savings.toLocaleString("en-IN")} on this bundle
              </div>
            )}

            <p className="text-[11px] text-gray-500 mt-2">
              GST Tax invoice included & fast B2B courier dispatch.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddBundleToCart}
            disabled={isAdding || selectedIds.length === 0}
            className={`mt-4 w-full py-3 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-md ${
              justAdded
                ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                : "bg-[#c2410c] hover:bg-[#9a3412] active:scale-[0.98] text-white"
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {justAdded ? (
              <>
                <Check className="w-4 h-4" />
                Bundle Added to Cart!
              </>
            ) : isAdding ? (
              <>
                <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Adding Bundle...
              </>
            ) : (
              <>
                <ShoppingCart className="w-4 h-4" />
                Add Bundle to Cart
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
