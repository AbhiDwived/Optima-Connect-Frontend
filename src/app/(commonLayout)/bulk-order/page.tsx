import type { Metadata } from "next";
import Link from "next/link";
import RequestQuoteForm from "../request-quote/RequestQuoteForm";
import FaqSchema from "@/app/components/seo/FaqSchema";
import BreadcrumbSchema from "@/app/components/seo/BreadcrumbSchema";

export const metadata: Metadata = {
  title: "Bulk Order & B2B RFQ | Industrial Supplies India",
  description:
    "Buy industrial tools, testing equipment & supplies in bulk. Tiered wholesale discounts, verified distributors, GST invoice & door delivery across India.",
  keywords: [
    "bulk industrial tools",
    "wholesale tools supplier India",
    "B2B RFQ tools",
    "bulk power tools Delhi NCR",
    "clamp meter wholesale",
    "drill machine bulk order",
    "industrial supplies quotation",
  ],
  alternates: {
    canonical: "https://www.optimaconnect.in/bulk-order",
  },
};

const B2B_FAQS = [
  {
    question: "What is the minimum order quantity (MOQ) for bulk pricing?",
    answer:
      "For most power tools, testing instruments, and equipment, bulk tier discounts start from 5 to 10 units. For consumables, wire connectors, and spare parts, bulk pack sizes start from 50 to 500 units.",
  },
  {
    question: "Do you provide a formal GST tax invoice for Input Tax Credit (ITC)?",
    answer:
      "Yes, 100% of bulk orders processed on Optima Connect are accompanied by an official GST tax invoice showing your company GSTIN, HSN codes, and applicable 18% or 28% GST for complete input tax credit.",
  },
  {
    question: "How fast will I receive a quotation after submitting an RFQ?",
    answer:
      "Standard RFQ submissions receive formal distributor quotations within 2 to 4 business hours. If you need an instant quotation, reach out via our dedicated WhatsApp B2B desk (+91 9818230418).",
  },
  {
    question: "Can I submit an Excel Bill of Quantities (BoQ) or purchase tender?",
    answer:
      "Yes. You can upload or share your BoQ Excel spreadsheet or procurement list directly through WhatsApp (+91 9818230418) or by detailing line items in the RFQ message box below.",
  },
  {
    question: "What delivery options and timelines are available for heavy shipments?",
    answer:
      "We partner with leading surface and air cargo logistics providers (including Delhivery, BlueDart, and V-Trans) to deliver bulk shipments to over 19,000 PIN codes across India within 2 to 5 business days.",
  },
];

