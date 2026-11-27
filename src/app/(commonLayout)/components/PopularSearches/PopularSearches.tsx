import { cache } from "react";
import Link from "next/link";
import { slugify } from "@/lib/utils/slug";

const API_BASE_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;

interface PopularProduct {
  _id: string;
  name: string;
  urlSlug?: string;
}

const CATEGORY_GROUPS = [
  { label: "Thermal Imager", slug: "thermal-imager" },
  { label: "Crimping Tools", slug: "crimping-tools" },
  { label: "Bosch Spare Parts", slug: "bosch-spare-parts" },
  { label: "Electrical Tester", slug: "electrical-tester" },
  { label: "Power Tools", slug: "power-tools" },
  { label: "Drill Machine Price List", slug: "drill-machines" },
  { label: "Connectors", slug: "connectors" },
  { label: "Wire Connectors", slug: "wire-connectors" },
  { label: "Cable Glands", slug: "cable-glands" },
  { label: "Terminals", slug: "terminals" },
  { label: "Electrical Screwdriver", slug: "electrical-screwdriver" },
  { label: "Heavy Duty Multi-Pin Connectors", slug: "heavy-duty-multi-pin-connectors" },
  { label: "Multimeter", slug: "multimeter" },
  { label: "Abrasives", slug: "abrasives" },
  { label: "Screwdriver", slug: "screwdriver" },
  { label: "Battery", slug: "battery" },
  { label: "Soldering Iron", slug: "soldering-iron" },
  { label: "Torque Tester", slug: "torque-tester" },
  { label: "Clamp Meter", slug: "clamp-meter" },
  { label: "Vernier Caliper", slug: "vernier-caliper" },
  { label: "Test Probes & Leads", slug: "test-probes-leads" },
  { label: "Temperature Meter", slug: "temperature-meter" },
  { label: "Insulation Tester", slug: "insulation-tester" },
  { label: "Soldering Bits", slug: "soldering-bits" },
  { label: "Hand Tools", slug: "hand-tools" },
  { label: "Safety & PPE", slug: "safety-and-ppe" },
  { label: "Measuring Tools", slug: "measuring-tools" },
  { label: "Industrial Automation", slug: "industrial-automation" },
];

const DISPLAY_COUNT = 12;
const PRODUCTS_PER_CATEGORY = 10;

const getProductsByCategory = cache(async (slug: string): Promise<PopularProduct[]> => {
  if (!API_BASE_URL) return [];
  try {
    const res = await fetch(`${API_BASE_URL}/product/category/${slug}?compact=true&page=1&limit=${PRODUCTS_PER_CATEGORY}`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const json = await res.json();
    const items = Array.isArray(json.data) ? json.data : [];
    return items.map((p: any) => ({
      _id: String(p._id || ""),
      name: String(p.name || ""),
      urlSlug: p.urlSlug ? String(p.urlSlug) : undefined,
    }));
  } catch {
    return [];
  }
});

export default async function PopularSearches() {
  const populated: Array<{ label: string; slug: string; products: PopularProduct[] }> = [];

  for (let i = 0; i < CATEGORY_GROUPS.length; i += DISPLAY_COUNT) {
    if (populated.length >= DISPLAY_COUNT) break;
    const batch = CATEGORY_GROUPS.slice(i, i + (DISPLAY_COUNT - populated.length + 2));
    const results = await Promise.all(
      batch.map(async (group) => ({
        ...group,
        products: await getProductsByCategory(group.slug),
      }))
    );
    for (const r of results) {
      // The slice windows can overlap across iterations, so guard against pushing the
      // same category twice (which produced duplicate React keys on the homepage).
      if (r.products.length > 0 && !populated.some((p) => p.slug === r.slug)) {
        populated.push(r);
        if (populated.length >= DISPLAY_COUNT) break;
      }
    }
  }

  if (populated.length === 0) return null;

  return (
    <section className="w-full py-2.5 sm:py-3.5 px-3 sm:px-5 bg-white rounded-lg shadow-sm">
      <h2 className="text-lg sm:text-xl font-bold text-center mb-2.5 sm:mb-3 text-gray-900">
        Popular Searches
      </h2>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
        {populated.map((group, gi) => (
          <div key={`${group.slug}-${gi}`} className="h-full flex flex-col min-w-0">
            <Link
              href={`/category/${group.slug}`}
              prefetch={false}
              className="block w-full truncate whitespace-nowrap flex items-center text-xs sm:text-sm font-bold text-[#0A3D62] hover:text-orange-600 mb-1 pb-1 border-b border-gray-200"
              title={group.label}
            >
              {group.label}
            </Link>
            <ul className="space-y-0.5 sm:space-y-1 w-full min-w-0">
              {group.products.slice(0, PRODUCTS_PER_CATEGORY).map((product) => (
                <li key={product._id} className="w-full min-w-0">
                  <Link
                    href={`/product/${product.urlSlug || (product.name ? slugify(product.name) : product._id)}`}
                    prefetch={false}
                    className="ig-popular-link"
                    title={product.name}
                  >
                    {product.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
