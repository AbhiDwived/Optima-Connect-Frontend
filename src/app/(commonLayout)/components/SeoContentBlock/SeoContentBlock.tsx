import Link from "next/link";
import { getCarouselCategories } from "../ui/CategoryCarouselSection";

const API_BASE_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;

async function getSlugSet(path: string): Promise<Set<string>> {
  if (!API_BASE_URL) return new Set();
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return new Set();
    const json = await res.json();
    const slugs = Array.isArray(json.data) ? json.data.map((c: { slug: string }) => c.slug) : [];
    return new Set(slugs);
  } catch {
    return new Set();
  }
}

function CategoryMention({
  slug,
  label,
}: {
  slug: string;
  label: string;
  availableSlugs?: Set<string>;
}) {
  return (
    <Link
      href={`/category/${slug}`}
      className="font-semibold text-orange-700 hover:text-orange-800 hover:underline transition-colors"
    >
      {label}
    </Link>
  );
}

function BrandMention({
  slug,
  label,
  availableSlugs,
}: {
  slug: string;
  label: string;
  availableSlugs: Set<string>;
}) {
  if (availableSlugs.has(slug)) {
    return (
      <Link
        href={`/brand/${slug}`}
        className="font-semibold text-orange-700 hover:text-orange-800 hover:underline transition-colors"
      >
        {label}
      </Link>
    );
  }
  return <>{label}</>;
}

interface SeoContentBlockProps {
  prefetchedCategories?: Array<{ slug?: string }>;
  prefetchedBrands?: Array<{ slug?: string }>;
}

