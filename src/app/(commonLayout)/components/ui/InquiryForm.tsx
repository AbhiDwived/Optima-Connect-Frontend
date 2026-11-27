'use client';

import { useState, useEffect } from 'react';
import { sendGtagEvent, trackLeadEvent } from "@/app/lib/analyticsEcommerce";
import { createPortal } from 'react-dom';
import { useSelector } from 'react-redux';
import { RootState } from '@/app/lib/redux/store';
import toast from 'react-hot-toast';
import { saveStoredCustomerContact } from '@/lib/utils/inquiryHelper';
import { identifyContact } from '@/app/lib/tracker';

type Product = {
  _id: string;
  name: string;
  category?: string;
};

type InquiryFormProps = {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
};

const InquiryForm = ({ isOpen, onClose, product }: InquiryFormProps) => {
  const authUser = useSelector((state: RootState) => state.auth.user);
  const [mounted, setMounted] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    companyName: '',
    gstin: '',
    quantity: '',
    message: ''
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      if (authUser) {
        setFormData(prev => ({
          ...prev,
          name: authUser.name || (authUser as any).firstName || '',
          email: authUser.email || '',
          phone: authUser.phone || (authUser as any).phoneNumber || ''
        }));
      }
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, authUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const quantity = parseInt(formData.quantity, 10);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      toast.error('Please enter a valid quantity.');
      return;
    }

    if (submitting) return;
    setSubmitting(true);

    try {
      const inquiryData = {
        ...formData,
        quantity,
        productId: product?._id,
        productName: product?.name,
        productCategory: product?.category
      };

      const response = await fetch('/api/inquiry', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(inquiryData),
      });

      const data = await response.json().catch(() => null);

      if (response.ok) {
        if (formData.phone || formData.email) {
          saveStoredCustomerContact({
            name: formData.name.trim(),
            email: formData.email.trim(),
            phone: formData.phone.trim(),
          });
          identifyContact({
            name: formData.name.trim(),
            email: formData.email.trim(),
            phone: formData.phone.trim(),
          });
        }
        sendGtagEvent("generate_lead", {
          event_category: "Lead Generation",
          event_label: "product_inquiry",
          lead_type: "product_inquiry",
          product_name: product?.name || "",
          category: product?.category || "",
          page_path: window.location.pathname,
          quantity: quantity,
          currency: "INR",
          value: 1,
        });
        trackLeadEvent("quote_submit", { source: "product_inquiry_form", item_name: product?.name || "", item_category: product?.category || "" });
        toast.success('Inquiry sent successfully! Our team will contact you shortly.');
        setFormData({ name: '', email: '', phone: '', companyName: '', gstin: '', quantity: '', message: '' });
        onClose();
      } else {
        toast.error(data?.message || data?.errorMessages?.[0]?.message || 'Failed to send inquiry. Please try again.');
      }
    } catch (error) {
      console.error('Error submitting inquiry:', error);
      toast.error('Something went wrong. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen || !mounted) return null;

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
        className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 relative border border-gray-200"
        onClick={(e) => e.stopPropagation()}
        style={{ zIndex: 1000000 }}
      >
        <div className="flex justify-between items-start mb-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-orange-100 text-orange-800 mb-1.5">
              <span>🏢 B2B Wholesale & RFQ</span>
            </div>
            <h2 className="text-lg font-bold text-gray-900">Request Bulk Price / GST Quotation</h2>
            <p className="text-xs text-gray-500">Get discounted quotation directly from genuine brands & distributors</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
            aria-label="Close inquiry form"
          >
            ✕
          </button>
        </div>
        
        <div className="mb-4 p-3 bg-gray-50 rounded-lg border border-gray-100">
          <p className="text-sm font-medium text-gray-800">{product?.name}</p>
          {product?.category && <p className="text-xs text-gray-500">{product?.category}</p>}
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Your Name *"
                required
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
              />
              <input
                type="tel"
                placeholder="Phone Number *"
                required
                value={formData.phone}
                onChange={(e) => setFormData({...formData, phone: e.target.value})}
                className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="email"
                placeholder="Email Address *"
                required
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
              />
              <input
                type="number"
                placeholder="Required Quantity *"
                required
                min="1"
                value={formData.quantity}
                onChange={(e) => setFormData({...formData, quantity: e.target.value})}
                className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Company / Business Name (Optional)"
                value={formData.companyName}
                onChange={(e) => setFormData({...formData, companyName: e.target.value})}
                className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
              />
              <input
                type="text"
                placeholder="GSTIN for Invoice (Optional)"
                value={formData.gstin}
                onChange={(e) => setFormData({...formData, gstin: e.target.value.toUpperCase()})}
                className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none uppercase"
              />
            </div>

            <textarea
              placeholder="Additional Specifications, Brand preference or delivery location (Optional)"
              rows={2}
              value={formData.message}
              onChange={(e) => setFormData({...formData, message: e.target.value})}
              className="w-full p-2.5 border border-gray-300 rounded-lg text-sm resize-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
            />
          </div>
          
          <div className="flex gap-2 mt-5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="flex-1 py-2.5 px-4 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-2.5 px-4 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 transition-colors shadow-sm disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {submitting ? 'Sending...' : 'Send Inquiry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return createPortal(modalJSX, document.body);
};

export default InquiryForm;