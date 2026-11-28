import type { Metadata } from "next";
import Link from "next/link";
import BreadcrumbSchema from "@/app/components/seo/BreadcrumbSchema";
import FaqSchema from "@/app/components/seo/FaqSchema";
import JsonLd from "@/app/components/seo/JsonLd";

export const metadata: Metadata = {
  title: "Industrial Tools Supplier in Delhi NCR | Optima Connect",
  description:
    "Industrial tools, power tools and test equipment supplier in Delhi NCR & Ghaziabad. Fast dispatch, GST invoice and verified wholesale rates.",
  keywords: [
    "industrial tools supplier Delhi NCR",
    "tools dealer Ghaziabad",
    "power tools wholesale Delhi",
    "testing equipment supplier Mohan Nagar",
    "hardware supplier Noida Ghaziabad",
    "multimeter supplier Delhi",
  ],
  alternates: {
    canonical: "https://www.optimaconnect.in/industrial-tools-supplier-delhi-ncr-ghaziabad",
  },
};

const LOCAL_FAQS = [
  {
    question: "Where is Optima Connect based?",
    answer:
      "Optima Connect Pvt. Ltd. is based in Mohan Nagar, Ghaziabad, Uttar Pradesh, close to Delhi, Noida, Sahibabad and the rest of the NCR.",
  },
  {
    question: "My work is stuck and I need a tool or instrument quickly in Delhi NCR. What should I do?",
    answer:
      "WhatsApp or call +91 9818230418 with the product or model and quantity. We confirm stock and the earliest dispatch for your location before you place the order.",
  },
  {
    question: "Can contractors and factories in NCR get a GST invoice?",
    answer:
      "Yes. Every confirmed order is billed by Optima Connect Pvt. Ltd. with the correct GST (CGST/SGST or IGST) and HSN codes. Share your GSTIN with the enquiry so it appears on the quotation and invoice.",
  },
  {
    question: "Which product ranges can I source from you in NCR?",
    answer:
      "Electrical testers, lab instruments, measuring tools, soldering equipment, hand and power tools and wiring supplies, from brands such as Fluke, UNI-T, HIOKI, INSIZE, Bakon, Taparia and Bosch.",
  },
];

