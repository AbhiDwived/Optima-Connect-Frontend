import React from "react";
import Image from "next/image";
import {
  X,
  Globe,
  Package,
  Search,
  ChevronDown,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import { FaBoxes } from "react-icons/fa";

export interface Product {
  _id: string;
  name: string;
  price: number;
  productImages?: string[];
  sellerName?: string;
  sellerEmail?: string;
  sku?: string;
  category?: string;
}

export interface Coupon {
  _id: string;
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  productId?: Product | null;
  sellerId?: any;
  isActive: boolean;
  usageLimit?: number;
  usedCount: number;
  startsAt?: string;
  expiresAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface CouponModalProps {
  showModal: boolean;
  editingCoupon: Coupon | null;
  modalLoading: boolean;
  couponType: "global" | "product";
  setCouponType: (type: "global" | "product") => void;
  selectedProductId: string;
  setSelectedProductId: (id: string) => void;
  productSearchTerm: string;
  setProductSearchTerm: (term: string) => void;
  isProductDropdownOpen: boolean;
  setIsProductDropdownOpen: (open: boolean) => void;
  couponCode: string;
  setCouponCode: (code: string) => void;
  discountType: "percentage" | "fixed";
  setDiscountType: (type: "percentage" | "fixed") => void;
  discountValue: string;
  setDiscountValue: (val: string) => void;
  usageLimit: string;
  setUsageLimit: (limit: string) => void;
  startDate: string;
  setStartDate: (date: string) => void;
  endDate: string;
  setEndDate: (date: string) => void;
  isActive: boolean;
  setIsActive: (active: boolean) => void;
  selectedProduct: Product | null;
  filteredProductsForSelect: Product[];
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onGenerateCode: () => void;
  calculateDiscountedPrice: (
    origPrice: number,
    type: "percentage" | "fixed",
    value: number
  ) => number;
}

export default function CouponModal({
  showModal,
  editingCoupon,
  modalLoading,
  couponType,
  setCouponType,
  selectedProductId,
  setSelectedProductId,
  productSearchTerm,
  setProductSearchTerm,
  isProductDropdownOpen,
  setIsProductDropdownOpen,
  couponCode,
  setCouponCode,
  discountType,
  setDiscountType,
  discountValue,
  setDiscountValue,
  usageLimit,
  setUsageLimit,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  isActive,
  setIsActive,
  selectedProduct,
  filteredProductsForSelect,
  onClose,
  onSubmit,
  onGenerateCode,
  calculateDiscountedPrice,
}: CouponModalProps) {
  if (!showModal) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-gray-100 overflow-hidden animate-in fade-in zoom-in-95 my-8">
        <div className="p-6 bg-gradient-to-r from-orange-50 via-white to-amber-50 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F6550C] text-white flex items-center justify-center shadow-md shadow-orange-500/20">
              <Sparkles size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                {editingCoupon ? "Edit Coupon" : "Create New Coupon"}
              </h2>
              <p className="text-xs text-gray-500">
                {editingCoupon
                  ? "Update promo discount parameters and limits"
                  : "Launch a global website promo or product-specific discount"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 hover:text-gray-700 flex items-center justify-center transition"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-2">
              Step 1: Choose Coupon Type
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setCouponType("global");
                  setSelectedProductId("");
                }}
                className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition ${
                  couponType === "global"
                    ? "border-[#F6550C] bg-orange-50/60 ring-2 ring-[#F6550C]/20 text-gray-900"
                    : "border-gray-200 hover:bg-gray-50 text-gray-600"
                }`}
              >
                <div
                  className={`p-2 rounded-lg ${
                    couponType === "global"
                      ? "bg-[#F6550C] text-white shadow-sm"
                      : "bg-gray-100 text-gray-500"
                  }`}
                >
                  <Globe size={18} />
                </div>
                <div>
                  <span className="text-xs font-bold block text-gray-900">
                    🌐 Global Website-Wide
                  </span>
                  <span className="text-[11px] text-gray-500 mt-0.5 block leading-tight">
                    <strong>No product needed.</strong> Valid on ANY product across complete website.
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCouponType("product");
                }}
                className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition ${
                  couponType === "product"
                    ? "border-[#F6550C] bg-orange-50/60 ring-2 ring-[#F6550C]/20 text-gray-900"
                    : "border-gray-200 hover:bg-gray-50 text-gray-600"
                }`}
              >
                <div
                  className={`p-2 rounded-lg ${
                    couponType === "product"
                      ? "bg-[#F6550C] text-white shadow-sm"
                      : "bg-gray-100 text-gray-500"
                  }`}
                >
                  <Package size={18} />
                </div>
                <div>
                  <span className="text-xs font-bold block text-gray-900">
                    📦 Product-Specific
                  </span>
                  <span className="text-[11px] text-gray-500 mt-0.5 block leading-tight">
                    Tied to a single specific seller product from catalog.
                  </span>
                </div>
              </button>
            </div>
          </div>

          {couponType === "product" ? (
            <div className="relative">
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Select Product (from any seller) <span className="text-red-500">*</span>
              </label>

              {selectedProduct ? (
                <div className="p-3 bg-gray-50 border border-orange-200 rounded-xl flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-white border border-gray-200 relative overflow-hidden flex-shrink-0 flex items-center justify-center">
                      {selectedProduct.productImages?.[0] ? (
                        <Image
                          src={selectedProduct.productImages[0]}
                          alt={selectedProduct.name}
                          fill
                          className="object-contain p-1"
                          sizes="40px"
                        />
                      ) : (
                        <FaBoxes className="text-gray-400" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-900 truncate">
                        {selectedProduct.name}
                      </p>
                      <p className="text-[11px] text-gray-500">
                        Seller: {selectedProduct.sellerName || selectedProduct.sellerEmail || "N/A"} • Price: ₹{selectedProduct.price}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProductId("");
                      setIsProductDropdownOpen(true);
                    }}
                    className="text-xs text-[#F6550C] hover:underline font-medium whitespace-nowrap"
                  >
                    Change Product
                  </button>
                </div>
              ) : (
                <div>
                  <div className="relative">
                    <Search
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                      type="text"
                      value={productSearchTerm}
                      onFocus={() => setIsProductDropdownOpen(true)}
                      onChange={(e) => {
                        setProductSearchTerm(e.target.value);
                        setIsProductDropdownOpen(true);
                      }}
                      placeholder="Search product by name, seller, or SKU..."
                      className="w-full pl-9 pr-8 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F6550C]/20 focus:border-[#F6550C]"
                    />
                    <ChevronDown
                      size={16}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                    />
                  </div>

                  {isProductDropdownOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-xl shadow-xl z-50 max-h-60 overflow-y-auto divide-y divide-gray-100">
                      {filteredProductsForSelect.length === 0 ? (
                        <div className="p-4 text-center text-xs text-gray-500">
                          No products found matching your search.
                        </div>
                      ) : (
                        filteredProductsForSelect.map((prod) => (
                          <button
                            key={prod._id}
                            type="button"
                            onClick={() => {
                              setSelectedProductId(prod._id);
                              setIsProductDropdownOpen(false);
                            }}
                            className="w-full p-2.5 text-left flex items-center gap-3 hover:bg-orange-50/60 transition"
                          >
                            <div className="w-8 h-8 rounded bg-gray-100 border border-gray-200 relative overflow-hidden flex-shrink-0 flex items-center justify-center">
                              {prod.productImages?.[0] ? (
                                <Image
                                  src={prod.productImages[0]}
                                  alt={prod.name}
                                  fill
                                  className="object-contain p-0.5"
                                  sizes="32px"
                                />
                              ) : (
                                <FaBoxes className="text-gray-400 text-xs" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-gray-900 truncate">
                                {prod.name}
                              </p>
                              <p className="text-[10px] text-gray-500 truncate">
                                {prod.sellerName || prod.sellerEmail || "Seller"} • ₹{prod.price}
                              </p>
                            </div>
                            <span className="text-xs font-bold text-gray-700">
                              ₹{prod.price}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-orange-50/70 p-3.5 rounded-xl border border-orange-200/80 flex items-center gap-3">
              <Sparkles size={18} className="text-[#F6550C] flex-shrink-0" />
              <p className="text-xs text-gray-800">
                <strong>Global Website Coupon:</strong> Applies directly to any purchase or product across the entire platform without requiring any product selection.
              </p>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Coupon Code <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder={
                  couponType === "global" ? "e.g. FLAT500, SITEWIDE10" : "e.g. DRILL20, SPECIAL50"
                }
                className="flex-1 px-3 py-2.5 text-xs font-mono font-bold tracking-wider border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F6550C]/20 focus:border-[#F6550C] uppercase"
                required
              />
              <button
                type="button"
                onClick={onGenerateCode}
                className="px-3.5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-medium rounded-xl transition flex items-center gap-1.5"
              >
                <Sparkles size={14} className="text-[#F6550C]" />
                Generate
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Discount Type <span className="text-red-500">*</span>
              </label>
              <select
                value={discountType}
                onChange={(e) =>
                  setDiscountType(e.target.value as "percentage" | "fixed")
                }
                className="w-full px-3 py-2.5 text-xs border border-gray-300 rounded-xl bg-white focus:outline-none focus:border-[#F6550C]"
              >
                <option value="fixed">Fixed Amount (₹) Flat Discount</option>
                <option value="percentage">Percentage (%) Discount</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Discount Value ({discountType === "percentage" ? "%" : "₹"}){" "}
                <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                placeholder={
                  discountType === "percentage"
                    ? "e.g. 15 (up to 100%)"
                    : "e.g. 500 (flat ₹ off)"
                }
                min="0.1"
                max={discountType === "percentage" ? "100" : undefined}
                step="any"
                className="w-full px-3 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F6550C]/20 focus:border-[#F6550C]"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Total Redemption Limit (Optional)
            </label>
            <input
              type="number"
              value={usageLimit}
              onChange={(e) => setUsageLimit(e.target.value)}
              placeholder="Leave blank for unlimited redemptions"
              min="1"
              className="w-full px-3 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F6550C]/20 focus:border-[#F6550C]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Start Date & Time (Optional)
              </label>
              <input
                type="datetime-local"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:border-[#F6550C]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                End / Expiry Date & Time (Optional)
              </label>
              <input
                type="datetime-local"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                min={startDate || undefined}
                className="w-full px-3 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:border-[#F6550C]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-200">
            <div>
              <span className="text-xs font-bold text-gray-900 block">
                Coupon Active Status
              </span>
              <span className="text-[11px] text-gray-500">
                Enable or disable this coupon immediately
              </span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#F6550C]"></div>
            </label>
          </div>

          {couponType === "global" && discountValue ? (
            <div className="bg-orange-50/70 p-4 rounded-xl border border-orange-200/80 space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#F6550C] flex items-center gap-1.5">
                <Globe size={14} className="text-[#F6550C]" /> Global Website Promotion Live Preview
              </p>
              <p className="text-xs text-gray-800 font-medium">
                Code <strong className="font-mono bg-white px-1.5 py-0.5 rounded border border-orange-200 text-[#F6550C]">{couponCode || "COUPON"}</strong> will give{" "}
                <strong className="text-emerald-700">
                  {discountType === "fixed" ? `₹${discountValue} Flat Discount` : `${discountValue}% Off`}
                </strong>{" "}
                on <strong>ANY product</strong> across the entire website!
              </p>
            </div>
          ) : selectedProduct && discountValue ? (
            <div className="bg-orange-50/60 p-4 rounded-xl border border-orange-200/80 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-orange-900 flex items-center gap-1.5">
                <Sparkles size={14} className="text-[#F6550C]" /> Live Price Calculation Preview
              </p>
              <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                <div>
                  <span className="text-[10px] text-gray-500 uppercase block">Product Price</span>
                  <span className="text-xs font-semibold text-gray-800">
                    ₹{selectedProduct.price}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-500 uppercase block">Discount</span>
                  <span className="text-xs font-bold text-[#F6550C]">
                    {discountType === "percentage" ? `${discountValue}%` : `₹${discountValue}`}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-500 uppercase block">Customer Pays</span>
                  <span className="text-xs font-black text-emerald-600">
                    ₹
                    {calculateDiscountedPrice(
                      selectedProduct.price,
                      discountType,
                      parseFloat(discountValue) || 0
                    ).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          ) : null}

          <div className="flex gap-3 pt-3 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={modalLoading}
              className="flex-1 px-4 py-2.5 bg-[#F6550C] hover:bg-[#e04b08] text-white rounded-xl text-xs font-semibold disabled:opacity-50 transition flex items-center justify-center gap-2 shadow-md shadow-orange-500/20"
            >
              {modalLoading ? (
                <>
                  <RefreshCw size={14} className="animate-spin" />
                  <span>{editingCoupon ? "Updating..." : "Creating..."}</span>
                </>
              ) : (
                <span>
                  {editingCoupon
                    ? "Save Changes"
                    : couponType === "global"
                    ? "Create Global Coupon"
                    : "Create Product Coupon"}
                </span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