export default function BulkOrderPage() {
  const whatsappMsg = encodeURIComponent(
    "Hi Optima Connect B2B Desk, I would like to request a bulk wholesale quotation for my company."
  );

  return (
    <div className="w-full bg-gray-50/50 py-6 sm:py-10">
      <BreadcrumbSchema
        crumbs={[
          { name: "Home", path: "/" },
          { name: "Bulk Order & B2B RFQ", path: "/bulk-order" },
        ]}
      />
      <FaqSchema faqs={B2B_FAQS} />

      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="mb-6 text-xs sm:text-sm text-gray-500 flex items-center gap-1.5">
          <Link href="/" className="hover:text-orange-600 transition-colors">Home</Link>
          <span className="text-gray-400">/</span>
          <span className="text-gray-900 font-medium">Bulk Order &amp; B2B RFQ</span>
        </nav>

        {/* Hero Section */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <span className="inline-block px-3 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-bold uppercase tracking-wider mb-3">
            Optima Connect B2B Procurement Hub
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-gray-900 tracking-tight leading-tight">
            Bulk Order &amp; Custom Wholesale RFQ
          </h1>
          <p className="mt-3 text-sm sm:text-base text-gray-600 leading-relaxed">
            Source power tools, testing instruments, and factory hardware directly from verified manufacturers and authorized master distributors with tiered wholesale discounts and 100% GST input tax credit.
          </p>
        </div>

        {/* 4-Step Process Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
          <div className="bg-white p-5 rounded-xl border border-gray-200/80 shadow-xs">
            <div className="w-9 h-9 rounded-lg bg-orange-500/10 text-orange-600 font-bold flex items-center justify-center mb-3">1</div>
            <h2 className="text-base font-bold text-gray-900 mb-1">Submit Requirement</h2>
            <p className="text-xs text-gray-600 leading-relaxed">Fill out the quick RFQ form below or send your Bill of Quantities (BoQ) via WhatsApp.</p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-gray-200/80 shadow-xs">
            <div className="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-600 font-bold flex items-center justify-center mb-3">2</div>
            <h2 className="text-base font-bold text-gray-900 mb-1">Verified Quotes</h2>
            <p className="text-xs text-gray-600 leading-relaxed">Receive volume-tiered wholesale quotes directly from authorized brand distributors.</p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-gray-200/80 shadow-xs">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-600 font-bold flex items-center justify-center mb-3">3</div>
            <h2 className="text-base font-bold text-gray-900 mb-1">GST Tax Invoice</h2>
            <p className="text-xs text-gray-600 leading-relaxed">Get compliant 18% or 28% GST tax invoices with HSN codes to claim full Input Tax Credit (ITC).</p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-gray-200/80 shadow-xs">
            <div className="w-9 h-9 rounded-lg bg-purple-500/10 text-purple-600 font-bold flex items-center justify-center mb-3">4</div>
            <h2 className="text-base font-bold text-gray-900 mb-1">Doorstep Dispatch</h2>
            <p className="text-xs text-gray-600 leading-relaxed">Inspected, insured bulk cargo dispatch delivering directly to your site or warehouse.</p>
          </div>
        </div>

        {/* WhatsApp Fast-Track Banner */}
        <div className="mb-10 p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-300">Fastest Response (Under 15 Mins)</span>
            <h2 className="text-lg sm:text-xl font-bold text-white mt-1">Need an Immediate Bulk Quote or Have a BoQ?</h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5">Chat directly with our B2B procurement specialists on WhatsApp (+91 9818230418).</p>
          </div>
          <a
            href={`https://wa.me/919818230418?text=${whatsappMsg}`}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-gray-950 font-bold text-xs sm:text-sm transition-all shadow-sm"
          >
            <span>💬 WhatsApp B2B Desk</span>
          </a>
        </div>

        {/* RFQ Form Container */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-16">
          <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-2xl border border-gray-200 shadow-sm">
            <h2 className="text-xl font-bold text-gray-900 mb-1">Submit Your Bulk Order Request</h2>
            <p className="text-xs sm:text-sm text-gray-600 mb-6">
              Enter your specifications, model numbers, and required quantities. A dedicated B2B representative will get in touch.
            </p>
            <RequestQuoteForm />
          </div>

          {/* Popular Bulk Categories Sidebar */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs">
              <h3 className="text-base font-bold text-gray-900 mb-3">Popular B2B Wholesale Categories</h3>
              <ul className="divide-y divide-gray-100 text-xs sm:text-sm">
                <li>
                  <Link href="/category/drill-machines" className="py-2.5 flex items-center justify-between text-gray-700 hover:text-orange-600 transition-colors font-medium">
                    <span>Power Tools &amp; Drill Machines</span>
                    <span className="text-gray-400">→</span>
                  </Link>
                </li>
                <li>
                  <Link href="/category/clamp-meter" className="py-2.5 flex items-center justify-between text-gray-700 hover:text-orange-600 transition-colors font-medium">
                    <span>Digital Clamp Meters &amp; True RMS</span>
                    <span className="text-gray-400">→</span>
                  </Link>
                </li>
                <li>
                  <Link href="/category/thermal-imager" className="py-2.5 flex items-center justify-between text-gray-700 hover:text-orange-600 transition-colors font-medium">
                    <span>Thermal Imagers &amp; Cameras</span>
                    <span className="text-gray-400">→</span>
                  </Link>
                </li>
                <li>
                  <Link href="/category/soldering-station" className="py-2.5 flex items-center justify-between text-gray-700 hover:text-orange-600 transition-colors font-medium">
                    <span>Soldering Stations &amp; SMD Rework</span>
                    <span className="text-gray-400">→</span>
                  </Link>
                </li>
                <li>
                  <Link href="/category/wire-connectors" className="py-2.5 flex items-center justify-between text-gray-700 hover:text-orange-600 transition-colors font-medium">
                    <span>Wire Joint Connectors &amp; Terminals</span>
                    <span className="text-gray-400">→</span>
                  </Link>
                </li>
                <li>
                  <Link href="/category/bosch-spare-parts" className="py-2.5 flex items-center justify-between text-gray-700 hover:text-orange-600 transition-colors font-medium">
                    <span>Bosch Power Tool Spare Parts</span>
                    <span className="text-gray-400">→</span>
                  </Link>
                </li>
              </ul>
            </div>

            <div className="bg-orange-50/60 p-5 rounded-2xl border border-orange-200/70 text-xs text-gray-700">
              <h4 className="font-bold text-orange-950 mb-1 text-sm">Corporate &amp; Institutional Procurement</h4>
              <p className="leading-relaxed">
                We support formal vendor onboarding, purchase orders (PO), vendor code generation, and enterprise credit terms for qualified educational labs, defense contractors, and large OEMs.
              </p>
            </div>
          </div>
        </div>

        {/* Visible FAQ Section */}
        <div className="border-t border-gray-200 pt-10">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-6 text-center">Frequently Asked Questions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-4xl mx-auto">
            {B2B_FAQS.map((faq) => (
              <div key={faq.question} className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs">
                <h3 className="text-sm sm:text-base font-bold text-gray-900 mb-1.5">{faq.question}</h3>
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
