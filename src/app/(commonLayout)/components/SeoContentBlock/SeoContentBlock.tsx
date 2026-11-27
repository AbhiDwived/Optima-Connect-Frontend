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

  return (
    <section className="w-full py-3 sm:py-5 px-4 bg-white rounded-lg shadow-sm">
      <div className="w-full text-gray-800 text-[13px] sm:text-sm leading-relaxed">
        <h2 className="text-lg sm:text-xl font-bold tracking-tight text-gray-900 mb-4">
          Optima Connect – India&apos;s B2B Industrial Tools, Equipment &amp; Wholesale Supplies Store
        </h2>
        <p className="mb-6 max-w-4xl">
          Optima Connect is India&apos;s premier B2B industrial supplies store for industrial tools, testing equipment, and factory supplies.
          We connect manufacturing plants, electrical contractors, workshops, and bulk buyers directly with verified
          manufacturers and authorized master distributors. Benefit from wholesale tier pricing, instant bulk RFQ on WhatsApp,
          100% GST input tax credit (ITC) invoices, and reliable door delivery across 19,000+ pin codes in India.
        </p>

        <div className="columns-1 lg:columns-2 lg:gap-10">
          <div className="break-inside-avoid mb-6">
            <h3 className="text-[15px] sm:text-base font-semibold tracking-tight text-gray-900 mb-2">At a Glance</h3>
            <ul className="list-disc list-inside space-y-1 mb-2">
              <li>Single company store - every product is sold, invoiced and shipped by Optima Connect.</li>
              <li>
                GST-compliant invoicing on every order, with the GST rate and HSN code shown per
                category. According to the{" "}
                <a
                  href="https://www.gst.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-orange-700 hover:text-orange-800 hover:underline transition-colors"
                >
                  Government of India&apos;s official GST portal
                </a>
                , this documentation is required for a valid tax invoice on business purchases.
              </li>
              <li>Bulk quote (RFQ) request built into every product page, plus a general request-for-quote form.</li>
              <li>Products are sourced directly from brands and authorised distributors.</li>
              <li>Checkout runs on a secured payment gateway - card details are never stored by us.</li>
            </ul>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className="text-[15px] sm:text-base font-semibold tracking-tight text-gray-900 mb-2">
              What Categories Does Optima Connect Sell?
            </h3>
            <p className="mb-2">
              For workshop and site work, the{" "}
              <CategoryMention slug="power-tools" label="Power Tools" availableSlugs={availableSlugs} /> range runs
              from <CategoryMention slug="drill-machines" label="drill machines" availableSlugs={availableSlugs} /> and{" "}
              <CategoryMention slug="power-grinders" label="angle grinders" availableSlugs={availableSlugs} /> for
              fabrication, to{" "}
              <CategoryMention slug="routers-trimmers" label="routers" availableSlugs={availableSlugs} /> and{" "}
              <CategoryMention slug="sander-polisher" label="polishers" availableSlugs={availableSlugs} /> for
              finishing - backed by consumables like{" "}
              <CategoryMention slug="abrasives" label="cutting wheels and flap discs" availableSlugs={availableSlugs} />{" "}
              and genuine replacement components like{" "}
              <CategoryMention slug="bosch-spare-parts" label="Bosch spare parts" availableSlugs={availableSlugs} />{" "}
              so a workshop can restock the machine and its wear parts in one order, alongside magnetic{" "}
              <CategoryMention slug="electrical-screwdriver-bits" label="electric screwdriver bits" availableSlugs={availableSlugs} />{" "}
              for fastening.
            </p>
            <p className="mb-2">
              Panel builders and electricians buy their wiring hardware here because the depth goes beyond a general
              store: <CategoryMention slug="cable-glands" label="cable glands" availableSlugs={availableSlugs} /> in
              every PG size,{" "}
              <CategoryMention slug="terminals" label="terminals" availableSlugs={availableSlugs} /> and{" "}
              <CategoryMention slug="wire-connectors" label="wire connectors" availableSlugs={availableSlugs} /> in
              insulated and heat-shrink variants, and{" "}
              <CategoryMention
                slug="heavy-duty-multi-pin-connectors"
                label="heavy-duty multi-pin connectors"
                availableSlugs={availableSlugs}
              />{" "}
              from 5-pin to 32-pin for machine and panel interconnects - plus the{" "}
              <CategoryMention slug="crimping-tools" label="crimping tools" availableSlugs={availableSlugs} /> to
              terminate all of it properly.
            </p>
            <p className="mb-2">
              The test and measurement catalog is the deepest part of the site. Electricians will find{" "}
              <CategoryMention slug="multimeter" label="multimeters" availableSlugs={availableSlugs} />,{" "}
              <CategoryMention slug="clamp-meter" label="clamp meters" availableSlugs={availableSlugs} />, and{" "}
              <CategoryMention slug="electrical-tester" label="voltage and RCD testers" availableSlugs={availableSlugs} />{" "}
              for daily fault-finding; maintenance teams get{" "}
              <CategoryMention slug="insulation-tester" label="insulation testers" availableSlugs={availableSlugs} />{" "}
              up to 5kV and{" "}
              <CategoryMention slug="thermal-imager" label="thermal imagers" availableSlugs={availableSlugs} /> for
              preventive inspection; and QC benches are covered with{" "}
              <CategoryMention slug="vernier-caliper" label="vernier calipers" availableSlugs={availableSlugs} /> and
              other precision measuring instruments.
            </p>
            <p>
              Electronics manufacturers and repair shops get a complete soldering line: entry-level{" "}
              <CategoryMention slug="soldering-iron" label="soldering irons" availableSlugs={availableSlugs} />{" "}
              through temperature-controlled{" "}
              <CategoryMention slug="soldering-station" label="soldering stations" availableSlugs={availableSlugs} />{" "}
              and <CategoryMention slug="hot-air-gun" label="hot-air rework tools" availableSlugs={availableSlugs} />,
              with <CategoryMention slug="solder-wire" label="solder wire" availableSlugs={availableSlugs} />, flux,{" "}
              <CategoryMention slug="precision-tweezer" label="precision tweezers" availableSlugs={availableSlugs} />,
              and <CategoryMention slug="esd-supplies" label="ESD-safe supplies" availableSlugs={availableSlugs} /> to
              keep the bench running.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className="text-[15px] sm:text-base font-semibold tracking-tight text-gray-900 mb-2">
              Which Brands Can You Buy on Optima Connect?
            </h3>
            <p>
              The instrument catalog spans both ends of the budget: calibration-grade meters from{" "}
              <BrandMention slug="fluke" label="Fluke" availableSlugs={brandSlugs} />,{" "}
              <BrandMention slug="hioki" label="HIOKI" availableSlugs={brandSlugs} />,{" "}
              <BrandMention slug="kyoritsu" label="Kyoritsu" availableSlugs={brandSlugs} />, and{" "}
              <BrandMention slug="testo" label="Testo" availableSlugs={brandSlugs} /> where accuracy has to be
              certified, and value lines from{" "}
              <BrandMention slug="uni-t" label="UNI-T" availableSlugs={brandSlugs} />,{" "}
              <BrandMention slug="mastech" label="Mastech" availableSlugs={brandSlugs} />, and{" "}
              <BrandMention slug="htc-instruments" label="HTC Instruments" availableSlugs={brandSlugs} /> for everyday
              site use. Power tools come from{" "}
              <BrandMention slug="bosch" label="Bosch" availableSlugs={brandSlugs} /> and{" "}
              <BrandMention slug="dewalt" label="DeWalt" availableSlugs={brandSlugs} /> alongside the value-priced{" "}
              <BrandMention slug="polymak" label="Polymak" availableSlugs={brandSlugs} /> range, and soldering benches
              are equipped by <BrandMention slug="soldron" label="Soldron" availableSlugs={brandSlugs} />,{" "}
              <BrandMention slug="bakon" label="Bakon" availableSlugs={brandSlugs} />, and{" "}
              <BrandMention slug="yihua" label="YIHUA" availableSlugs={brandSlugs} />. Each brand name links to the
              catalog filtered to just that brand.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className="text-[15px] sm:text-base font-semibold tracking-tight text-gray-900 mb-2">How Does Bulk Ordering (RFQ) Work?</h3>
            <ol className="list-decimal list-inside space-y-1">
              <li>Open any product page and submit a quote request with the quantity you need.</li>
              <li>Our sales team responds directly with bulk pricing.</li>
              <li>
                Need something that doesn&apos;t match a single listing? Submit a{" "}
                <Link
                  href="/request-quote"
                  className="font-semibold text-orange-700 hover:text-orange-800 hover:underline transition-colors"
                >
                  general request for quote
                </Link>{" "}
                from the homepage instead.
              </li>
              <li>Every order, bulk or single-unit, is invoiced with full GST compliance.</li>
            </ol>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className="text-[15px] sm:text-base font-semibold tracking-tight text-gray-900 mb-2">Example: Restocking for a Panel Builder</h3>
            <p>
              A panel builder restocking cable glands, terminals, and crimping tools can browse each
              category page, add items from multiple brands to one cart, and check out with a
              single GST-compliant invoice - then reorder from the same category pages next time
              stock runs low, instead of requesting quotes from separate suppliers each time.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className="text-[15px] sm:text-base font-semibold tracking-tight text-gray-900 mb-2">Example: Preventive Maintenance Rounds for a Facility Team</h3>
            <p>
              A facility maintenance team doing scheduled inspection rounds can source an{" "}
              <CategoryMention slug="insulation-tester" label="insulation tester" availableSlugs={availableSlugs} />{" "}
              for panel checks, a{" "}
              <CategoryMention slug="thermal-imager" label="thermal imager" availableSlugs={availableSlugs} /> to
              spot overheating connections before they fail, and a{" "}
              <CategoryMention slug="clamp-meter" label="clamp meter" availableSlugs={availableSlugs} /> for routine
              load checks - all from genuine brands on one GST-compliant invoice, instead of raising separate
              purchase orders with different instrument suppliers.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className="text-[15px] sm:text-base font-semibold tracking-tight text-gray-900 mb-2">Example: Setting Up an Electronics Repair Bench</h3>
            <p>
              A repair shop kitting out a new bench can order a temperature-controlled{" "}
              <CategoryMention slug="soldering-station" label="soldering station" availableSlugs={availableSlugs} />{" "}
              and{" "}
              <CategoryMention slug="hot-air-gun" label="hot-air rework tool" availableSlugs={availableSlugs} /> for
              board-level work,{" "}
              <CategoryMention slug="esd-supplies" label="ESD-safe supplies" availableSlugs={availableSlugs} /> to
              protect sensitive components, and a{" "}
              <CategoryMention slug="vernier-caliper" label="vernier caliper" availableSlugs={availableSlugs} /> for
              QC checks - then use the RFQ option on any listing to request bulk pricing once the bench setup is
              confirmed.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className="text-[15px] sm:text-base font-semibold tracking-tight text-gray-900 mb-2">Who Sells the Products?</h3>
            <p>
              Every product is sold directly by Optima Connect Pvt. Ltd., so there is one company behind your
              order, invoice and after-sales support. Browse the{" "}
              <Link
                href="/brand"
                className="font-semibold text-orange-700 hover:text-orange-800 hover:underline transition-colors"
              >
                brands we stock
              </Link>.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className="text-[15px] sm:text-base font-semibold tracking-tight text-gray-900 mb-2">Is Checkout Secure and GST-Compliant?</h3>
            <p>
              Every category carries GST rate and HSN code information, so orders are invoiced correctly for business
              purchases without buyers having to chase anyone for paperwork. Checkout runs on a secured payment
              gateway, so card and online payment details are processed by the gateway, not stored on our servers.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className="text-[15px] sm:text-base font-semibold tracking-tight text-gray-900 mb-2">
              What Should You Check Before Buying Test &amp; Safety Equipment?
            </h3>
            <p>
              For test and measurement instruments, look for a{" "}
              <a
                href="https://www.bis.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-orange-700 hover:text-orange-800 hover:underline transition-colors"
              >
                BIS certification
              </a>{" "}
              or ISI mark where applicable, and ask whether the unit ships with a calibration
              certificate - this matters most for insulation testers, clamp meters, and other
              instruments used for compliance or safety sign-off. Specification and compliance
              details are listed on each product page; if a certificate isn&apos;t shown, ask our
              team directly through the product page before ordering.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className="text-[15px] sm:text-base font-semibold tracking-tight text-gray-900 mb-2">Who Buys on Optima Connect?</h3>
            <p>
              Workshops and panel builders sourcing electrical hardware in quantity, maintenance teams restocking
              tools and testing instruments, procurement buyers who need GST-compliant invoicing on every order, and
              individual buyers looking for precision instruments that general consumer marketplaces don&apos;t
              carry.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