export default function LocalDelhiNcrSupplierPage() {
  const localBusinessJsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: "Optima Connect - Industrial Tools & Equipment Supplier",
    image: "https://www.optimaconnect.in/logo1.png",
    telephone: "+91 9818230418",
    email: "support@optimaconnect.in",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Mohan Nagar",
      addressLocality: "Ghaziabad",
      addressRegion: "Uttar Pradesh",
      postalCode: "201007",
      addressCountry: "IN",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: 28.6755,
      longitude: 77.3828,
    },
    url: "https://www.optimaconnect.in/industrial-tools-supplier-delhi-ncr-ghaziabad",
    priceRange: "₹₹",
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
        opens: "09:30",
        closes: "18:30",
      },
    ],
    parentOrganization: {
      "@type": "Organization",
      name: "Optima Connect",
      legalName: "Optima Connect Pvt. Ltd.",
      url: "https://www.optimaconnect.in",
    },
    areaServed: [
      "Delhi NCR",
      "Ghaziabad",
      "Mohan Nagar",
      "Sahibabad Industrial Area",
      "Kavi Nagar",
      "Noida",
      "Greater Noida",
      "Okhla Industrial Area",
      "Patparganj",
      "Bawana Industrial Area",
      "Gurugram",
      "IMT Manesar",
      "Faridabad",
      "Sonipat",
      "Bhiwadi",
    ],
  };

  const whatsappMsg = encodeURIComponent(
    "Hi Optima Connect, I need an industrial tools quotation for my Delhi NCR / Ghaziabad facility."
  );

  return (
    <div className="w-full bg-gray-50/50 py-6 sm:py-10">
      <BreadcrumbSchema
        crumbs={[
          { name: "Home", path: "/" },
          { name: "Delhi NCR Supplier", path: "/industrial-tools-supplier-delhi-ncr-ghaziabad" },
        ]}
      />
      <FaqSchema faqs={LOCAL_FAQS} />
      <JsonLd data={localBusinessJsonLd} />

      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="mb-6 text-xs sm:text-sm text-gray-500 flex items-center gap-1.5">
          <Link href="/" className="hover:text-orange-600 transition-colors">Home</Link>
          <span className="text-gray-400">/</span>
          <span className="text-gray-900 font-medium">Delhi NCR &amp; Ghaziabad Supplier</span>
        </nav>

        {/* Hero Banner */}
        <div className="bg-white p-6 sm:p-10 rounded-2xl border border-gray-200 shadow-sm mb-10">
          <span className="inline-block px-3 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-bold uppercase tracking-wider mb-3">
            Regional Logistics &amp; Fulfillment Hub
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-gray-900 tracking-tight leading-tight">
            Industrial Tools &amp; Testing Equipment Supplier in Delhi NCR &amp; Ghaziabad
          </h1>
          <p className="mt-3 text-sm sm:text-base text-gray-600 leading-relaxed max-w-3xl">
            Operating from Mohan Nagar, Ghaziabad, Optima Connect is the trusted regional source for genuine industrial tools, power tools, digital testing instruments, and workshop hardware for manufacturing plants, electrical contractors, and institutional facilities across the National Capital Region.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={`https://wa.me/919818230418?text=${whatsappMsg}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm transition-all shadow-sm"
            >
              <span>💬 WhatsApp Delhi NCR Desk</span>
            </a>
            <a
              href="tel:+919818230418"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs sm:text-sm transition-all shadow-sm"
            >
              <span>📞 Call +91 9818230418</span>
            </a>
            <Link
              href="/bulk-order"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-300 hover:border-gray-400 text-gray-800 font-semibold text-xs sm:text-sm transition-all bg-white"
            >
              <span>Submit Local RFQ →</span>
            </Link>
          </div>
        </div>

        {/* Regional Industrial Hubs Served */}
        <div className="mb-10">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Industrial Belts Covered Across Delhi NCR</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 text-xs sm:text-sm">
            {[
              "Sahibabad Industrial Area",
              "Ghaziabad Site IV & Loni",
              "Noida Sector 57, 58, 63, 80",
              "Greater Noida Ecotech",
              "Okhla Industrial Area (Ph 1-3)",
              "Patparganj Industrial Estate",
              "Mayapuri & Naraina",
              "IMT Manesar & Gurugram",
              "Faridabad Sector 24 & 25",
              "Bawana & Narela Industrial Area",
              "Kundli & Rai (Sonipat)",
              "Alwar & Bhiwadi Border",
            ].map((hub) => (
              <div key={hub} className="bg-white p-3 rounded-xl border border-gray-200/80 flex items-center gap-2">
                <span className="text-orange-600 font-bold">📍</span>
                <span className="text-gray-800 font-medium">{hub}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top Industrial Categories in Stock for Fast Delhi-NCR Dispatch */}
        <div className="mb-10 bg-white p-6 sm:p-8 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Top Industrial Equipment in Stock</h2>
              <p className="text-xs sm:text-sm text-gray-500 mt-1">
                Direct dispatch from Mohan Nagar central warehouse to NCR factory sites.
              </p>
            </div>
            <Link
              href="/category"
              className="text-xs sm:text-sm font-semibold text-orange-600 hover:text-orange-700 hover:underline"
            >
              Browse All 80+ Categories &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs sm:text-sm">
            {[
              { name: "Digital Multimeters", slug: "multimeter", icon: "📟" },
              { name: "Digital Clamp Meters", slug: "clamp-meter", icon: "🗜️" },
              { name: "Industrial Power Tools", slug: "power-tools", icon: "⚡" },
              { name: "Soldering Stations & Rework", slug: "soldering-station", icon: "🔌" },
              { name: "Vernier Calipers & Gauges", slug: "vernier-caliper", icon: "📏" },
              { name: "Thermal Imaging Cameras", slug: "thermal-imager", icon: "🌡️" },
              { name: "Insulation Resistance Testers", slug: "insulation-tester", icon: "🔋" },
              { name: "Bosch Power Tool Spares", slug: "bosch-spare-parts", icon: "⚙️" },
              { name: "Cable Glands & Terminals", slug: "cable-glands", icon: "🔗" },
              { name: "Digital Storage Oscilloscopes", slug: "oscilloscope", icon: "📊" },
            ].map((cat) => (
              <Link
                key={cat.slug}
                href={`/category/${cat.slug}`}
                className="p-3 rounded-xl border border-gray-200/90 hover:border-orange-500 hover:bg-orange-50/40 transition-all flex flex-col justify-between group"
              >
                <div className="text-xl mb-1.5">{cat.icon}</div>
                <span className="font-semibold text-gray-900 group-hover:text-orange-700 leading-snug">
                  {cat.name}
                </span>
                <span className="text-[11px] text-gray-500 mt-2 font-medium">In Stock &rarr;</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Local Advantages */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-12">
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-600 font-bold flex items-center justify-center text-lg mb-3">⚡</div>
            <h3 className="text-base font-bold text-gray-900 mb-1">Fast Local Dispatch</h3>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              Centrally based in Ghaziabad with same-day order preparation and 24 to 48-hour delivery across NCR industrial clusters.
            </p>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 font-bold flex items-center justify-center text-lg mb-3">📄</div>
            <h3 className="text-base font-bold text-gray-900 mb-1">GST Tax Invoices</h3>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              Every purchase is backed by verified GSTIN documentation with full HSN code categorization for immediate Input Tax Credit (ITC).
            </p>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 font-bold flex items-center justify-center text-lg mb-3">🛡️</div>
            <h3 className="text-base font-bold text-gray-900 mb-1">100% Genuine Brands</h3>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              Direct tie-ups with authorized master distributors for Bosch, UNI-T, Mastech, Fluke, and Bakon with full warranty.
            </p>
          </div>
        </div>

        {/* Local FAQs */}
        <div className="border-t border-gray-200 pt-8">
          <h2 className="text-xl font-bold text-gray-900 mb-5">Frequently Asked Questions – Delhi NCR Supply</h2>
          <div className="space-y-4">
            {LOCAL_FAQS.map((faq) => (
              <div key={faq.question} className="bg-white p-5 rounded-xl border border-gray-200">
                <h3 className="text-sm sm:text-base font-bold text-gray-900 mb-1">{faq.question}</h3>
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
