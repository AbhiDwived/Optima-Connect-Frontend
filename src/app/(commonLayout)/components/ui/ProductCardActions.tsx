"use client";

import React, { useState, useEffect, startTransition } from "react";
import { buildWhatsAppUrl } from "@/lib/constants/contact";
import { trackLeadEvent } from "@/app/lib/analyticsEcommerce";
import { store } from "@/app/lib/redux/store";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { WhatsAppIcon } from "@/app/components/icons/WhatsAppIcon";
import toast from "react-hot-toast";

const InquiryForm = dynamic(() => import("./InquiryForm"), { ssr: false });
const WhatsAppInquiryModal = dynamic(
  () => import("./WhatsAppInquiryModal").then((mod) => mod.WhatsAppInquiryModal),
  { ssr: false }
);

interface WishlistButtonProps {
  productId: string;
  productName: string;
  className?: string;
}

export const WishlistButton: React.FC<WishlistButtonProps> = ({ productId, productName, className }) => {
  const router = useRouter();
  const [isWishlisted, setIsWishlisted] = useState(false);

  const requireLogin = () => {
    const authUser = store?.getState?.()?.auth?.user;
    if (!authUser) {
      toast.error("Please log in first.");
      const currentPath = window.location.pathname + window.location.search;
      setTimeout(() => router.push(`/login?redirect=${encodeURIComponent(currentPath)}`), 1200);
      return false;
    }
    return true;
  };

  const handleWishlist = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!requireLogin()) return;

    const nextState = !isWishlisted;
    setIsWishlisted(nextState);

    try {
      const { default: axios } = await import("axios");
      const baseUrl = process.env.NEXT_PUBLIC_API_URL;
      if (nextState) {
        await axios.post(`${baseUrl}/wishlist/add`, { productId }, { withCredentials: true });
        toast.success("Added to wishlist!");
      } else {
        await axios.post(`${baseUrl}/wishlist/remove`, { productId }, { withCredentials: true });
        toast.success("Removed from wishlist.");
      }
    } catch (err: any) {
      setIsWishlisted(!nextState);
      const msg = err?.response?.data?.message;
      if (msg !== "Already in wishlist" && msg !== "Not in wishlist") {
        toast.error(msg || "Could not update wishlist.");
      }
    }
  };

  return (
    <button
      onClick={handleWishlist}
      aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
      title={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
      className={className || `w-10 h-10 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-white/90 border shadow-sm transition-colors cursor-pointer ${
        isWishlisted
          ? "text-red-500 border-red-300"
          : "text-gray-500 border-gray-200 hover:text-red-500 hover:border-red-300"
      }`}
    >
      <svg
        className="w-4 h-4"
        viewBox="0 0 24 24"
        fill={isWishlisted ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-2-3-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      </svg>
    </button>
  );
};

interface HoverActionsProps {
  productId: string;
  productName: string;
  productBrand?: string;
  productCategory?: string;
  stockQuantity: number;
  totalReviews?: number;
  averageRating?: number;
  sellingPrice: number;
  originalPrice: number;
  isDiscounted?: boolean;
  effectiveDiscountPercent?: number;
  productSlug: string;
}

export const CardHoverActions: React.FC<HoverActionsProps> = ({
  productId,
  productName,
  productBrand,
  productCategory,
  stockQuantity,
  totalReviews = 0,
  averageRating = 0,
  sellingPrice,
  originalPrice,
  isDiscounted = originalPrice > sellingPrice,
  effectiveDiscountPercent = originalPrice > 0 ? Math.round(((originalPrice - sellingPrice) / originalPrice) * 100) : 0,
  productSlug,
}) => {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches) {
      setIsDesktop(true);
    }
  }, []);

  const [showInquiryForm, setShowInquiryForm] = useState(false);
  const [whatsappModalData, setWhatsappModalData] = useState<{
    isOpen: boolean;
    product: any;
    whatsappUrl: string;
    messageText: string;
  }>({
    isOpen: false,
    product: null,
    whatsappUrl: "",
    messageText: "",
  });

  if (!isDesktop) return null;

  const productSummary = {
    _id: productId,
    name: productName,
    brand: productBrand,
    category: productCategory,
    stockQuantity,
    totalReviews,
    averageRating,
  };

  const handleOpenWhatsApp = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    trackLeadEvent("whatsapp_click", { source: "product_card", item_name: productName, item_category: productCategory });

    const fullProductUrl = `https://www.optimaconnect.in${productSlug}`;
    const stockText =
      stockQuantity <= 0
        ? "Out of Stock"
        : stockQuantity < 5
        ? `Only ${stockQuantity} left`
        : "In Stock";

    const ratingText =
      (totalReviews || 0) > 0
        ? `${(averageRating || 0).toFixed(1)} ★ (${totalReviews} reviews)`
        : "";

    const priceText = isDiscounted
      ? `₹${sellingPrice.toLocaleString("en-IN")} + GST (MRP: ~₹${originalPrice.toLocaleString("en-IN")}~ | ${effectiveDiscountPercent}% OFF)`
      : `₹${originalPrice.toLocaleString("en-IN")} + GST`;

    const messageLines = [
      `*Hello Optima Connect, I want to inquire about this product:*`,
      ``,
      `📦 *Product:* ${productName?.replace(/[<>"'&]/g, "") || "Product"}`,
      `💰 *Price:* ${priceText}`,
      productBrand ? `🏢 *Brand:* ${productBrand.replace(/[<>"'&]/g, "")}` : "",
      productCategory ? `📁 *Category:* ${productCategory.replace(/[<>"'&]/g, "")}` : "",
      `📊 *Stock Status:* ${stockText}`,
      ratingText ? `⭐ *Rating:* ${ratingText}` : "",
      ``,
      `🔗 *Product Link:* ${fullProductUrl}`,
    ]
      .filter(Boolean)
      .join("\n");

    const whatsappUrl = buildWhatsAppUrl(messageLines);

    setWhatsappModalData({
      isOpen: true,
      product: {
        ...productSummary,
        price: sellingPrice,
        discountPrice: isDiscounted ? sellingPrice : undefined,
        originalPrice: originalPrice,
        basePrice: originalPrice,
        finalPrice: sellingPrice,
      },
      whatsappUrl,
      messageText: messageLines,
    });
  };

  return (
    <>
      <div className="ig-card-hoverbar">
        <button
          type="button"
          className="ig-card-inquiry-btn"
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            setShowInquiryForm(true);
          }}
        >
          Inquiry for Bulk Order
        </button>
        <button
          type="button"
          aria-label={`Inquire about ${productName || "Product"} on WhatsApp`}
          title="Inquire on WhatsApp"
          className="ig-card-wa-btn"
          onClick={handleOpenWhatsApp}
        >
          <WhatsAppIcon className="text-xl sm:text-2xl" />
        </button>
      </div>

      {showInquiryForm && (
        <InquiryForm
          isOpen
          onClose={() => setShowInquiryForm(false)}
          product={productSummary}
        />
      )}

      {whatsappModalData.isOpen && (
        <WhatsAppInquiryModal
          isOpen={whatsappModalData.isOpen}
          onClose={() => setWhatsappModalData((prev) => ({ ...prev, isOpen: false }))}
          product={whatsappModalData.product}
          whatsappUrl={whatsappModalData.whatsappUrl}
          messageText={whatsappModalData.messageText}
        />
      )}
    </>
  );
};
