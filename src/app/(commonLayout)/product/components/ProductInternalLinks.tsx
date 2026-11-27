import React from "react";
import Link from "next/link";
import { slugify } from "@/lib/utils/slug";

interface ProductInternalLinksProps {
  category?: string;
  brand?: string;
  currentProductName: string;
}

const VERTICAL_SIBLINGS: Record<string, Array<{ name: string; slug: string }>> = {
  "multimeter": [
    { name: "Clamp Meters", slug: "clamp-meter" },
    { name: "Oscilloscopes", slug: "oscilloscope" },
    { name: "Electrical Testers", slug: "electrical-tester" },
    { name: "Insulation Testers", slug: "insulation-tester" },
    { name: "Test Probes & Leads", slug: "test-probes-leads" },
    { name: "Temperature Meters", slug: "temperature-meter" },
  ],
  "clamp-meter": [
    { name: "Digital Multimeters", slug: "multimeter" },
    { name: "Insulation Testers", slug: "insulation-tester" },
    { name: "Electrical Testers", slug: "electrical-tester" },
    { name: "Thermal Imagers", slug: "thermal-imager" },
    { name: "Test Probes & Leads", slug: "test-probes-leads" },
  ],
  "oscilloscope": [
    { name: "Digital Multimeters", slug: "multimeter" },
    { name: "Function Generators", slug: "function-generator" },
    { name: "Spectrum Analyzers", slug: "spectrum-analyzer" },
    { name: "Test Probes & Leads", slug: "test-probes-leads" },
  ],
  "thermal-imager": [
    { name: "Temperature Meters", slug: "temperature-meter" },
    { name: "Digital Multimeters", slug: "multimeter" },
    { name: "Clamp Meters", slug: "clamp-meter" },
    { name: "Insulation Testers", slug: "insulation-tester" },
  ],
  "soldering-iron": [
    { name: "Soldering Stations", slug: "soldering-station" },
    { name: "Solder Wire & Flux", slug: "solder-wire" },
    { name: "Hot Air Guns", slug: "hot-air-gun" },
    { name: "Precision Tweezers", slug: "precision-tweezer" },
  ],
  "soldering-station": [
    { name: "Soldering Irons", slug: "soldering-iron" },
    { name: "Solder Wire", slug: "solder-wire" },
    { name: "Hot Air Guns", slug: "hot-air-gun" },
    { name: "Precision Tweezers", slug: "precision-tweezer" },
  ],
  "hot-air-gun": [
    { name: "Soldering Stations", slug: "soldering-station" },
    { name: "Solder Wire", slug: "solder-wire" },
    { name: "Power Tools", slug: "power-tools" },
    { name: "Air Blowers", slug: "air-blower" },
  ],
  "solder-wire": [
    { name: "Soldering Irons", slug: "soldering-iron" },
    { name: "Soldering Stations", slug: "soldering-station" },
    { name: "Precision Tweezers", slug: "precision-tweezer" },
    { name: "Hot Air Guns", slug: "hot-air-gun" },
  ],
  "power-tools": [
    { name: "Air Blowers", slug: "air-blower" },
    { name: "Pneumatic Tools", slug: "pneumatic-tools" },
    { name: "Abrasives & Cutting Wheels", slug: "abrasives" },
    { name: "Drill Machines", slug: "drill-machines" },
  ],
  "air-blower": [
    { name: "Power Tools", slug: "power-tools" },
    { name: "Pneumatic Tools", slug: "pneumatic-tools" },
    { name: "Vacuum Cleaners", slug: "vacuum-cleaner" },
  ],
  "pneumatic-tools": [
    { name: "Air Blowers", slug: "air-blower" },
    { name: "Power Tools", slug: "power-tools" },
    { name: "Abrasives", slug: "abrasives" },
  ],
  "vernier-caliper": [
    { name: "Feeler Gauges", slug: "feeler-gauge" },
    { name: "Micrometers", slug: "micrometer" },
    { name: "Sound Level Meters", slug: "sound-meter" },
    { name: "Digital Tachometers", slug: "tachometer" },
  ],
  "tachometer": [
    { name: "Sound Level Meters", slug: "sound-meter" },
    { name: "Vernier Calipers", slug: "vernier-caliper" },
    { name: "Temperature Meters", slug: "temperature-meter" },
  ],
  "sound-meter": [
    { name: "Digital Tachometers", slug: "tachometer" },
    { name: "Temperature Meters", slug: "temperature-meter" },
    { name: "Digital Multimeters", slug: "multimeter" },
  ],
};

