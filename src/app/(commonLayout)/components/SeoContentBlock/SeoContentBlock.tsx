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

  return (
    <section className="w-full py-3 sm:py-5 px-4 bg-white rounded-lg shadow-sm">
      <div className="w-full text-gray-800 text-[13px] sm:text-sm leading-relaxed">
        <h2 className="text-lg sm:text-xl font-bold tracking-tight text-gray-900 mb-4">
          Optima Connect – India&apos;s B2B Industrial Tools, Equipment &amp; Wholesale Supplies Store
        </h2>
        <p className="mb-6 max-w-4xl">
          Optima Connect Pvt. Ltd. is a B2B supplier of industrial tools, test and measurement instruments,
          soldering equipment and electrical supplies, based in Ghaziabad (Delhi NCR). Our catalogue lists close to
          5,000 products from 95+ brands across 14 categories, each with its MRP, our price and the GST rate shown
          upfront. There is no cart or online checkout: you pick the products, ask for a quote, and our sales team
          comes back with the best price, stock and delivery details, followed by a GST tax invoice from one company.
        </p>

        <div className="columns-1 lg:columns-2 lg:gap-10">
          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>At a Glance</h3>
            <ul className="list-disc list-inside space-y-1 mb-2">
              <li>One company store: every product is quoted, invoiced and supplied by Optima Connect Pvt. Ltd.</li>
              <li>Prices are shown openly on every product (MRP, our price and GST), so you know the budget before you ask.</li>
              <li>&quot;Get Best Quote&quot; and WhatsApp enquiry on every product page, for one unit or a bulk quantity.</li>
              <li>
                GST tax invoice on every confirmed order, so the{" "}
                <a href="https://www.gst.gov.in" target="_blank" rel="noopener noreferrer" className={linkCls}>
                  GST input tax credit
                </a>{" "}
                can be claimed on business purchases.
              </li>
              <li>Genuine products sourced from the brands and their authorised distributors.</li>
            </ul>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>What Does Optima Connect Supply?</h3>
            <p className="mb-2">
              <strong>Test and measurement</strong> is the core of the range. {C("electrical-testers", "Electrical Testers")}{" "}
              cover {C("multimeters", "multimeters")}, {C("clamp-meters", "clamp meters")},{" "}
              {C("insulation-testers", "insulation testers")}, {C("earth-testers", "earth testers")} and{" "}
              {C("power-analyzers", "power analyzers")}. {C("lab-instruments", "Lab Instruments")} include{" "}
              {C("oscilloscopes", "oscilloscopes")}, {C("dc-power-supplies", "DC power supplies")},{" "}
              {C("function-generators", "function generators")} and {C("dc-electronic-loads", "DC electronic loads")}, and{" "}
              {C("measuring-instruments", "Measuring Instruments")} add {C("thermal-cameras", "thermal cameras")},{" "}
              {C("thermometers", "thermometers")}, {C("environment-meters", "environment meters")} and{" "}
              {C("coating-thickness-gauges", "coating thickness gauges")}.
            </p>
            <p className="mb-2">
              For the QC room and machine shop, {C("measuring-tools", "Measuring Tools")} cover{" "}
              {C("vernier-calipers", "vernier calipers")}, {C("micrometers", "micrometers")},{" "}
              {C("dial-indicators", "dial indicators")}, {C("height-gauges", "height gauges")} and{" "}
              {C("bore-gauges", "bore gauges")}. On the shop floor, {C("hand-tools", "Hand Tools")} (sockets, spanners,
              pliers, screwdrivers and {C("crimping-tools", "crimping tools")}) sit next to{" "}
              {C("power-tools", "Power Tools")} such as {C("drill-machines", "drill machines")},{" "}
              {C("angle-grinders", "angle grinders")} and {C("impact-wrenches", "impact wrenches")}, with{" "}
              {C("power-tool-accessories", "Power Tool Accessories")} like {C("drill-bits", "drill bits")},{" "}
              {C("screwdriver-bits", "screwdriver bits")} and {C("abrasives", "abrasives")}.
            </p>
            <p className="mb-2">
              Electronics benches get a full {C("soldering", "Soldering")} line, from{" "}
              {C("soldering-irons", "soldering irons")} and {C("soldering-stations", "soldering stations")} to{" "}
              {C("hot-air-guns", "hot air guns")}, {C("soldering-tips", "tips")}, {C("solder-wire", "solder wire")} and{" "}
              {C("fume-extractors", "fume extractors")}, plus {C("esd-and-lab-supplies", "ESD & Lab Supplies")}.
              Panel builders and electricians use {C("wiring-and-connectors", "Wiring & Connectors")} for{" "}
              {C("cable-glands", "cable glands")}, {C("terminals-and-lugs", "terminals and lugs")},{" "}
              {C("multi-pin-connectors", "multi-pin connectors")} and {C("heat-shrink-tubes", "heat shrink tubes")}.
            </p>
            <p>
              The range also includes {C("air-tools-and-cleaning", "Air Tools & Cleaning")},{" "}
              {C("automotive-tools", "Automotive Tools")} such as {C("car-diagnostic-scanners", "car diagnostic scanners")},{" "}
              {C("networking-and-cables", "Networking & Cables")} and {C("electronics-and-diy", "Electronics & DIY")}.
              See the{" "}
              <Link href="/category" className={linkCls}>
                full category list
              </Link>
              .
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>Which Brands Does Optima Connect Stock?</h3>
            <p>
              Instruments come from {B("fluke", "Fluke")}, {B("hioki", "HIOKI")}, {B("testo", "Testo")},{" "}
              {B("uni-t", "UNI-T")}, {B("htc-instruments", "HTC Instruments")}, {B("metroq", "MetroQ")},{" "}
              {B("owon", "OWON")}, {B("hantek", "Hantek")}, {B("mastech", "Mastech")} and {B("lutron", "Lutron")}.
              Precision measuring tools are led by {B("insize", "INSIZE")}. Hand tools come from{" "}
              {B("taparia", "Taparia")}, {B("stanley", "STANLEY")}, {B("jainson", "Jainson")} and{" "}
              {B("torque-master", "Torque Master")}; power tools from {B("bosch", "Bosch")},{" "}
              {B("polymak", "Polymak")} and {B("ingersoll-rand", "Ingersoll Rand")}; and soldering equipment from{" "}
              {B("bakon", "Bakon")}, {B("weller", "Weller")}, {B("yihua", "YIHUA")}, {B("soldron", "Soldron")} and{" "}
              {B("atten", "ATTEN")}. Browse{" "}
              <Link href="/brand" className={linkCls}>
                all brands
              </Link>
              .
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>How Do You Get a Quote?</h3>
            <ol className="list-decimal list-inside space-y-1">
              <li>Find the product using the category menu, the filters or the search bar.</li>
              <li>Click &quot;Get Best Quote&quot; (or the WhatsApp button) and enter the quantity you need.</li>
              <li>Our sales team replies with the best price, stock and delivery details.</li>
              <li>
                Need several items or something not listed? Send one{" "}
                <Link href="/request-quote" className={linkCls}>
                  request for quote
                </Link>{" "}
                with the full list.
              </li>
              <li>Once you confirm, the order is supplied with a GST tax invoice.</li>
            </ol>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>Example: Equipping an Electrical Maintenance Team</h3>
            <p>
              A plant maintenance team can shortlist a {C("clamp-meters", "clamp meter")} for load checks, an{" "}
              {C("insulation-testers", "insulation tester")} for motor and panel testing and a{" "}
              {C("thermal-cameras", "thermal camera")} for finding hot joints, then send one quote request for all
              three and receive a single quotation and invoice.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>Example: Setting Up an Electronics Repair Bench</h3>
            <p>
              A repair shop can pick a {C("soldering-stations", "soldering station")}, a{" "}
              {C("hot-air-guns", "hot air gun")}, {C("esd-products", "ESD products")} and a{" "}
              {C("multimeters", "multimeter")}, compare prices on the product pages, and ask for a bulk price
              before placing the order.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>Are the Products Genuine?</h3>
            <p>
              Yes. Products are sourced from the brands and their authorised distributors and come with the
              manufacturer&apos;s warranty where the brand offers one. For instruments used for safety or compliance
              sign-off, ask our team about{" "}
              <a href="https://www.bis.gov.in" target="_blank" rel="noopener noreferrer" className={linkCls}>
                BIS certification
              </a>{" "}
              and calibration certificates when you request your quote.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>Who Buys from Optima Connect?</h3>
            <p>
              Manufacturing plants, maintenance and facility teams, electrical contractors, panel builders,
              electronics manufacturers and repair shops, laboratories, training institutes and procurement teams
              who want genuine products, clear prices and a GST invoice from a single supplier.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
