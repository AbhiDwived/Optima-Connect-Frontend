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
  const linkCls = "font-semibold text-orange-700 hover:text-orange-800 hover:underline transition-colors";
  const h3Cls = "text-[15px] sm:text-base font-semibold tracking-tight text-gray-900 mb-2";
  void brandSlugs;

  return (
    <section className="w-full py-3 sm:py-5 px-4 bg-white rounded-lg shadow-sm">
      <div className="w-full text-gray-800 text-[13px] sm:text-sm leading-relaxed">
        <h2 className="text-lg sm:text-xl font-bold tracking-tight text-gray-900 mb-1">
          Optima Connect – One Platform for All Industrial Solutions
        </h2>
        <p className="text-sm sm:text-base font-medium text-orange-700 mb-3">
          Test instruments, tools and electrical supplies, with honest prices and expert help in choosing.
        </p>
        <p className="mb-3">
          Buying industrial equipment is rarely as simple as adding something to a cart. You need the right model for
          the job, a genuine product, a fair price, a proper GST invoice and, for many instruments, the right paperwork.
          When the requirement runs into dozens of items, buyers often end up calling several vendors, comparing
          quotations that don&apos;t match and still not being sure they bought the right thing.
        </p>
        <p className="mb-6">
          Optima Connect Pvt. Ltd., based in Ghaziabad (Delhi NCR), was set up to remove that friction. Our catalogue
          brings together close to 5,000 products from more than 95 brands, from electrical testers and lab
          instruments to precision measuring tools, soldering equipment, hand and power tools and wiring supplies.
          Every listing shows the MRP, our price and the GST rate, and one team handles your enquiry from the first
          question to the final invoice. Below are the problems our customers bring to us most often, and how we
          solve them.
        </p>

        <div className="columns-1 lg:columns-2 lg:gap-10">
          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>&quot;Which model is right for my work?&quot;</h3>
            <p className="mb-2">
              Choosing on price alone is the most common and most expensive mistake. A multimeter used on distribution
              panels needs the right CAT safety rating, not just a long list of functions. A clamp meter for solar or
              battery systems must measure DC current, which many basic models cannot. An insulation tester for motors
              and cables is selected by its test voltage, typically 500 V, 1 kV or higher for HT equipment. In
              measuring tools, a 0.01 mm micrometer and a 0.02 mm caliper solve very different inspection problems.
            </p>
            <p>
              Tell us what you need to test, measure or repair, the range you work in and your budget. Our team will
              shortlist suitable models from {C("electrical-testers", "electrical testers")},{" "}
              {C("measuring-tools", "measuring tools")} or {C("soldering", "soldering equipment")}, explain the
              difference between them, and quote the one that actually fits the job.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>&quot;How do I know the product is genuine?&quot;</h3>
            <p>
              Look-alike instruments and grey-market imports are a real problem in this category. They may work on day
              one, but the readings drift, the safety rating is not what the label says, and the brand will not honour
              the warranty. We source from the brands and their authorised distributors, supply products with the
              manufacturer&apos;s packaging and documentation, and are happy to share model and warranty details
              before you place the order.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>&quot;Am I paying a fair price?&quot;</h3>
            <p>
              Many suppliers only reveal a price after several calls. On Optima Connect, the MRP, our selling price and
              the GST rate are shown on every product, so you can compare brands and models and plan your budget before
              you contact us. When you need a better rate for quantity, the &quot;Get Best Quote&quot; button on each
              product sends your exact requirement straight to our sales team.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>&quot;I have a long list and no time to chase vendors.&quot;</h3>
            <p>
              Maintenance shutdowns, new lab setups and project BOQs usually involve many items across different brands.
              Instead of sending the same list to five suppliers, send it once through our{" "}
              <Link href="/request-quote" className={linkCls}>
                request for quote
              </Link>{" "}
              form or on WhatsApp. We price it line by line, suggest alternatives where an item is unavailable, and
              return one consolidated quotation that is easy to compare and approve.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>&quot;We need a proper GST invoice.&quot;</h3>
            <p>
              Every confirmed order is billed by Optima Connect Pvt. Ltd. with a GST tax invoice showing the HSN code and
              tax rate, so registered businesses can claim input tax credit. Share your GSTIN and billing details with
              your enquiry and the quotation and invoice will match your purchase order, which keeps your accounts and
              audit trail clean.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>&quot;Does it come with a calibration certificate?&quot;</h3>
            <p>
              For instruments used in quality checks, audits or safety sign-off, paperwork matters as much as the
              product. What comes in the box differs by brand and model: some ship with a factory test or calibration
              certificate, others do not. Mention your requirement when you ask for a quote and we will confirm exactly
              what documentation is supplied with the model you choose, so there are no surprises during an audit.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>&quot;Our consumables keep running out.&quot;</h3>
            <p>
              Soldering tips, screwdriver bits, cable ties, abrasives and test leads are small items that stop work when
              they run out. Regular buyers can share their monthly usage with us and ask for repeat-order pricing, so
              restocking becomes a quick message instead of a fresh search every time.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>Who We Work With</h3>
            <p>
              Manufacturing plants and their maintenance teams, electrical and MEP contractors, panel builders,
              electronics manufacturers and repair centres, R&amp;D and testing laboratories, and engineering colleges
              and training institutes. Whether you need a single meter or equipment for an entire facility, you deal
              with one supplier, one quotation and one invoice.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>Talk to Our Team</h3>
            <p>
              Call or WhatsApp <strong className="text-gray-900">+91 98182 30418</strong>, or reach us through the{" "}
              <Link href="/contact" className={linkCls}>
                contact page
              </Link>
              . Share what you are working on and we will help you find the right product, at the right price, with
              the right paperwork.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