const DEFAULT_SIBLINGS = [
  { name: "Digital Multimeters", slug: "multimeter" },
  { name: "Clamp Meters", slug: "clamp-meter" },
  { name: "Power Tools", slug: "power-tools" },
  { name: "Soldering Stations", slug: "soldering-station" },
  { name: "Vernier Calipers", slug: "vernier-caliper" },
  { name: "Air Blowers", slug: "air-blower" },
];

export default function ProductInternalLinks({
  category,
  brand,
  currentProductName,
}: ProductInternalLinksProps) {
  const catSlug = category ? slugify(category) : "industrial";
  const brandSlug = brand ? slugify(brand) : "";

  const siblings = (category && VERTICAL_SIBLINGS[catSlug])
    ? VERTICAL_SIBLINGS[catSlug]
    : DEFAULT_SIBLINGS.filter((s) => s.slug !== catSlug);

  return (
    <section className="w-full bg-white border border-gray-200 rounded-lg p-5 shadow-xs my-6" aria-label="Related Product Categories and Navigation">
      <h3 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
        <span className="text-orange-600">🔗</span> Explore More Industrial Supplies &amp; Related Categories
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs sm:text-sm">
        {category && (
          <div className="p-3 bg-orange-50/60 rounded-md border border-orange-100">
            <span className="block text-xs font-semibold text-orange-900 uppercase tracking-wide mb-1">
              Category Hub
            </span>
            <Link
              href={`/category/${catSlug}`}
              className="font-medium text-orange-700 hover:text-orange-800 hover:underline transition-colors inline-flex items-center gap-1"
            >
              Browse all {category} listings →
            </Link>
          </div>
        )}

        {brand && brandSlug && (
          <div className="p-3 bg-blue-50/60 rounded-md border border-blue-100">
            <span className="block text-xs font-semibold text-blue-900 uppercase tracking-wide mb-1">
              Brand Store
            </span>
            <Link
              href={`/brand/${brandSlug}`}
              className="font-medium text-blue-700 hover:text-blue-800 hover:underline transition-colors inline-flex items-center gap-1"
            >
              More from {brand} →
            </Link>
          </div>
        )}

        <div className="p-3 bg-gray-50 rounded-md border border-gray-100">
          <span className="block text-xs font-semibold text-gray-700 uppercase tracking-wide mb-1">
            B2B Procurement
          </span>
          <Link
            href="/bulk-order"
            className="font-medium text-gray-800 hover:text-orange-600 hover:underline transition-colors inline-flex items-center gap-1"
          >
            Request Bulk GST Quote on {category || "this product"} →
          </Link>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-gray-100">
        <span className="text-xs font-medium text-gray-500 uppercase tracking-wide mr-2">
          Related Categories:
        </span>
        <div className="inline-flex flex-wrap gap-2 mt-1">
          {siblings.map((sib) => (
            <Link
              key={sib.slug}
              href={`/category/${sib.slug}`}
              className="inline-block px-2.5 py-1 text-xs rounded-full bg-gray-100 text-gray-700 hover:bg-orange-100 hover:text-orange-700 transition-colors"
            >
              {sib.name}
            </Link>
          ))}
          <Link
            href="/products"
            className="inline-block px-2.5 py-1 text-xs rounded-full bg-orange-100 text-orange-800 hover:bg-orange-200 font-medium transition-colors"
          >
            All Products Catalog →
          </Link>
        </div>
      </div>
    </section>
  );
}

