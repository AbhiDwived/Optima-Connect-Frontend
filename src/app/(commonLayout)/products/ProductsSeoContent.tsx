import Link from "next/link";
import { PRODUCTS_FAQ, faqFullAnswer } from "./productsFaq";
import CategoryImage from "../components/ui/CategoryImage";
import TopBrandsSection from "../components/ui/TopBrandsSection";
import { sanitizeHtml } from "@/lib/utils/sanitizeHtml";

interface FilterOption {
  _id?: string;
  name: string;
  slug: string;
  bannerImage?: string;
  image?: string;
}

export interface ProductsCustomContent {
  h1?: string;
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  topContent?: string;
  bottomTitle?: string;
  bottomContent?: string;
  faqs?: { id?: string; question: string; answer: string }[];
  topBrands?: string[];
}

const RELATED_CATEGORY_SLUGS = [
  "multimeter",
  "clamp-meter",
  "thermal-imager",
  "power-tools",
  "abrasives",
  "crimping-tools",
  "electrical-tester",
  "bosch-spare-parts",
];
const RELATED_LIMIT = 8;

export default function ProductsSeoContent({
  categories,
  lastUpdated,
  customContent,
  prefetchedBrands,
}: {
  categories: FilterOption[];
  lastUpdated: string;
  customContent?: ProductsCustomContent | null;
  prefetchedBrands?: any[];
}) {
  const curated = RELATED_CATEGORY_SLUGS.map((slug) => categories.find((c) => c.slug === slug)).filter(
    (c): c is FilterOption => !!c
  );
  const relatedCategories = [
    ...curated,
    ...categories.filter((c) => !curated.includes(c)),
  ].slice(0, RELATED_LIMIT);
  const bottomContentHtml = customContent?.bottomContent?.trim() || "";
  const bottomTitle = customContent?.bottomTitle?.trim() || "";
  const faqs: { id?: string; question: string; answer: string }[] =
    customContent?.faqs && customContent.faqs.length > 0
      ? customContent.faqs
      : PRODUCTS_FAQ.map((f) => ({ question: f.question, answer: faqFullAnswer(f) }));

  return (
    <section className="cv-auto-deep w-full space-y-4 sm:space-y-6">
      <div className="cv-auto space-y-4 pb-6 border-b border-gray-200/80 w-full text-gray-700 text-sm leading-relaxed">
        {bottomContentHtml ? (
          <div className="space-y-4">
            {bottomTitle && (
              <div className="pb-2 border-b border-gray-100">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900">{bottomTitle}</h2>
              </div>
            )}
            <div
              className="text-sm text-gray-700 leading-relaxed prose max-w-none space-y-4 dynamic-rich-text category-page-content"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(bottomContentHtml) }}
            />
          </div>
        ) : (
          <>
        {/* About Section */}
        <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-2">
          About Optima Connect Product Catalog
        </h2>

        <p className="mb-5 max-w-4xl category-seo-description">
          <strong className="text-gray-900">
            Optima Connect's product catalog is a searchable, filterable listing of industrial tools,
            hardware, safety equipment, and utility products from genuine brands, delivered across India.
          </strong>{" "}
          Every listing includes real-time stock, brand details, and specifications. Bulk pricing is
          available on request via the{" "}
          <Link
            href="/request-quote"
            prefetch={false}
            className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline"
          >
            Inquiry for Bulk Order
          </Link>{" "}
          button on any product page.
        </p>

        {/* Buyer's Guide + Related Guides */}
        <div className="mb-6 p-4 rounded-xl bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#0A3D62] text-white text-[11px] font-semibold mb-1.5 uppercase tracking-wide">
              📖 Buyer&apos;s Guide
            </span>
            <h3 className="text-sm sm:text-base font-bold text-gray-900 leading-snug">
              How to Source Industrial Tools Online in India
            </h3>
            <p className="text-xs text-gray-600 mt-1 max-w-2xl">
              Learn how to filter by category and brand, compare brands, and request bulk pricing
              without calling every supplier individually.
            </p>
          </div>
          <Link
            href="/blog"
            className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 bg-accent-orange-dark hover:bg-orange-800 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
          >
            Read Blog →
          </Link>
        </div>

        {/* 2-col info grid */}
        <div className="columns-1 lg:columns-2 lg:gap-10">
          <div className="break-inside-avoid mb-5">
            <h3 className="text-base font-semibold text-gray-800 mb-2">
              How to Choose the Right Product
            </h3>
            <ul className="list-disc list-inside space-y-1">
              <li>Match the category to the job — e.g. power tools for fabrication, testing instruments for electrical work.</li>
              <li>
                Compare brands and certifications — look for{" "}
                <a
                  href="https://www.bis.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent-orange-dark font-medium no-underline hover:underline"
                >
                  Bureau of Indian Standards (BIS)
                </a>{" "}
                or{" "}
                <a
                  href="https://www.iso.org"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent-orange-dark font-medium no-underline hover:underline"
                >
                  ISO
                </a>{" "}
                marks on safety equipment.
              </li>
              <li>Check stock status and estimated delivery before placing a bulk order.</li>
              <li>Use the price filter to stay within budget, then sort by discount for the best deals.</li>
            </ul>
          </div>

          <div className="break-inside-avoid mb-5">
            <h3 className="text-base font-semibold text-gray-800 mb-2">
              Who Buys on Optima Connect?
            </h3>
            <p>
              Workshop owners and contractors sourcing tools for a project, procurement teams
              comparing{" "}
              <Link
                href="/brand"
                prefetch={false}
                className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline"
              >
                genuine brands
              </Link>{" "}
              for a bulk purchase decision, and individual buyers looking for hardware that isn&apos;t
              always available at a general store. Common industries include manufacturing,
              construction, electrical/MEP, and facility maintenance.
            </p>
          </div>
        </div>

        <p className="mb-6">
          Need a specific quantity or spec?{" "}
          <Link
            href="/request-quote"
            prefetch={false}
            className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline"
          >
            Submit a request for quote
          </Link>{" "}
          and our team will respond directly with bulk pricing.
        </p>
          </>
        )}
      </div>

      {/* FAQ — same accordion as /category */}
      <div className="cv-auto space-y-4">
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 border-b pb-2">
          Frequently Asked Questions ({faqs.length})
        </h2>
        <div className="space-y-2 w-full">
          {faqs.map((faq, index) => (
            <details
              key={faq.id || index}
              className="group border-b border-gray-100 py-2.5 sm:py-3 w-full cursor-pointer hover:bg-gray-50/30 px-2 sm:px-3 rounded-lg transition duration-200"
            >
              <summary className="flex justify-between items-center text-sm sm:text-base font-bold text-gray-900 list-none [&::-webkit-details-marker]:hidden group-hover:text-orange-700 transition duration-200">
                <h3 className="text-sm sm:text-base font-bold text-gray-900 inline m-0 p-0">{faq.question}</h3>
                <svg
                  className="w-4 h-4 text-gray-400 transition-transform duration-300 group-open:rotate-180 flex-shrink-0 ml-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                </svg>
              </summary>
              <div
                className="mt-2 text-xs sm:text-sm text-gray-600 font-normal leading-relaxed cursor-default pl-1 pr-6 pb-1 category-faq-answer dynamic-rich-text"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(faq.answer) }}
              />
            </details>
          ))}
        </div>
      </div>

      <div className="cv-auto w-full text-gray-700 text-sm leading-relaxed">
        {/* Related categories — same card style as the category page's RelatedLinksBlock */}
        {relatedCategories.length > 0 && (
          <div className="mt-8 border-t border-gray-200 pt-6">
            <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-3">
              Explore Related Categories
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 text-xs">
              {relatedCategories.map((cat) => (
                <Link
                  key={cat._id || cat.slug}
                  href={`/category/${cat.slug}`}
                  className="group p-2 sm:p-2.5 rounded-xl border border-gray-200 hover:border-orange-500 hover:shadow-xs hover:bg-orange-50/20 text-gray-800 transition-all flex items-center gap-2.5 sm:gap-3 bg-white"
                >
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center p-1 shrink-0 overflow-hidden group-hover:scale-105 transition-transform">
                    <CategoryImage
                      src={cat.bannerImage || cat.image || "/placeholder-category.svg"}
                      alt={cat.name}
                      width={48}
                      height={48}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="font-semibold block text-gray-900 text-xs sm:text-sm truncate group-hover:text-orange-600 transition-colors">
                      {cat.name}
                    </span>
                    <span className="text-[11px] text-gray-500 block truncate">
                      Shop {cat.name}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        <p className="mt-6 text-xs text-gray-600">
          Prefer to browse by category? See the{" "}
          <Link
            href="/category"
            className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline"
          >
            full category list
          </Link>{" "}
          or{" "}
          <Link
            href="/brand"
            className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline"
          >
            browse by brand
          </Link>
          .{" "}
          <span className="text-gray-500">Catalog last updated: {lastUpdated}</span>
        </p>
      </div>

      <TopBrandsSection
        brands={customContent?.topBrands ?? []}
        prefetchedBrands={prefetchedBrands}
      />
    </section>
  );
}
