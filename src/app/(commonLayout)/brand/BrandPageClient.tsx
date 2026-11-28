"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ShieldCheck, Award, ChevronDown } from "lucide-react";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";
import ItemListSchema from "../../components/seo/ItemListSchema";
import BreadcrumbSchema from "../../components/seo/BreadcrumbSchema";
import WebPageSchema from "../../components/seo/WebPageSchema";
import FaqSchema from "../../components/seo/FaqSchema";
import JsonLd from "../../components/seo/JsonLd";
import { SITE_URL, SITE_NAME, SITE_LOGO } from "../../components/seo/seoConstants";
import { sanitizeHtml } from "@/lib/utils/sanitizeHtml";

interface BrandItem {
  _id: string;
  name: string;
  slug: string;
  logo?: string;
  description?: string;
  status?: string;
  productCount?: number;
}

interface PageFaqItem {
  id: string;
  question: string;
  answer: string;
}

interface CustomPageContent {
  id?: string;
  route: string;
  status?: string;
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  topContent?: string;
  bottomTitle?: string;
  bottomContent?: string;
  faqs?: PageFaqItem[];
  topCategories?: string[];
  topBrands?: string[];
}

const DEFAULT_BRAND_DIRECTORY_FAQS: PageFaqItem[] = [
  {
    id: "brand-faq-1",
    question: "Should I choose a premium brand or a value brand?",
    answer:
      "It depends on how the tool is used. For safety sign-off, audits and daily professional use, premium instrument brands such as Fluke, HIOKI or Testo are worth it. For occasional checks, training labs or backup units, value brands such as UNI-T, Mastech or HTC Instruments often do the job at a lower cost. Tell us your use and we will suggest both options.",
  },
  {
    id: "brand-faq-2",
    question: "How do I know a branded product is genuine?",
    answer:
      "We source from the brands and their authorised distributors and supply products in the original packaging with the manufacturer's documentation. Ask us for model and warranty details before ordering if you need them for approval.",
  },
  {
    id: "brand-faq-3",
    question: "Can I get a GST invoice for branded products?",
    answer:
      "Yes. Every confirmed order is billed by Optima Connect Pvt. Ltd. with the GST rate and HSN code for each item. Share your GSTIN with the enquiry so it appears on the quotation and invoice.",
  },
  {
    id: "brand-faq-4",
    question: "How do I get quantity pricing for a particular brand?",
    answer:
      "Click \"Get Best Quote\" on the product with your quantity, or send a list of items for that brand through the Request a Quote page. We reply with one quotation for the full requirement.",
  },
];

interface BrandPageClientProps {
  brands: BrandItem[];
  currentPage?: number;
  totalBrands?: number;
  totalPages?: number;
  itemsPerPage?: number;
  initialCustomContent?: CustomPageContent | null;
}

function brandPageUrl(p: number): string {
  return p > 1 ? `/brand?page=${p}` : `/brand`;
}

function pageNumbers(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | "…")[] = [1];
  if (current > 3) pages.push("…");
  for (let p = Math.max(2, current - 1); p <= Math.min(total - 1, current + 1); p++) {
    pages.push(p);
  }
  if (current < total - 2) pages.push("…");
  pages.push(total);
  return pages;
}

