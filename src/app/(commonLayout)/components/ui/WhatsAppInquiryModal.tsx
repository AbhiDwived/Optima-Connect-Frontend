'use client';

import React, { useState, useEffect } from 'react';
import { sendGtagEvent } from '@/app/lib/analyticsEcommerce';
import { createPortal } from 'react-dom';
import { FaWhatsapp } from 'react-icons/fa';
import { X, ShieldCheck, ArrowRight, User, Phone, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { saveStoredCustomerContact, logWhatsAppInquiry, getStoredCustomerContact } from '@/lib/utils/inquiryHelper';
import { identifyContact } from '@/app/lib/tracker';
import { formatPrice, calculateFinalPrice, calculateDiscountPercentage, MAX_DISPLAY_DISCOUNT_PCT } from '@/lib/utils/productUtils';

export interface WhatsAppModalProduct {
  _id?: string;
  name?: string;
  category?: string;
  price?: number;
  discountPrice?: number;
  originalPrice?: number;
  basePrice?: number;
  finalPrice?: number;
  discountPercentage?: number;
  image?: string;
}

interface WhatsAppInquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  product?: WhatsAppModalProduct | null;
  whatsappUrl: string;
  messageText?: string;
}

export const WhatsAppInquiryModal: React.FC<WhatsAppInquiryModalProps> = ({
  isOpen,
  onClose,
  product,
  whatsappUrl,
  messageText,
}) => {
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      const existing = getStoredCustomerContact();
      if (existing?.phone) {
        const cleanExisting = existing.phone.replace(/\D/g, '').slice(-10);
        setPhone(cleanExisting);
      } else {
        setPhone('');
      }
      if (existing?.name) {
        setName(existing.name);
      } else {
        setName('');
      }
      setSubmitting(false);
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen || !mounted) return null;

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
    setPhone(digitsOnly);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanPhone = phone.trim();
    if (cleanPhone.length !== 10) {
      toast.error('Please enter a valid 10-digit mobile number.');
      return;
    }

    setSubmitting(true);

    try {
      const formattedPhone = `+91 ${cleanPhone}`;
      const customerName = name.trim() || 'WhatsApp Customer';

      saveStoredCustomerContact({
        phone: formattedPhone,
        name: customerName,
      });

      identifyContact({
        phone: formattedPhone,
        name: customerName,
      });

      await logWhatsAppInquiry({
        productId: product?._id,
        productName: product?.name,
        productCategory: product?.category,
        message: messageText || (product?.name ? `Inquired for ${product.name}` : 'General WhatsApp Support Click'),
        userPhone: formattedPhone,
        userName: customerName,
        userEmail: `whatsapp.${cleanPhone}@visitor.optimaconnect.in`,
      });

      sendGtagEvent('generate_lead', {
        event_category: 'Lead Generation',
        event_label: 'whatsapp_inquiry',
        lead_type: 'whatsapp_inquiry',
        product_name: product?.name || 'General Inquiry',
        category: product?.category || '',
        page_path: typeof window !== 'undefined' ? window.location.pathname : '',
        value: 1,
        currency: 'INR',
      });

      sendGtagEvent('whatsapp_click', {
        source: 'whatsapp_inquiry_modal',
        item_name: product?.name || 'General Inquiry',
        category: product?.category || '',
        page_path: typeof window !== 'undefined' ? window.location.pathname : '',
      });

      window.open(whatsappUrl, '_blank');

      onClose();
    } catch (err) {
      console.error('Error submitting WhatsApp inquiry:', err);
      window.open(whatsappUrl, '_blank');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const originalPrice = product
    ? (product.originalPrice && product.originalPrice > 0
        ? product.originalPrice
        : (product.basePrice && product.basePrice > 0
            ? product.basePrice
            : (product.price || 0)))
    : 0;

  const computedFinal = product
    ? calculateFinalPrice(
        product.price || originalPrice,
        product.discountPrice,
        product.discountPercentage,
        product.finalPrice
      )
    : 0;

  const sellingPrice = product
    ? (product.discountPrice && product.discountPrice > 0
        ? product.discountPrice
        : (product.finalPrice && product.finalPrice > 0
            ? product.finalPrice
            : (computedFinal > 0 ? computedFinal : (product.price || originalPrice))))
    : 0;

  const rawDiscount = product
    ? calculateDiscountPercentage(
        originalPrice || (product.price || 0),
        product.discountPrice,
        product.discountPercentage
      )
    : 0;

  const rawEffectiveDiscount = rawDiscount > 0
    ? Math.round(rawDiscount)
    : (originalPrice > sellingPrice && originalPrice > 0
        ? Math.round(((originalPrice - sellingPrice) / originalPrice) * 100)
        : 0);
  const effectiveDiscountPercent = rawEffectiveDiscount > MAX_DISPLAY_DISCOUNT_PCT ? 0 : rawEffectiveDiscount;

  const hasDiscount = effectiveDiscountPercent > 0 && originalPrice > sellingPrice;

  const modalJSX = (
    <div 
      className="fixed inset-0 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-fadeIn"
      onClick={onClose}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 999999,
      }}
    >
      <div 
        className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-gray-200 transform transition-all duration-300 scale-100 relative"
        onClick={(e) => e.stopPropagation()}
        style={{ zIndex: 1000000 }}
      >
        <div className="relative bg-[#0A3D62] text-white p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-[#25D366] text-white p-2.5 rounded-xl shadow-md flex items-center justify-center shrink-0">
                <FaWhatsapp className="text-2xl text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-base text-white">Connect on WhatsApp</h3>
                <p className="text-white/80 text-xs mt-0.5 font-normal">Direct wholesale & product inquiry</p>
              </div>
            </div>
            <button 
              type="button"
              onClick={onClose}
              className="text-white/70 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#F39C12]" />
        </div>

        {product?.name && (
          <div className="p-3.5 bg-orange-50/70 border-b border-orange-100 flex items-start gap-2.5">
            <div className="p-1.5 bg-orange-100 text-orange-600 rounded-lg shrink-0 mt-0.5">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[10px] uppercase font-medium text-orange-600 tracking-wider">Product Inquiry</span>
                {sellingPrice > 0 && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-xs font-semibold text-[#0A3D62] bg-white px-2 py-0.5 rounded border border-orange-200 shadow-2xs">
                      ₹{formatPrice(sellingPrice)} <span className="font-normal text-gray-500">+ GST</span>
                    </span>
                    {hasDiscount && (
                      <span className="text-[11px] text-gray-400 line-through">
                        ₹{formatPrice(originalPrice)}
                      </span>
                    )}
                    {effectiveDiscountPercent > 0 && (
                      <span className="text-[10px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded">
                        {effectiveDiscountPercent}% OFF
                      </span>
                    )}
                  </div>
                )}
              </div>
              <p className="text-xs font-medium text-gray-900 truncate mt-0.5">{product.name}</p>
              {product.category && <p className="text-[11px] text-gray-500 font-normal">{product.category}</p>}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-orange-600" />
              Mobile Number <span className="text-red-500">*</span>
            </label>
            <div className="relative flex rounded-xl border border-gray-300 focus-within:border-[#0A3D62] focus-within:ring-2 focus-within:ring-[#0A3D62]/20 transition-all overflow-hidden bg-white">
              <span className="inline-flex items-center px-3 text-xs font-medium text-[#0A3D62] bg-gray-100 border-r border-gray-200 select-none">
                🇮🇳 +91
              </span>
              <input
                type="tel"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={10}
                required
                autoFocus
                placeholder="Enter 10-digit mobile number"
                value={phone}
                onChange={handlePhoneChange}
                className="w-full px-3 py-2 text-xs font-medium text-gray-900 placeholder-gray-400 focus:outline-none"
              />
            </div>
            {phone && phone.length < 10 ? (
              <p className="text-[11px] text-amber-600 mt-1 font-normal">Please enter a full 10-digit number ({phone.length}/10)</p>
            ) : (
              <p className="text-[11px] text-gray-400 mt-1 font-normal">We will send product quotation & availability to this number.</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-gray-400" />
              Your Name / Business Name <span className="text-gray-400 font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Rahul Sharma / ABC Enterprises"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-xs font-normal rounded-xl border border-gray-300 focus:border-[#0A3D62] focus:ring-2 focus:ring-[#0A3D62]/20 focus:outline-none transition-all"
            />
          </div>

          <button
            type="submit"
            disabled={phone.length !== 10 || submitting}
            className="w-full mt-2 py-3 px-4 bg-[#25D366] hover:bg-[#1EBE5D] disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed text-white font-medium rounded-xl shadow-md shadow-green-500/20 hover:shadow-green-500/30 flex items-center justify-center gap-2 transition-all text-xs cursor-pointer"
          >
            <FaWhatsapp className="text-base" />
            <span>{submitting ? 'Connecting...' : 'Continue to WhatsApp'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-center justify-center gap-1.5 pt-1 text-[11px] text-gray-400 font-normal">
            <ShieldCheck className="w-3.5 h-3.5 text-green-600" />
            <span>100% Secure. Verified Official Business Support.</span>
          </div>
        </form>
      </div>
    </div>
  );

  return createPortal(modalJSX, document.body);
};

export default WhatsAppInquiryModal;