export default async function SeoContentBlock({
  prefetchedCategories,
  prefetchedBrands,
}: SeoContentBlockProps = {}) {
  const categoriesPromise =
    prefetchedCategories && prefetchedCategories.length > 0
      ? Promise.resolve(new Set(prefetchedCategories.map((c) => c.slug || "").filter(Boolean)))
      : getCarouselCategories().then(
          (cats) => new Set(cats.map((c) => c.slug || "").filter(Boolean))
        );

  const brandsPromise =
    prefetchedBrands && prefetchedBrands.length > 0
      ? Promise.resolve(new Set(prefetchedBrands.map((b) => b.slug || "").filter(Boolean)))
      : getSlugSet(`/brand?compact=true`);

  const [availableSlugs, brandSlugs] = await Promise.all([
    categoriesPromise,
    brandsPromise,
  ]);

  const C = (slug: string, label: string) => <CategoryMention slug={slug} label={label} availableSlugs={availableSlugs} />;
  const B = (slug: string, label: string) => <BrandMention slug={slug} label={label} availableSlugs={brandSlugs} />;
  const linkCls = "font-semibold text-orange-700 hover:text-orange-800 hover:underline transition-colors";
  const h3Cls = "text-[15px] sm:text-base font-semibold tracking-tight text-gray-900 mb-2";
  const sep = <span className="text-gray-300"> · </span>;

  // Main category → a few of its sub-categories, shown as one line each.
  const ranges: { main: [string, string]; subs: [string, string][] }[] = [
    { main: ["electrical-testers", "Electrical Testers"], subs: [["multimeters", "Multimeters"], ["clamp-meters", "Clamp Meters"], ["insulation-testers", "Insulation Testers"], ["earth-testers", "Earth Testers"]] },
    { main: ["lab-instruments", "Lab Instruments"], subs: [["oscilloscopes", "Oscilloscopes"], ["dc-power-supplies", "DC Power Supplies"], ["function-generators", "Function Generators"]] },
    { main: ["measuring-instruments", "Measuring Instruments"], subs: [["thermal-cameras", "Thermal Cameras"], ["thermometers", "Thermometers"], ["environment-meters", "Environment Meters"]] },
    { main: ["measuring-tools", "Measuring Tools"], subs: [["vernier-calipers", "Vernier Calipers"], ["micrometers", "Micrometers"], ["dial-indicators", "Dial Indicators"]] },
    { main: ["soldering", "Soldering"], subs: [["soldering-stations", "Soldering Stations"], ["soldering-irons", "Soldering Irons"], ["hot-air-guns", "Hot Air Guns"]] },
    { main: ["hand-tools", "Hand Tools"], subs: [["sockets", "Sockets"], ["spanners-and-wrenches", "Spanners"], ["crimping-tools", "Crimping Tools"]] },
    { main: ["power-tools", "Power Tools"], subs: [["drill-machines", "Drill Machines"], ["angle-grinders", "Angle Grinders"], ["impact-wrenches", "Impact Wrenches"]] },
    { main: ["wiring-and-connectors", "Wiring & Connectors"], subs: [["cable-glands", "Cable Glands"], ["terminals-and-lugs", "Terminals & Lugs"], ["multi-pin-connectors", "Multi-Pin Connectors"]] },
  ];

  return (
    <section className="w-full py-3 sm:py-5 px-4 bg-white rounded-lg shadow-sm">
      <div className="w-full text-gray-800 text-[13px] sm:text-sm leading-relaxed">
        <h2 className="text-lg sm:text-xl font-bold tracking-tight text-gray-900 mb-4">
          Optima Connect: Test Instruments, Tools &amp; Electrical Supplies, Quoted Directly
        </h2>
        <p className="mb-6 max-w-4xl">
          Optima Connect works with factories, labs, contractors and service teams that need the right instrument or
          tool, at a fair price, without chasing several suppliers. Browse the catalogue with prices on display, tell
          us what you need, and get one clear quotation from Optima Connect Pvt. Ltd., Ghaziabad.
        </p>

        <div className="columns-1 lg:columns-2 lg:gap-10">
          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>Our Core Ranges</h3>
            <ul className="space-y-1.5">
              {ranges.map((r) => (
                <li key={r.main[0]}>
                  {C(r.main[0], r.main[1])}
                  <span className="text-gray-500">: </span>
                  {r.subs.map(([slug, label], i) => (
                    <span key={slug}>
                      {i > 0 && sep}
                      {C(slug, label)}
                    </span>
                  ))}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-gray-600">
              Also available: {C("power-tool-accessories", "Power Tool Accessories")}, {C("esd-and-lab-supplies", "ESD & Lab Supplies")},{" "}
              {C("air-tools-and-cleaning", "Air Tools & Cleaning")}, {C("automotive-tools", "Automotive Tools")},{" "}
              {C("networking-and-cables", "Networking & Cables")} and {C("electronics-and-diy", "Electronics & DIY")}.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>Buying from Optima Connect, in Three Steps</h3>
            <ol className="list-decimal list-inside space-y-1.5">
              <li>
                <strong className="text-gray-900">See the price first.</strong> Every listing shows the MRP, our price
                and the GST rate, so you can plan the budget before you call.
              </li>
              <li>
                <strong className="text-gray-900">Ask once.</strong> Tap &quot;Get Best Quote&quot; or WhatsApp on a
                product, or send your full list through{" "}
                <Link href="/request-quote" className={linkCls}>
                  Request a Quote
                </Link>
                .
              </li>
              <li>
                <strong className="text-gray-900">Get one quotation and one invoice.</strong> We confirm price, stock and
                dispatch, and bill everything on a single GST invoice.
              </li>
            </ol>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>Brands We Work With</h3>
            <ul className="space-y-1">
              <li>
                <span className="text-gray-500">Test &amp; measurement: </span>
                {B("fluke", "Fluke")}, {B("hioki", "HIOKI")}, {B("testo", "Testo")}, {B("uni-t", "UNI-T")},{" "}
                {B("htc-instruments", "HTC Instruments")}, {B("metroq", "MetroQ")}, {B("owon", "OWON")}, {B("hantek", "Hantek")}
              </li>
              <li>
                <span className="text-gray-500">Precision measuring: </span>
                {B("insize", "INSIZE")}
              </li>
              <li>
                <span className="text-gray-500">Soldering: </span>
                {B("bakon", "Bakon")}, {B("weller", "Weller")}, {B("yihua", "YIHUA")}, {B("soldron", "Soldron")}, {B("atten", "ATTEN")}
              </li>
              <li>
                <span className="text-gray-500">Hand &amp; power tools: </span>
                {B("taparia", "Taparia")}, {B("stanley", "STANLEY")}, {B("jainson", "Jainson")}, {B("bosch", "Bosch")},{" "}
                {B("polymak", "Polymak")}, {B("ingersoll-rand", "Ingersoll Rand")}
              </li>
            </ul>
            <p className="mt-2">
              <Link href="/brand" className={linkCls}>
                See every brand
              </Link>
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>Not Sure Which Model You Need?</h3>
            <p>
              Tell us the job instead of the part number: the voltage or current you measure, the size you need to check,
              the work you solder, or the budget you have. Our team will suggest suitable models from the catalogue and
              include them in your quotation.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>For Plants, Institutes and Repeat Buyers</h3>
            <p>
              Send your complete requirement list or BOQ in one go and we quote it line by line. If you buy the same
              consumables every month, such as {C("soldering-tips", "soldering tips")}, {C("screwdriver-bits", "screwdriver bits")},{" "}
              {C("cable-ties", "cable ties")} or {C("abrasives", "abrasives")}, ask us for a repeat-order price.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>Talk to Us</h3>
            <p>
              Call or WhatsApp <strong className="text-gray-900">+91 98182 30418</strong>, or use the{" "}
              <Link href="/contact" className={linkCls}>
                contact page
              </Link>
              . Every product page also has a quote button, so you can ask about that exact item.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