function formatBrandTitle(raw: string): string {
  if (!raw) return "";
  const upperMap: Record<string, string> = {
    tw: "TW",
    sr: "SR",
    r: "R",
    ac: "AC",
    dc: "DC",
    op: "OP",
    led: "LED",
    iso: "ISO",
    bis: "BIS",
    isi: "ISI",
    ce: "CE",
  };
  return raw
    .trim()
    .replace(/[_-]+/g, " ")
    .split(/\s+/)
    .map((word) => {
      const lower = word.toLowerCase();
      if (upperMap[lower]) return upperMap[lower];
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

function getBrandInitials(name: string): string {
  if (!name) return "B";
  const words = name.trim().split(/\s+/);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export default function BrandPageClient({
  brands,
  currentPage = 1,
  totalBrands = brands.length,
  totalPages = 1,
  itemsPerPage = 35,
  initialCustomContent,
}: BrandPageClientProps) {
  const [customContent, setCustomContent] = useState<CustomPageContent | null>(
    initialCustomContent || null
  );
  const [allBrands, setAllBrands] = useState<Array<{ _id: string; name: string; slug: string; logo?: string }>>(
    brands || []
  );

  useEffect(() => {
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

    let timer: NodeJS.Timeout | null = null;
    if (!brands || brands.length === 0) {
      timer = setTimeout(() => {
        fetch(`${apiBase}/brand?compact=true`)
          .then((r) => r.json())
          .then((res) => {
            const list = res?.data || (Array.isArray(res) ? res : []);
            if (Array.isArray(list)) {
              setAllBrands(list);
            }
          })
          .catch(() => {});
      }, 4000);
    }

    if (!initialCustomContent) {
      fetch(`${apiBase}/marketing/page-content/by-route?route=/brand`, {
        cache: "no-store",
      })
        .then((r) => r.json())
        .then((res) => {
          if (res?.data) {
            setCustomContent(res.data);
            if (res.data.metaTitle) {
              document.title = res.data.metaTitle;
            }
          }
        })
        .catch(() => {});
    }

    const loadFromLocal = () => {
      try {
        const rawList =
          localStorage.getItem("optima_all_page_contents") ||
          localStorage.getItem("optima_page_contents");
        if (rawList) {
          const list: CustomPageContent[] = JSON.parse(rawList);
          const found = list.find(
            (c) => c.route === "/brand" || c.route === "brand"
          );
          if (found) {
            setCustomContent(found);
            if (found.metaTitle) {
              document.title = found.metaTitle;
            }
          }
        }
      } catch {}
    };

    loadFromLocal();
    window.addEventListener("storage", loadFromLocal);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener("storage", loadFromLocal);
    };
  }, [initialCustomContent]);

  const metaTitle =
    customContent?.metaTitle?.trim() || "Top Industrial Brands & Manufacturers | Optima Connect";
  const heroTitle = customContent?.metaTitle
    ? customContent.metaTitle.split("–")[0]?.split("|")[0]?.trim() || customContent.metaTitle
    : "Industrial Brands & Tool Manufacturers";
  const metaDescription =
    customContent?.metaDescription?.trim() ||
    "Browse all top industrial brands on Optima Connect: Fluke, HIOKI, UNI-T, INSIZE, Bosch, Taparia, Bakon & more. Genuine products from one supplier.";
  const topContentHtml = customContent?.topContent?.trim() || "";
  const bottomTitle = customContent?.bottomTitle?.trim() || "";
  const bottomContentHtml = customContent?.bottomContent?.trim() || "";
  const faqs = customContent?.faqs && customContent.faqs.length > 0 ? customContent.faqs : DEFAULT_BRAND_DIRECTORY_FAQS;

  const startIndex = (currentPage - 1) * itemsPerPage;

  return (
    <section className="w-full py-3 sm:py-6 px-2 sm:px-4">
      <ItemListSchema
        items={brands.map((b) => ({
          name: b.name,
          url: `/brand/${b.slug}`,
        }))}
      />
      <BreadcrumbSchema
        crumbs={[
          { name: "Home", path: "/" },
          { name: "Brands", path: "/brand" },
        ]}
      />
      <WebPageSchema
        path={brandPageUrl(currentPage)}
        name={metaTitle}
        description={metaDescription}
        dateModified={new Date().toISOString().slice(0, 10)}
      />
      {faqs.length > 0 && (
        <FaqSchema
          faqs={faqs.map((f) => ({
            question: f.question,
            answer: f.answer,
          }))}
        />
      )}

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: metaTitle,
          description: metaDescription,
          url: `${SITE_URL}${brandPageUrl(currentPage)}`,
          publisher: {
            "@type": "Organization",
            name: SITE_NAME,
            logo: { "@type": "ImageObject", url: SITE_LOGO },
          },
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: totalBrands,
            itemListElement: brands.map((b, idx) => ({
              "@type": "ListItem",
              position: startIndex + idx + 1,
              name: b.name,
              url: `${SITE_URL}/brand/${b.slug}`,
            })),
          },
        }}
      />

      {/* Visual Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="text-xs sm:text-sm text-gray-500 mb-3 sm:mb-4 flex items-center gap-1.5"
      >
        <Link href="/" className="hover:text-orange-600 transition-colors">
          Home
        </Link>
        <span className="text-gray-400 select-none" aria-hidden="true">
          /
        </span>
        <span className="text-gray-900 font-medium">Brands</span>
      </nav>

      <div className="w-full space-y-4 sm:space-y-6">
        {/* Hero Section / Dynamic Top Content from DB */}
        <div className="text-left space-y-2 sm:space-y-4">
          <h1 className="text-xl sm:text-3xl font-bold text-gray-900">{heroTitle}</h1>

          {topContentHtml ? (
            <div
              className="text-sm sm:text-lg text-gray-700 w-full leading-relaxed prose max-w-none dynamic-rich-text brand-page-content"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(topContentHtml) }}
            />
          ) : (
            <p className="text-xs sm:text-base text-gray-600 max-w-3xl leading-relaxed brand-page-content">
              Optima Connect partners directly with verified manufacturers and authorized distributors across India.
              Browse trusted brand catalogs with official warranties, genuine product guarantees, and GST invoicing.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-start gap-4 text-xs text-gray-500 pt-1">
            <span className="flex items-center gap-1 font-medium text-gray-700">
              <ShieldCheck size={15} className="text-green-600" /> 100% Genuine Brands
            </span>
            <span className="flex items-center gap-1 font-medium text-gray-700">
              <Award size={15} className="text-orange-500" /> Authorized Distributors
            </span>
            <span>• {totalBrands} Brands Listed</span>
          </div>
        </div>

        {/* Brand Grid Section */}
        <div id="brand-grid-section" className="space-y-3 sm:space-y-4 pb-4 sm:pb-6 border-b border-gray-200/80">
          <div className="flex items-center justify-between border-b pb-2 sm:pb-3">
            <h2 className="text-lg sm:text-xl font-bold text-gray-900">Explore Partner Brands</h2>
            <span className="text-xs sm:text-sm text-gray-500">
              {totalBrands > 0
                ? `Showing ${startIndex + 1}–${Math.min(startIndex + itemsPerPage, totalBrands)} of ${totalBrands} Brands`
                : "0 Brands Active"}
            </span>
          </div>

          {totalBrands === 0 ? (
            <p className="text-center py-12 text-gray-500 text-sm bg-white rounded-lg border">
              No brands found at this time.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-3 sm:gap-4 w-full">
                {brands.map((brand, idx) => (
                  <Link
                    key={brand._id || brand.slug}
                    href={`/brand/${brand.slug}`}
                    className="group flex flex-col items-center p-3 sm:p-4 rounded-xl border border-gray-200 bg-white hover:border-orange-500 hover:shadow-md transition-all duration-300 text-center"
                  >
                    <div className="w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center p-1.5 sm:p-2 rounded-lg bg-gray-50 group-hover:bg-orange-50/50 transition-colors">
                      {brand.logo ? (
                        <Image
                          src={getOptimizedImageUrl(brand.logo, '400')}
                          alt={`${brand.name} Industrial Products & Equipment`}
                          title={`${brand.name} Industrial Products & Equipment`}
                          width={80}
                          height={80}
                          loading={idx < 7 ? "eager" : "lazy"}
                          priority={idx < 4}
                          fetchPriority={idx < 4 ? "high" : "low"}
                          sizes="(max-width: 640px) 64px, 80px"
                          className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <span className="text-lg sm:text-xl font-bold text-gray-400 group-hover:text-orange-600 transition-colors">
                          {getBrandInitials(brand.name)}
                        </span>
                      )}
                    </div>

                    <span className="mt-2 sm:mt-3 text-xs sm:text-sm font-semibold text-gray-800 text-center group-hover:text-orange-600 transition-colors line-clamp-1">
                      {brand.name}
                    </span>

                    <span className="mt-0.5 sm:mt-1 text-[10px] sm:text-[11px] text-gray-400 group-hover:text-gray-600">
                      View Catalog →
                    </span>
                  </Link>
                ))}
              </div>

              {totalPages > 1 && (
                <nav
                  aria-label="Brand pagination"
                  className="flex items-center justify-center gap-1.5 sm:gap-2.5 mt-8 mb-4 py-3 flex-wrap"
                >
                  {currentPage > 1 ? (
                    <Link
                      href={brandPageUrl(currentPage - 1)}
                      className="min-h-[38px] sm:min-h-[40px] px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-lg border border-gray-300 text-xs sm:text-sm text-gray-700 hover:border-orange-500 hover:text-orange-600 transition-colors flex items-center justify-center font-medium cursor-pointer"
                    >
                      Previous
                    </Link>
                  ) : (
                    <span
                      aria-label="Previous page"
                      aria-disabled="true"
                      className="min-h-[38px] sm:min-h-[40px] px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-lg border border-gray-200 text-xs sm:text-sm text-gray-500 bg-gray-50 cursor-not-allowed opacity-60 flex items-center justify-center font-medium"
                    >
                      Previous
                    </span>
                  )}

                  {pageNumbers(currentPage, totalPages).map((p, i) =>
                    p === "…" ? (
                      <span
                        key={`e${i}`}
                        className="px-1.5 sm:px-2 text-gray-400 text-xs sm:text-sm flex items-center justify-center font-bold"
                      >
                        …
                      </span>
                    ) : p === currentPage ? (
                      <span
                        key={p}
                        aria-current="page"
                        className="min-w-[36px] sm:min-w-[40px] min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg bg-orange-600 text-white text-xs sm:text-sm font-semibold flex items-center justify-center shadow-xs"
                      >
                        {p}
                      </span>
                    ) : (
                      <Link
                        key={p}
                        href={brandPageUrl(p as number)}
                        className="min-w-[36px] sm:min-w-[40px] min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg border border-gray-300 text-xs sm:text-sm text-gray-700 hover:border-orange-500 hover:text-orange-600 transition-colors flex items-center justify-center font-medium cursor-pointer"
                      >
                        {p}
                      </Link>
                    )
                  )}

                  {currentPage < totalPages ? (
                    <Link
                      href={brandPageUrl(currentPage + 1)}
                      className="min-h-[38px] sm:min-h-[40px] px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-lg border border-gray-300 text-xs sm:text-sm text-gray-700 hover:border-orange-500 hover:text-orange-600 transition-colors flex items-center justify-center font-medium cursor-pointer"
                    >
                      Next
                    </Link>
                  ) : (
                    <span
                      aria-label="Next page"
                      aria-disabled="true"
                      className="min-h-[38px] sm:min-h-[40px] px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-lg border border-gray-200 text-xs sm:text-sm text-gray-500 bg-gray-50 cursor-not-allowed opacity-60 flex items-center justify-center font-medium"
                    >
                      Next
                    </span>
                  )}
                </nav>
              )}
            </>
          )}
        </div>

        {/* Dynamic Bottom Content Section from DB */}
        {bottomContentHtml && (
          <div className="cv-auto space-y-4 pb-6 border-b border-gray-200/80">
            {bottomTitle && (
              <div className="pb-2 border-b border-gray-100">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900">{bottomTitle}</h2>
              </div>
            )}
            <div
              className="text-sm text-gray-700 leading-relaxed prose max-w-none space-y-4 dynamic-rich-text brand-page-content"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(bottomContentHtml) }}
            />
          </div>
        )}

        {/* Dynamic FAQs Section from DB */}
        {faqs.length > 0 && (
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
                    <ChevronDown className="w-4 h-4 text-gray-400 transition-transform duration-300 group-open:rotate-180 flex-shrink-0 ml-4" />
                  </summary>
                  <div
                    className="mt-2 text-xs sm:text-sm text-gray-600 font-normal leading-relaxed cursor-default pl-1 pr-6 pb-1 brand-faq-answer dynamic-rich-text"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(faq.answer) }}
                  />
                </details>
              ))}
            </div>
          </div>
        )}

        {/* Dynamic Featured Flagship Brands from DB */}
        {customContent?.topBrands && customContent.topBrands.length > 0 && (
          <div className="cv-auto space-y-4 pt-6 sm:pt-8 border-t border-gray-200/90">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between pb-3 sm:pb-4 border-b border-gray-100 gap-2.5">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase bg-orange-100/80 text-orange-800 mb-1.5">
                  <ShieldCheck size={14} className="text-orange-600" />
                  Verified Manufacturers
                </div>
                <h2 className="text-lg sm:text-2xl font-bold text-gray-900 tracking-tight">
                  Featured Top Brands
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                  Explore certified industrial tools, testing equipment, and supplies from trusted brand partners.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 sm:gap-3.5 pt-1">
              {customContent.topBrands
                .map((brandName) => {
                  const matchedBrand = allBrands.find(
                    (b) =>
                      (b.name && b.name.toLowerCase() === brandName.toLowerCase()) ||
                      (b.slug && b.slug.toLowerCase() === brandName.toLowerCase()) ||
                      (b.slug && b.slug.toLowerCase() === brandName.toLowerCase().replace(/\s+/g, "-")) ||
                      b._id === brandName
                  );
                  return { brandName, matchedBrand };
                })
                .filter(({ matchedBrand }) => Boolean(matchedBrand && matchedBrand.slug))
                .map(({ brandName, matchedBrand }, bIdx) => {
                  const logoUrl = matchedBrand?.logo;
                  const displayName = matchedBrand?.name || formatBrandTitle(brandName);
                  const brandSlug = matchedBrand!.slug;
                  const initials = getBrandInitials(displayName);

                  return (
                    <Link
                      key={`brand-featured-${bIdx}`}
                      href={`/brand/${brandSlug}`}
                      className="group relative flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-3 bg-white rounded-xl border border-gray-200/90 shadow-2xs hover:shadow-md hover:border-orange-500 transition-all duration-200 hover:-translate-y-0.5"
                    >
                    {logoUrl ? (
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-white border border-gray-100 p-1 flex items-center justify-center flex-shrink-0 shadow-2xs group-hover:border-orange-200 transition-colors overflow-hidden">
                        <Image
                          src={getOptimizedImageUrl(logoUrl, '400')}
                          alt={`${displayName} Brand Logo`}
                          title={`${displayName} Brand - Industrial Equipment on Optima Connect`}
                          width={44}
                          height={44}
                          className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-200"
                          loading="lazy"
                        />
                      </div>
                    ) : (
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-gradient-to-br from-orange-50 to-amber-50 border border-orange-100/90 flex items-center justify-center flex-shrink-0 text-xs sm:text-sm font-bold text-orange-700 group-hover:bg-orange-600 group-hover:text-white transition-colors duration-200 shadow-2xs">
                        {initials}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-xs sm:text-sm font-semibold text-gray-900 group-hover:text-orange-600 transition-colors truncate">
                        {displayName}
                      </div>
                    </div>
                    <svg
                      className="w-3.5 h-3.5 text-gray-300 group-hover:text-orange-500 transition-transform duration-200 group-hover:translate-x-0.5 flex-shrink-0"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
