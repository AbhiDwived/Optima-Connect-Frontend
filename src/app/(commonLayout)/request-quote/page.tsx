import { Metadata } from "next";
import Link from "next/link";
import RequestQuoteForm from "./RequestQuoteForm";

export const metadata: Metadata = {
  title: "Request a Bulk Quote & B2B Wholesale Pricing",
  description:
    "Submit your bulk tool and equipment requirements to receive custom wholesale pricing directly from verified suppliers on Optima Connect.",
  keywords: [
    "request quote",
    "bulk purchase industrial tools",
    "wholesale quotation India",
    "B2B RFQ online",
    "Optima Connect bulk order",
    "custom machinery quotes",
  ],
  alternates: {
    canonical: "/request-quote",
  },
};

export default function RequestQuotePage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-6 sm:py-10">
      {/* Visual Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-6 text-xs sm:text-sm text-gray-500 flex items-center gap-1.5"
      >
        <Link href="/" className="hover:text-orange-600 transition-colors">
          Home
        </Link>
        <span className="text-gray-400">/</span>
        <span className="text-gray-900 font-medium">Request a Quote</span>
      </nav>

      <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 text-center">
        Request a Custom Quote
      </h1>
      <p className="mt-2 text-sm sm:text-base text-gray-600 text-center">
        Tell us what you&apos;re looking to buy in bulk. Our team will respond directly
        with pricing and availability.
      </p>

      <div className="mt-6 bg-white border rounded-xl shadow-sm p-5 sm:p-8">
        <RequestQuoteForm />
      </div>
    </div>
  );
}
