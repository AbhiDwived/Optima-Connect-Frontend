'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { formatDate } from '@/lib/utils/date';
import { formatPrice } from '@/lib/utils/productUtils';
import { FaWhatsapp } from 'react-icons/fa';
import { Phone, ShieldCheck, ArrowLeft } from 'lucide-react';
import QuotationDocument from '@/app/(commonLayout)/components/ui/QuotationDocument';

export default function CustomerQuotationViewPage() {
  const params = useParams();
  const token = params?.token as string;

  const [quote, setQuote] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || '/api/v1';

  useEffect(() => {
    if (!token) return;
    const fetchQuote = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${apiUrl}/quotation/public/${token}`);
        const json = await res.json();
        if (res.ok && json.success) {
          setQuote(json.data);
        } else {
          setError(json.message || 'Quotation not found or link has expired');
        }
      } catch {
        setError('Error connecting to quotation server');
      } finally {
        setLoading(false);
      }
    };
    fetchQuote();
  }, [token]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-[#F6550C] border-t-transparent"></div>
          <p className="mt-3 text-xs text-gray-500">Loading your official quotation...</p>
        </div>
      </div>
    );
  }

  if (error || !quote) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 p-4 text-center">
        <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm max-w-md">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
            !
          </div>
          <h2 className="mt-4 text-base font-bold text-gray-900">Quotation Unavailable</h2>
          <p className="mt-2 text-xs text-gray-500">
            {error || 'This quotation link might have expired or been removed.'}
          </p>
          <div className="mt-6">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-lg bg-[#F6550C] px-4 py-2 text-xs font-semibold text-white shadow hover:bg-[#d94806]"
            >
              <ArrowLeft className="h-4 w-4" /> Go to Optima Connect Homepage
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isExpired = new Date(quote.validUntil) < new Date();

  return (
    <div className="min-h-screen bg-gray-100/90 py-6 px-3 sm:px-6">
      {/* Customer Action Top Banner */}
      <div className="no-print mx-auto mb-6 max-w-4xl rounded-xl border border-orange-200 bg-gradient-to-r from-orange-50/70 to-amber-50/70 p-4 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F6550C] text-white shadow">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-gray-900">
                Official Commercial Quotation #{quote.quoteNumber}
              </h2>
              <p className="text-xs text-gray-600">
                Issued for <strong>{quote.customer?.name}</strong>{' '}
                {quote.customer?.companyName && `(${quote.customer.companyName})`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`https://wa.me/919818230418?text=${encodeURIComponent(
                `Hello Optima Connect, I have reviewed Quotation #${quote.quoteNumber} for ₹${formatPrice(
                  quote.grandTotal
                )}. I would like to proceed with the order.`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-emerald-700"
            >
              <FaWhatsapp className="h-4 w-4" /> Confirm & Accept Quote
            </a>
            <a
              href="tel:+919818230418"
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 shadow-xs hover:bg-gray-50"
            >
              <Phone className="h-3.5 w-3.5" /> Call Sales: +91 98182 30418
            </a>
          </div>
        </div>

        {isExpired && (
          <div className="mt-3 rounded-md bg-amber-100 p-2 text-xs text-amber-800">
            ⚠️ <strong>Note:</strong> The validity period for this quote has expired on{' '}
            {formatDate(quote.validUntil)}. Contact sales to refresh current pricing.
          </div>
        )}
      </div>

      {/* Render Document */}
      <div className="mx-auto max-w-4xl">
        <QuotationDocument
          quoteNumber={quote.quoteNumber}
          quoteDate={formatDate(quote.quoteDate || quote.createdAt)}
          validUntil={formatDate(quote.validUntil)}
          validityDays={quote.validityDays}
          status={quote.status}
          publicToken={quote.publicToken}
          customerName={quote.customer?.name}
          customerPhone={quote.customer?.phone}
          customerEmail={quote.customer?.email}
          companyTitle={quote.customer?.companyName}
          customerGstin={quote.customer?.gstin}
          customerCin={quote.customer?.cin}
          billingAddress={quote.customer?.billingAddress}
          shippingAddress={
            quote.customer?.shippingAddress || quote.customer?.billingAddress
          }
          items={quote.items || []}
          totalQuantity={quote.totalQuantity}
          totalGrossAmount={quote.totalGrossAmount}
          totalOriginalAmount={quote.totalOriginalAmount}
          totalProductDiscount={quote.totalProductDiscount}
          orderDiscount={quote.orderDiscount}
          orderCouponCode={quote.orderCouponCode}
          shippingCost={quote.shippingCost}
          totalTaxableValue={quote.totalTaxableValue}
          totalCgst={quote.totalCgst}
          totalSgst={quote.totalSgst}
          totalIgst={quote.totalIgst}
          grandTotal={quote.grandTotal}
          grandTotalWords={quote.grandTotalWords}
          showDiscountBreakdown={quote.showDiscountBreakdown}
          paymentTerms={quote.paymentTerms}
          deliveryTerms={quote.deliveryTerms}
          notes={quote.notes}
        />
      </div>
    </div>
  );
}
