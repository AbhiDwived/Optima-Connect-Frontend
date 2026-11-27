import Link from "next/link";
import { calculateFinalPrice, formatPrice, getGstRate } from "@/lib/utils/productUtils";
import { slugify } from "@/lib/utils/slug";

/**
 * Categories that get a live "Price List" table (buyers search "<product> price list / price in India").
 * The table is built from the products the page already fetched, so prices always match the listing.
 */
export const PRICE_LIST_CATEGORIES: Record<string, string> = {
  "drill-machines": "Drill Machine",
  "clamp-meter": "Clamp Meter",
  "air-blower": "Air Blower Machine",
  "bosch-spare-parts": "Bosch Spare Parts",
  "soldering-iron": "Soldering Iron & Rod",
  "tachometer": "Digital Tachometer",
  "thermal-imager": "Thermal Imager",
  "multimeter": "Digital Multimeter",
  "electrical-tester": "Electrical Tester",
  "soldering-station": "Soldering Station",
  "wire-connectors": "Wire Joint Connector",
  "heavy-duty-multi-pin-connectors": "Heavy Duty Multi-Pin Connector",
  "esd-supplies": "ESD Supplies & Equipment",
  "terminals": "Industrial Cable Terminals",
  "oscilloscope": "Digital Storage Oscilloscope (DSO)",
};

export type PriceListProduct = {
  _id: string;
  name: string;
  brand?: string;
  price: number;
  discountPrice?: number;
  finalPrice?: number;
  discountPercentage?: number;
  gstRate?: number;
  urlSlug?: string;
  slug?: unknown;
};

// Key specs extracted from product title for rich comparison tables
function detectProductType(name: string): string {
  if (/demolition|breaker/i.test(name)) return "Demolition hammer";
  if (/impact wrench/i.test(name)) return "Impact wrench";
  if (/rotary hammer|hammer drill|\bSDS\b/i.test(name)) return "Rotary hammer";
  if (/impact drill/i.test(name)) return "Impact drill";
  if (/cordless|\bli\b|-li\b|18\s?v/i.test(name)) return "Cordless drill";
  if (/true[\s-]?rms/i.test(name)) return "True RMS";
  if (/non[\s-]?contact|laser/i.test(name)) return "Non-Contact Laser";
  if (/contact/i.test(name)) return "Contact";
  if (/lead[\s-]?free/i.test(name)) return "Lead-Free";
  if (/variable\s?speed/i.test(name)) return "Variable Speed";
  return "";
}

const extractPower = (name: string): string => name.match(/(\d{2,4})\s?W\b/i)?.[1] ? `${name.match(/(\d{2,4})\s?W\b/i)![1]}W` : "";
const extractCurrent = (name: string): string => name.match(/(\d{2,4})\s?A\b/i)?.[1] ? `${name.match(/(\d{2,4})\s?A\b/i)![1]}A` : "";
const extractSize = (name: string): string => name.match(/(\d{1,2})\s?mm\b/i)?.[1] ? `${name.match(/(\d{1,2})\s?mm\b/i)![1]}mm` : "";

function productHref(p: PriceListProduct): string {
  const raw = p.urlSlug || (typeof p.slug === "string" ? p.slug : "") || (p.name ? slugify(p.name) : p._id);
  return `/product/${encodeURIComponent(raw)}`;
}

export default function CategoryPriceList({
  label,
  products,
}: {
  label: string;
  products: PriceListProduct[];
}) {
  const rows = products
    .map((p) => ({
      p,
      sellingPrice: calculateFinalPrice(p.price, p.discountPrice, p.discountPercentage, p.finalPrice),
      type: detectProductType(p.name),
      power: extractPower(p.name),
      current: extractCurrent(p.name),
      chuck: extractSize(p.name),
    }))
    .filter((r) => r.sellingPrice > 0)
    .sort((a, b) => a.sellingPrice - b.sellingPrice);

  if (rows.length === 0) return null;

  // Only show a name-derived column when it is filled for at least 15% of the rows,
  // otherwise the table is mostly dashes.
  const filled = (pick: (r: (typeof rows)[number]) => string) =>
    rows.filter((r) => pick(r)).length / rows.length >= 0.15;
  const showType = filled((r) => r.type);
  const showPower = filled((r) => r.power);
  const showCurrent = filled((r) => r.current);
  const showChuck = filled((r) => r.chuck);
  const gstRate = getGstRate(products[0] as { gstRate?: number });
  const updated = new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  return (
    <section className="w-full mt-8 px-4" aria-labelledby="category-price-list-heading">
      <h2 id="category-price-list-heading" className="text-lg sm:text-xl font-bold text-gray-900 mb-2">
        {label} Price List in India
      </h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left border border-gray-200">
          <caption className="text-left text-xs text-gray-600 py-2">
            {label} price list (updated {updated}). Prices are per unit, excluding {gstRate}% GST.
          </caption>
          <thead className="bg-gray-50 text-gray-800">
            <tr>
              <th scope="col" className="px-3 py-2 font-semibold">Model</th>
              <th scope="col" className="px-3 py-2 font-semibold">Brand</th>
              {showType && <th scope="col" className="px-3 py-2 font-semibold">Type</th>}
              {showPower && <th scope="col" className="px-3 py-2 font-semibold">Power</th>}
              {showCurrent && <th scope="col" className="px-3 py-2 font-semibold">Current</th>}
              {showChuck && <th scope="col" className="px-3 py-2 font-semibold">Size</th>}
              <th scope="col" className="px-3 py-2 font-semibold text-right">Price (+ {gstRate}% GST)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ p, sellingPrice, type, power, current, chuck }) => (
              <tr key={p._id} className="border-t border-gray-200 hover:bg-gray-50/60 transition-colors">
                <td className="px-3 py-1">
                  <Link href={productHref(p)} prefetch={false} className="text-accent-orange-dark font-medium hover:underline inline-flex items-center min-h-[44px] py-1">
                    {p.name}
                  </Link>
                </td>
                <td className="px-3 py-2 text-gray-700">{p.brand || "–"}</td>
                {showType && <td className="px-3 py-2 text-gray-700">{type || "–"}</td>}
                {showPower && <td className="px-3 py-2 text-gray-700">{power || "–"}</td>}
                {showCurrent && <td className="px-3 py-2 text-gray-700">{current || "–"}</td>}
                {showChuck && <td className="px-3 py-2 text-gray-700">{chuck || "–"}</td>}
                <td className="px-3 py-2 text-right font-semibold text-gray-900">₹{formatPrice(sellingPrice)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
