import type { Metadata } from "next";
import Link from "next/link";
import BreadcrumbSchema from "@/app/components/seo/BreadcrumbSchema";
import { SITE_URL } from "@/app/components/seo/seoConstants";
import { TOP_INDUSTRIAL_HUBS, INDEXED_CITY_SLUGS } from "./[citySlug]/hubData";
import LocationsDirectoryClient from "./LocationsDirectoryClient";

export const metadata: Metadata = {
  title: "Industrial Tools & Equipment Supply Across 117 Cities in India | Optima Connect",
  description:
    "Explore Optima Connect's B2B supply network across India's 117 industrial hubs — including Pune, Coimbatore, Chennai, Ludhiana, Morbi, Bhilai & Delhi NCR. Fast dispatch with GST invoices.",
  alternates: {
    canonical: `${SITE_URL}/locations`,
  },
};

export default function IndustrialLocationsIndexPage() {
  const hubsList = Object.values(TOP_INDUSTRIAL_HUBS);
  const indexedHubs = INDEXED_CITY_SLUGS.map((slug) => TOP_INDUSTRIAL_HUBS[slug]).filter(Boolean);

  const regionOrder: ("North" | "West" | "South" | "East" | "Central")[] = [
    "North", "West", "South", "East", "Central"
  ];

  const groupedIndexedHubs = regionOrder.map((region) => ({
    region,
    hubs: indexedHubs.filter((h) => h.region === region),
  })).filter((g) => g.hubs.length > 0);

  return (
    <div className="w-full bg-gray-50/60 py-6 sm:py-10">
      <BreadcrumbSchema
        crumbs={[
          { name: "Home", path: "/" },
          { name: "Industrial Locations", path: "/locations" },
        ]}
      />

      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16">
        <nav aria-label="Breadcrumb" className="mb-6 text-xs sm:text-sm text-gray-500 flex items-center gap-1.5">
          <Link href="/" prefetch={false} className="hover:text-orange-600 transition-colors">
            Home
          </Link>
          <span className="text-gray-400">/</span>
          <span className="text-gray-900 font-medium">All 117 Industrial Hubs</span>
        </nav>

        {/* Hero Section */}
        <div className="bg-white p-6 sm:p-10 rounded-2xl border border-gray-200 shadow-sm mb-8">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="px-3 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-bold uppercase tracking-wider">
              National Logistics &amp; Distribution
            </span>
            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200/60">
              117 Industrial Clusters Covered
            </span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-gray-900 tracking-tight leading-tight">
            Industrial Tools, Testing Instruments &amp; Equipment Supply in India
          </h1>
          <p className="mt-3 text-sm sm:text-base text-gray-600 leading-relaxed max-w-4xl">
            Operating from our central fulfillment and logistics hub in Mohan Nagar, Ghaziabad (Delhi NCR), Optima Connect delivers certified industrial power tools, digital testing meters, and workshop hardware to all 117 industrial hubs across India with 100% tax-deductible B2B GST invoices.
          </p>
        </div>

        {/* Central Operations Hub (Delhi-NCR) */}
        <div className="mb-8">
          <div className="bg-white p-6 rounded-2xl border-2 border-orange-200 bg-orange-50/20 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-bold text-base text-gray-900">Delhi NCR &amp; Ghaziabad HQ Hub</span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-orange-600 text-white">
                  Express 24h Dispatch
                </span>
              </div>
              <p className="text-xs sm:text-sm text-gray-600 max-w-2xl leading-relaxed">
                Central distribution center serving Sahibabad, Mohan Nagar, Noida, Greater Noida, Faridabad, Gurugram, and Manesar auto clusters with direct warehouse pickup and local UP/Delhi GST billing.
              </p>
            </div>
            <Link
              href="/industrial-tools-supplier-delhi-ncr-ghaziabad"
              prefetch={false}
              className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-xs sm:text-sm shrink-0 transition-colors shadow-xs"
            >
              View Delhi NCR Hub &rarr;
            </Link>
          </div>
        </div>

        {/* Top 22 Primary Industrial Hubs Section */}
        <div className="mb-12">
          <div className="mb-6">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-orange-600 text-white">
                Primary Industrial Hubs
              </span>
              <span className="text-xs text-gray-500 font-medium">
                22 High-Demand Manufacturing Corridors with Dedicated Support
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight">
              Direct Supply &amp; Procurement Hubs by Region
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 mt-1 max-w-3xl leading-relaxed">
              Serving India&apos;s leading automotive, machine tools, aerospace, pump foundries, and steel manufacturing plants with express dispatch and dedicated B2B GST invoicing.
            </p>
          </div>

          <div className="space-y-6">
            {groupedIndexedHubs.map((group) => (
              <div key={group.region} className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-200 shadow-xs">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-gray-100">
                  <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-orange-600"></span>
                    {group.region} India ({group.hubs.length} Hubs)
                  </h3>
                  <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200/60">
                    ⚡ {group.region === "North" || group.region === "Central" ? "24–48h Dispatch" : "2–4 Days Transit"}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5">
                  {group.hubs.map((hub) => (
                    <Link
                      key={hub.slug}
                      href={`/locations/${hub.slug}`}
                      prefetch={false}
                      className="p-4 rounded-xl border border-gray-200 bg-gray-50/40 hover:bg-orange-50/30 hover:border-orange-400 transition-all flex flex-col justify-between group"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="font-bold text-sm text-gray-900 group-hover:text-orange-700 transition-colors">
                            {hub.cityName}
                          </span>
                          <span className="text-[10px] font-semibold text-gray-500 bg-white px-1.5 py-0.5 rounded border border-gray-200">
                            {hub.state}
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
                          {hub.heroTagline}
                        </p>
                      </div>
                      <div className="mt-3 pt-2.5 border-t border-gray-200/60 flex items-center justify-between text-[11px]">
                        <span className="text-gray-500 font-medium truncate max-w-[170px]">
                          {hub.primaryIndustries.slice(0, 2).join(", ")}
                        </span>
                        <span className="font-bold text-orange-600 group-hover:underline inline-flex items-center gap-0.5 shrink-0">
                          View &rarr;
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Searchable Directory of all 117 Hubs */}
        <div className="mb-12">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Explore All 117 Industrial Clusters by Region
              </h2>
              <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                Browse our complete pan-India logistics network. All 117 hubs qualify for direct warehouse dispatch and verified B2B tax invoices.
              </p>
            </div>
            <Link
              href="/bulk-order"
              prefetch={false}
              className="text-xs sm:text-sm font-semibold text-orange-600 hover:text-orange-700 hover:underline"
            >
              Submit Factory RFQ &rarr;
            </Link>
          </div>

          <LocationsDirectoryClient hubs={hubsList} />
        </div>

        {/* Pan-India Coverage Assurance */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-gray-200 text-center">
          <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-2">
            Looking for Bulk Institutional Pricing for Your Plant?
          </h2>
          <p className="text-xs sm:text-sm text-gray-600 max-w-2xl mx-auto leading-relaxed mb-5">
            We provide official manufacturer warranty support, NABL test reports, and dedicated account management for corporate plants, EPC contractors, and MSMEs across all 117 industrial cities.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/category"
              prefetch={false}
              className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-xs sm:text-sm transition-colors"
            >
              Browse National Catalog
            </Link>
            <Link
              href="/bulk-order"
              prefetch={false}
              className="px-5 py-2.5 rounded-xl border border-gray-300 hover:border-gray-400 text-gray-800 font-semibold text-xs sm:text-sm bg-white transition-colors"
            >
              Submit Factory RFQ
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
