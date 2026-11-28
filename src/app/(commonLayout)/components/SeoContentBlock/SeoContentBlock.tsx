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
        <h2 className="text-lg sm:text-xl font-bold tracking-tight text-gray-900 mb-4">
          Optima Connect: Test Instruments, Tools &amp; Electrical Supplies, Quoted Directly
        </h2>
        <p className="mb-6">
          Optima Connect Pvt. Ltd. is a Ghaziabad-based supplier for businesses that depend on accurate instruments and
          reliable tools. Factories, testing labs, electrical contractors, maintenance departments, electronics
          manufacturers and training institutes come to us when they need the right product without spending days
          collecting prices from different vendors. Our catalogue brings together close to 5,000 products from more
          than 95 brands, and every listing shows the MRP, our price and the applicable GST, so you always know where
          you stand before you speak to us.
        </p>

        <div className="columns-1 lg:columns-2 lg:gap-10">
          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>What We Supply</h3>
            <p className="mb-2">
              Our strongest area is test and measurement. The {C("electrical-testers", "Electrical Testers")} range
              covers the instruments an electrician or maintenance engineer uses every day, from digital multimeters
              and clamp meters to insulation, earth and battery testers. For R&amp;D and electronics production we
              supply oscilloscopes, bench power supplies, function generators and electronic loads, and for plant
              and quality teams there are thermal cameras, thermometers, sound and light meters and thickness gauges.
            </p>
            <p className="mb-2">
              Precision {C("measuring-tools", "Measuring Tools")} such as vernier calipers, micrometers, dial
              indicators and height gauges serve inspection rooms and machine shops, while our{" "}
              {C("soldering", "Soldering")} range takes an electronics bench from a basic iron to a
              temperature-controlled station, hot air rework, tips, solder wire and fume extraction.
            </p>
            <p>
              On the workshop side we carry hand tools, power tools and their accessories, along with the cable
              glands, lugs, connectors and heat shrink that panel builders and electricians need to finish a job.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>Brands You Already Trust</h3>
            <p>
              We stock well-known names across every range: Fluke, HIOKI, Testo, UNI-T and HTC Instruments for test
              equipment; INSIZE for precision measuring tools; Bakon, Weller and YIHUA for soldering; and Taparia,
              STANLEY, Jainson and Bosch for hand and power tools. Products are sourced from the brands and their
              authorised distributors, so what reaches you is the genuine item with the manufacturer&apos;s
              documentation.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>How Buying Works</h3>
            <p>
              We do not run a cart or online checkout. Instead, you find the product, check its price on the page and
              send us an enquiry with &quot;Get Best Quote&quot; or WhatsApp. Our sales team confirms the best price,
              current stock and dispatch time, and once you approve, the order is supplied with a proper GST tax
              invoice in the name of Optima Connect Pvt. Ltd. If you have a long list of items, you can send it in one
              go through our{" "}
              <Link href="/request-quote" className={linkCls}>
                request for quote
              </Link>{" "}
              form and receive a single quotation for everything.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>Help Choosing the Right Model</h3>
            <p>
              Not every buyer knows the exact model number, and that is fine. Tell us what you need to measure, inspect,
              solder or fix, along with any range, accuracy or budget you have in mind, and our team will suggest
              suitable options from the catalogue and explain the difference between them before you decide.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>For Plants, Institutes and Repeat Orders</h3>
            <p>
              Many of our customers buy the same instruments and consumables again and again. Plants and institutes
              can share their full requirement list or BOQ and get it priced line by line, and regular buyers can ask
              for repeat-order pricing on items they use every month. Whether you need one meter or a full lab setup,
              the process stays the same: one conversation, one quotation and one invoice.
            </p>
          </div>

          <div className="break-inside-avoid mb-6">
            <h3 className={h3Cls}>Get in Touch</h3>
            <p>
              Call or WhatsApp us on <strong className="text-gray-900">+91 98182 30418</strong>, or reach us through the{" "}
              <Link href="/contact" className={linkCls}>
                contact page
              </Link>
              . Every product page also carries a quote button, so you can ask about that exact item in a single click.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
