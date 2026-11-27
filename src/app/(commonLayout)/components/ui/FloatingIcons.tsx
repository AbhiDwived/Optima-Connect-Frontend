"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FaWhatsapp } from "react-icons/fa";
import { MdLocalPhone } from "react-icons/md";
import { SUPPORT_WHATSAPP_NUMBER, buildWhatsAppUrl } from "@/lib/constants/contact";
import { trackLeadEvent } from "@/app/lib/analyticsEcommerce";

const WhatsAppInquiryModal = dynamic(
  () => import("./WhatsAppInquiryModal").then((mod) => mod.WhatsAppInquiryModal),
  { ssr: false }
);

interface FloatingIconsProps {
  sellerNumber?: string | number;
  phone?: string | number;
}

export const DEFAULT_SUPPORT_PHONE = "919818230418";
export const DEFAULT_SUPPORT_WHATSAPP = SUPPORT_WHATSAPP_NUMBER;

const FloatingIcons: React.FC<FloatingIconsProps> = ({
  sellerNumber,
  phone,
}) => {
  const pathname = usePathname();
  const isProductPage = Boolean(pathname?.startsWith("/product"));
  const [showModal, setShowModal] = useState(false);
  const [currentUrl, setCurrentUrl] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setCurrentUrl(window.location.href);
    }
  }, []);

  const cleanNumber = (num?: string | number): string => {
    if (num === undefined || num === null) return "";
    const cleaned = String(num).replace(/\D/g, "");
    return cleaned === "0" ? "" : cleaned;
  };

  const rawWhatsapp = cleanNumber(sellerNumber);
  const cleanWhatsapp = rawWhatsapp && rawWhatsapp.length >= 10 ? rawWhatsapp : DEFAULT_SUPPORT_WHATSAPP;

  const rawPhone = cleanNumber(phone);
  const cleanPhone = rawPhone && rawPhone.length >= 10 ? rawPhone : DEFAULT_SUPPORT_PHONE;

  const formattedPhone = cleanPhone.startsWith("91") && cleanPhone.length > 10 
    ? cleanPhone 
    : `91${cleanPhone.replace(/^0+/, "")}`;

  const formattedWhatsapp = cleanWhatsapp.startsWith("91") && cleanWhatsapp.length > 10 
    ? cleanWhatsapp 
    : `91${cleanWhatsapp.replace(/^0+/, "")}`;

  const inquiryMessage = currentUrl
    ? `Hi Optima Connect, I need quotation / details for this page:\n${currentUrl}`
    : "Hi Optima Connect, I have an inquiry.";

  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia("(min-width: 640px)").matches) {
      setIsDesktop(true);
    }
  }, []);

  const whatsappUrl = buildWhatsAppUrl(inquiryMessage, formattedWhatsapp);

  return (
    <>
      {/* Desktop Floating Circular Icons (client-only on >= 640px) */}
      {isDesktop && (
        <div 
          id="floating-contact-buttons" 
          className="fixed bottom-6 right-6 flex flex-col items-center space-y-3 z-40"
        >
          {formattedWhatsapp && (
            <button
              type="button"
              className="w-12 h-12 min-w-[48px] min-h-[48px] bg-[#25D366] text-white p-3 sm:p-3.5 rounded-full shadow-2xl hover:scale-110 hover:bg-[#1EBE5D] transition-all duration-300 text-2xl sm:text-3xl flex items-center justify-center group cursor-pointer"
              aria-label="Chat with us on WhatsApp"
              onClick={() => {
                trackLeadEvent("whatsapp_click", { source: "floating_button" });
                setShowModal(true);
              }}
            >
              <FaWhatsapp />
              <span className="sr-only">WhatsApp</span>
            </button>
          )}

          {formattedPhone && (
            <a
              href={`tel:+${formattedPhone}`}
              className="w-12 h-12 min-w-[48px] min-h-[48px] bg-[#0088cc] text-white p-3 sm:p-3.5 rounded-full shadow-2xl hover:scale-110 hover:bg-[#0077b5] transition-all duration-300 text-2xl sm:text-3xl flex items-center justify-center group"
              aria-label="Call Customer Support"
            >
              <MdLocalPhone />
              <span className="sr-only">Call Us</span>
            </a>
          )}
        </div>
      )}

      {/* Mobile Sticky Bottom Conversion Bar: Call + WhatsApp + Get Quote */}
      {!isDesktop && !isProductPage && (
        <div 
          id="mobile-bottom-lead-bar"
          className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200/90 py-2 px-3 flex items-center justify-between gap-2 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))]"
        >
        {formattedPhone && (
          <a
            href={`tel:+${formattedPhone}`}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-2 bg-slate-100 active:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-colors border border-slate-200/60"
          >
            <MdLocalPhone className="w-4 h-4 text-[#0088cc]" />
            <span>Call</span>
          </a>
        )}

        {formattedWhatsapp && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackLeadEvent("whatsapp_click", { source: "mobile_bottom_bar" })}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-2 bg-[#25D366] active:bg-[#1EBE5D] text-white rounded-xl text-xs font-bold transition-colors shadow-xs"
          >
            <FaWhatsapp className="w-4 h-4" />
            <span>WhatsApp</span>
          </a>
        )}

        <Link
          href="/bulk-order"
          className="flex-1 flex items-center justify-center gap-1 py-2.5 px-2 bg-accent-orange-dark active:bg-orange-700 text-white rounded-xl text-xs font-bold transition-colors shadow-xs"
        >
          <span>Get Quote →</span>
        </Link>
      </div>
      )}

      {showModal && (
        <WhatsAppInquiryModal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          whatsappUrl={whatsappUrl}
          messageText={inquiryMessage}
        />
      )}
    </>
  );
};

export default FloatingIcons;
