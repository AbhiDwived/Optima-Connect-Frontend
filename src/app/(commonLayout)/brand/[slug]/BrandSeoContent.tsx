import Link from "next/link";
import RelatedLinksBlock from "../../components/seo/RelatedLinksBlock";
import { sanitizeHtml } from "@/lib/utils/sanitizeHtml";
import { getDefaultBrandFaqs } from "./brandFaq";

export interface IDynamicBrandPageContent {
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  noindex?: boolean;
  topContent?: string;
  bottomTitle?: string;
  bottomContent?: string;
  faqs?: Array<{
    id?: string;
    question: string;
    answer: string;
    detail?: string;
  }>;
  popularProducts?: any[];
}

export default function BrandSeoContent({
  brandName,
  brandSlug,
  brandDescription,
  products,
  dynamicContent,
}: {
  brandName: string;
  brandSlug: string;
  brandDescription?: string;
  products?: any[];
  dynamicContent?: IDynamicBrandPageContent | null;
}) {
  const hasDynamicBottom = Boolean(dynamicContent?.bottomContent?.trim());
  const isHtml = (str: string) => /<[a-z][\s\S]*>/i.test(str);
  const isCertificationFaq = (directAnswer: string) =>
    directAnswer.includes("Bureau of Indian Standards (BIS)");

  const faqs =
    dynamicContent?.faqs && dynamicContent.faqs.length > 0
      ? dynamicContent.faqs
      : getDefaultBrandFaqs(brandName);

  const displayedPopularProducts = (() => {
    if (dynamicContent?.popularProducts && dynamicContent.popularProducts.length > 0) {
      const list = dynamicContent.popularProducts
        .map((p) => {
          if (typeof p === "object" && p !== null) {
            return p;
          }
          if (typeof p === "string") {
            const found = products?.find(
              (prod) => prod._id === p || prod.urlSlug === p || prod.slug === p
            );
            return found || { _id: p, name: p, urlSlug: p };
          }
          return null;
        })
        .filter(Boolean);
      if (list.length > 0) return list.slice(0, 16);
    }
    return products && products.length > 0 ? products.slice(0, 15) : [];
  })();

  return (
    <section className="cv-auto-deep w-full mt-8 px-4">
      <div className="w-full text-gray-700 text-sm leading-relaxed">
        <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-2">
          {dynamicContent?.bottomTitle?.trim() || `About ${brandName}`}
        </h2>

        {hasDynamicBottom ? (
          isHtml(dynamicContent!.bottomContent!) ? (
            <div
              className="mb-8 w-full text-gray-700 leading-relaxed dynamic-rich-text"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(dynamicContent!.bottomContent!) }}
            />
          ) : (
            <p className="mb-8 w-full text-gray-900 leading-relaxed whitespace-pre-line dynamic-rich-text">
              {dynamicContent!.bottomContent}
            </p>
          )
        ) : (
          <p className="mb-5 max-w-4xl category-seo-description">
            <strong className="text-gray-900">
              {brandName} refers to a range of industrial products available on Optima Connect, sourced
              from genuine brands, delivered across India.
            </strong>{" "}
            {brandDescription ||
              `Every listing on this page includes brand details, specifications, and stock status, with bulk pricing available on request through the "Inquiry for Bulk Order" button.`}{" "}
            Browse the{" "}
            <Link
              href="/brand"
              className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline"
            >
              full brand directory
            </Link>{" "}
            or the{" "}
            <Link
              href="/products"
              className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline"
            >
              complete product catalog
            </Link>{" "}
            if you're looking for something else.
          </p>
        )}

        {!hasDynamicBottom && (
          <div className="columns-1 lg:columns-2 lg:gap-10">
            <div className="break-inside-avoid mb-5">
              <h3 className="text-base font-semibold text-gray-800 mb-2">
                How to Choose the Right {brandName} Products
              </h3>
              <ul className="list-disc list-inside space-y-1">
                <li>Match the model specification and power rating to your application or use case.</li>
                <li>Compare warranty terms, and stock availability.</li>
                <li>Check real-time stock status and estimated delivery before placing a bulk order.</li>
                <li>Use the price filter to compare genuine {brandName} options within budget.</li>
              </ul>
            </div>

            <div className="break-inside-avoid mb-5">
              <h3 className="text-base font-semibold text-gray-800 mb-2">
                Who Buys {brandName} on Optima Connect?
              </h3>
              <p>
                Workshop owners, maintenance engineers, and contractors sourcing {brandName} tools for projects, procurement teams
                comparing{" "}
                <Link href="/brand" prefetch={false} className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline">
                  genuine brands
                </Link>{" "}
                for a bulk purchase decision, and individual buyers looking for original tools and hardware with GST invoice. Common industries include manufacturing, automotive, fabrication, and facility maintenance.
              </p>
            </div>
          </div>
        )}

        <p className="mb-6">
          Need a different quantity or spec?{" "}
          <Link
            href="/request-quote"
            prefetch={false}
            className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline"
          >
            Submit a request for quote
          </Link>{" "}
          and our team will respond directly with bulk pricing for {brandName}.
        </p>

        {faqs.length > 0 && (
          <div className="cv-auto space-y-4 mt-8">
            <h2 id="faq" className="text-xl sm:text-2xl font-bold text-gray-900 border-b pb-2 scroll-mt-20">
              Frequently Asked Questions ({faqs.length})
            </h2>
            <div className="space-y-2 w-full">
              {faqs.map((faq, index) => (
                <details
                  key={(faq as any).id || faq.question || index}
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
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2.5}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </summary>
                  <div className="mt-2 text-xs sm:text-sm text-gray-600 font-normal leading-relaxed cursor-default pl-1 pr-6 pb-1 category-faq-answer dynamic-rich-text">
                    {isCertificationFaq(faq.answer) ? (
                      <>
                        Many industrial tools and instruments listed on Optima Connect, including items
                        from {brandName}, are manufactured to meet{" "}
                        <a
                          href="https://www.bis.gov.in"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline"
                        >
                          Bureau of Indian Standards (BIS)
                        </a>{" "}
                        or{" "}
                        <a
                          href="https://www.iso.org"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline"
                        >
                          ISO
                        </a>{" "}
                        quality requirements.
                      </>
                    ) : isHtml(faq.answer) ? (
                      <span dangerouslySetInnerHTML={{ __html: sanitizeHtml(faq.answer) }} />
                    ) : (
                      faq.answer
                    )}
                    {faq.detail && (
                      isHtml(faq.detail) ? (
                        <span dangerouslySetInnerHTML={{ __html: " " + sanitizeHtml(faq.detail) }} />
                      ) : (
                        <> {faq.detail}</>
                      )
                    )}
                  </div>
                </details>
              ))}
            </div>
          </div>
        )}

        {displayedPopularProducts && displayedPopularProducts.length > 0 && (
          <div className="mt-8 border-t border-gray-200 pt-6">
            <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-3">
              Popular {brandName} Products &amp; Direct Specifications
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {displayedPopularProducts.map((product: any) => {
                const productTitle = product.name || product.title || "Product";
                const productHref = `/product/${product.urlSlug || product.slug || product._id}`;
                const brandNameText = typeof product.brand === "string" ? product.brand : product.brand?.name;
                const brandText =
                  brandNameText && brandNameText.toLowerCase() !== brandName.toLowerCase()
                    ? ` (${brandNameText})`
                    : "";
                return (
                  <Link
                    key={product._id || product.urlSlug || productTitle}
                    href={productHref}
                    className="text-gray-700 hover:text-accent-orange-dark hover:underline truncate py-0.5 transition-colors"
                    title={`${productTitle}${brandText}`}
                  >
                    • {productTitle}{brandText}
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        <RelatedLinksBlock slug={brandSlug} type="brand" />

        <p className="mt-6 text-xs text-gray-600">
          Prefer a different brand? See the{" "}
          <Link
            href="/brand"
            className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline"
          >
            full brand list
          </Link>{" "}
          or explore the{" "}
          <Link
            href="/products"
            className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline"
          >
            complete catalog of industrial tools
          </Link>.
        </p>
      </div>
    </section>
  );
}
