"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import CategoryImage from "../components/ui/CategoryImage";
import TopBrandsSection from "../components/ui/TopBrandsSection";
import ItemListSchema from "../../components/seo/ItemListSchema";
import BreadcrumbSchema from "../../components/seo/BreadcrumbSchema";
import WebPageSchema from "../../components/seo/WebPageSchema";
import FaqSchema from "../../components/seo/FaqSchema";
import { sanitizeHtml } from "@/lib/utils/sanitizeHtml";
import { buildWhatsAppUrl, SUPPORT_PHONE_FORMATTED } from "@/lib/constants/contact";
import type { CategoryTreeNode } from "@/lib/catalog/categoryTree";

interface Category {
  _id: string;
  name: string;
  slug: string;
  bannerImage?: string;
  image?: string;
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

interface CategoryPageClientProps {
  categories: Category[];
  currentPage?: number;
  totalCategories?: number;
  totalPages?: number;
  itemsPerPage?: number;
  initialCustomContent?: CustomPageContent | null;
  tree?: CategoryTreeNode[];
}

const DEFAULT_FAQS = [
  {
    question: "There are 14 categories. Where do I start if I'm not sure what my product is called?",
    answer:
      "Start from the job: testing and fault-finding is under Electrical Testers, bench electronics under Lab Instruments, inspection and QC under Measuring Tools, and board work under Soldering. You can also type a few words in the search bar, or ask us on WhatsApp and we will point you to the right page.",
  },
  {
    question: "How do I compare similar products before asking for a price?",
    answer:
      "Open a sub-category and use the sidebar filters for brand, price and stock. Each product shows its MRP, our price and GST, so you can shortlist two or three options and send them to us together in one enquiry.",
  },
  {
    question: "I need items from several categories. Do I enquire for each one?",
    answer:
      "No. Send the complete list through the Request a Quote page (/request-quote) or on WhatsApp, and we return one consolidated quotation for everything.",
  },
  {
    question: "How do I check whether a product meets a standard my site requires?",
    answer:
      "Check the specifications on the product page, then mention the standard, certification or calibration paperwork you need in your enquiry. We confirm what the brand supplies with that model before you order.",
  },
  {
    question: "How do I get a price for my quantity?",
    answer:
      "Open the product and click \"Get Best Quote\" or WhatsApp with your quantity. Our team replies with the best price, stock and dispatch details.",
  },
  {
    question: "Can I track my enquiries?",
    answer:
      "Yes. Log in and open My Inquiries (/my-inquiries) to see every enquiry and quotation you have received from Optima Connect.",
  },
];

function categoryPageUrl(p: number): string {
  return p > 1 ? `/category?page=${p}` : `/category`;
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

export default function CategoryPageClient({
  categories,
  currentPage = 1,
  totalCategories = categories.length,
  totalPages = 1,
  itemsPerPage = 35,
  initialCustomContent,
  tree = [],
}: CategoryPageClientProps) {
  const [customContent, setCustomContent] = useState<CustomPageContent | null>(initialCustomContent || null);

  useEffect(() => {
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

    // Only fetch client-side if server didn't already provide initialCustomContent
    if (!initialCustomContent) {
      fetch(`${apiBase}/marketing/page-content/by-route?route=/category`)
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
      if (process.env.NODE_ENV !== "development") return;
      try {
        const rawList = localStorage.getItem("optima_page_contents");
        if (rawList) {
          const list: CustomPageContent[] = JSON.parse(rawList);
          const found = list.find(
            (c) => c.route === "/category" || c.route === "category"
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
    return () => window.removeEventListener("storage", loadFromLocal);
  }, []);

  const metaTitle =
    customContent?.metaTitle || "All Industrial Tool Categories – Browse Catalogue | Optima Connect";
  const heroTitle =
    (customContent as any)?.h1?.trim() ||
    "All Industrial Tool Categories – Browse Catalogue";
  const metaDescription =
    customContent?.metaDescription ||
    "Browse all product categories on Optima Connect – industrial tools, hardware, safety equipment, home essentials, and more. Find what you need, fast.";
  const topContentHtml = customContent?.topContent || "";
  const bottomTitle =
    customContent?.bottomTitle || "Directory Overview & Procurement Summary";
  const bottomContentHtml = customContent?.bottomContent || "";
  const faqs =
    customContent?.faqs && customContent.faqs.length > 0
      ? customContent.faqs
      : DEFAULT_FAQS;

  const startIndex = (currentPage - 1) * itemsPerPage;

  return (
    <section className="w-full py-3 sm:py-6 px-2 sm:px-4">
      <ItemListSchema
        items={categories.map((category) => ({
          name: category.name,
          url: `/category/${category.slug}`,
        }))}
      />
      <BreadcrumbSchema
        crumbs={[
          { name: "Home", path: "/" },
          { name: "Shop by Category", path: "/category" },
        ]}
      />
      <WebPageSchema
        path={categoryPageUrl(currentPage)}
        name={metaTitle}
        description={metaDescription}
        dateModified={new Date().toISOString().slice(0, 10)}
      />
      <FaqSchema
        faqs={faqs.map((f) => ({
          question: f.question,
          answer: f.answer,
        }))}
      />

      {/* Visual Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="text-xs sm:text-sm text-gray-500 mb-3 sm:mb-4 flex items-center gap-1.5"
      >
        <Link href="/" className="hover:text-orange-600 transition-colors">
          Home
        </Link>
        <span className="text-gray-400 select-none" aria-hidden="true">/</span>
        <span className="text-gray-900 font-medium">Shop by Category</span>
      </nav>

      <div className="w-full space-y-4 sm:space-y-6">
        <div className="text-left space-y-2 sm:space-y-4">
          <h1 className="text-lg sm:text-2xl font-bold text-gray-900">{heroTitle}</h1>

          {topContentHtml ? (
            <div
              className="text-sm sm:text-base text-gray-700 w-full leading-relaxed prose max-w-none dynamic-rich-text category-page-content"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(topContentHtml) }}
            />
          ) : (
            <p className="text-xs sm:text-base text-gray-600 w-full leading-relaxed category-page-content">
              Find the right tools, hardware, safety gear, and industrial equipment from India&apos;s
              trusted industrial supplies store. Explore an expansive directory of active categories
              curated for procurement professionals, industrial engineers, contractors, and DIY
              experts. Sourced directly from verified manufacturers, distributors, and dealers on our
              registered{" "}
              <Link href="/brand" prefetch={false} className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline">
                brand partners
              </Link>
              , our platform guarantees standard-compliant{" "}
              <Link href="/products" prefetch={false} className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline">
                products
              </Link>{" "}
              and supplies for commercial manufacturing, building construction, facility maintenance,
              and home utility projects with quick quotes and pan-India supply.
            </p>
          )}
        </div>

        {tree.length > 0 ? (
          <div id="category-grid-section" className="space-y-6 sm:space-y-8 pb-4 sm:pb-6 border-b border-gray-200/80">
            <div className="flex items-center justify-between border-b pb-2 sm:pb-3">
              <h2 className="text-lg sm:text-xl font-bold text-gray-900">Explore Available Categories</h2>
              <span className="text-xs sm:text-sm text-gray-500">
                {tree.length} Main Categories · {tree.reduce((n, m) => n + m.children.length, 0)} Sub-categories
              </span>
            </div>
            {tree.map((main) => (
              <div key={main._id} className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base sm:text-lg font-bold text-[#0B3366]">
                    <Link href={`/category/${main.slug}`} className="hover:text-orange-700">
                      {main.name}
                    </Link>
                  </h3>
                  <Link href={`/category/${main.slug}`} className="text-xs sm:text-sm font-semibold text-orange-700 hover:underline">
                    View all {main.productCount ? `(${main.productCount})` : ""} →
                  </Link>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-2.5 sm:gap-3 w-full">
                  {main.children.map((sub) => (
                    <Link
                      key={sub._id}
                      href={`/category/${sub.slug}`}
                      className="group border rounded-lg bg-white shadow-xs hover:shadow-md transition flex flex-col items-center text-center p-2 sm:p-3 hover:border-orange-600"
                    >
                      <div className="w-14 h-14 sm:w-20 sm:h-20 relative rounded-md overflow-hidden bg-gray-50">
                        <CategoryImage
                          src={sub.image || "/placeholder-category.svg"}
                          alt={`${sub.name} category`}
                          fill
                          loading="lazy"
                          sizes="(max-width: 640px) 56px, 80px"
                          className="object-contain p-1 group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                      <span className="mt-1.5 text-xs sm:text-sm font-medium text-gray-800 group-hover:text-orange-700 transition truncate w-full block">
                        {sub.name}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div id="category-grid-section" className="space-y-3 sm:space-y-4 pb-4 sm:pb-6 border-b border-gray-200/80">
          <div className="flex items-center justify-between border-b pb-2 sm:pb-3">
            <h2 className="text-lg sm:text-xl font-bold text-gray-900">Explore Available Categories</h2>
            <span className="text-xs sm:text-sm text-gray-500">
              {totalCategories > 0
                ? `Showing ${startIndex + 1}–${Math.min(startIndex + itemsPerPage, totalCategories)} of ${totalCategories} Categories`
                : "0 Categories Active"}
            </span>
          </div>
          {totalCategories === 0 ? (
            <p className="text-center py-12 text-gray-500 text-sm bg-white rounded-lg border">
              No categories available right now.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-2.5 sm:gap-4 w-full">
                {categories.map((category, idx) => (
                  <Link
                    key={category._id}
                    href={`/category/${category.slug}`}
                    className="group border rounded-lg bg-white shadow-xs sm:shadow-sm hover:shadow-md transition flex flex-col items-center text-center p-2 sm:p-3 hover:border-orange-600"
                  >
                    <div className="w-16 h-16 sm:w-24 sm:h-24 relative rounded-md overflow-hidden bg-gray-50">
                      <CategoryImage
                        src={category.bannerImage || category.image || "/placeholder-category.svg"}
                        alt={`${category.name} category`}
                        fill
                        priority={idx < 7}
                        fetchPriority={idx < 7 ? "high" : "low"}
                        loading={idx < 7 ? "eager" : "lazy"}
                        sizes="(max-width: 640px) 64px, 96px"
                        className="object-contain p-1 group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <span className="mt-1.5 sm:mt-2 text-xs sm:text-sm font-medium text-gray-800 group-hover:text-orange-700 transition truncate w-full block">
                      {category.name}
                    </span>
                  </Link>
                ))}
              </div>

              {totalPages > 1 && (
                <nav
                  aria-label="Category pagination"
                  className="flex items-center justify-center gap-1.5 sm:gap-2.5 mt-8 mb-4 py-3 flex-wrap"
                >
                  {currentPage > 1 ? (
                    <Link
                      href={categoryPageUrl(currentPage - 1)}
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
                      <span key={`e${i}`} className="px-1.5 sm:px-2 text-gray-400 text-xs sm:text-sm flex items-center justify-center font-bold">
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
                        href={categoryPageUrl(p as number)}
                        className="min-w-[36px] sm:min-w-[40px] min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg border border-gray-300 text-xs sm:text-sm text-gray-700 hover:border-orange-500 hover:text-orange-600 transition-colors flex items-center justify-center font-medium cursor-pointer"
                      >
                        {p}
                      </Link>
                    )
                  )}

                  {currentPage < totalPages ? (
                    <Link
                      href={categoryPageUrl(currentPage + 1)}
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
        )}

        <div className="cv-auto space-y-4 pb-6 border-b border-gray-200/80">
          {bottomContentHtml ? (
            <div className="space-y-4">
              {customContent?.bottomTitle?.trim() && (
                <div className="pb-2 border-b border-gray-100">
                  <h2 className="text-lg sm:text-xl font-bold text-gray-900">{customContent.bottomTitle}</h2>
                </div>
              )}
              <div
                className="text-sm text-gray-700 leading-relaxed prose max-w-none space-y-4 dynamic-rich-text category-page-content"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(bottomContentHtml) }}
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between pb-4 gap-2 border-b border-gray-100">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">{bottomTitle}</h2>
                  <p className="text-xs text-gray-500">Updated for Procurement Teams</p>
                </div>
                <span className="bg-orange-100 text-orange-800 text-xs font-semibold px-2.5 py-1 rounded-full">
                  Verified Content
                </span>
              </div>
              <div className="space-y-6 category-page-content">
                <div className="space-y-3 border-l-2 border-orange-600 pl-4 w-full">
                  <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider">
                    What is this directory?
                  </h3>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    Optima Connect&apos;s Category Directory is a structured index of certified{" "}
                    <Link href="/products" className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline">
                      industrial products
                    </Link>
                    , tools, and hardware. We compile every taxonomy entry based on strict stock checks
                    and verified availability from registered{" "}
                    <Link href="/brand" className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline">
                      brand partners
                    </Link>{" "}
                    so that procurement managers, contractors, and DIY enthusiasts can locate exactly
                    what they need without encountering dead listings.
                  </p>
                </div>
                <div className="space-y-3 border-l-2 border-orange-600 pl-4 w-full">
                  <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider">
                    Who is it for &amp; Use Cases?
                  </h3>
                  <ul className="text-sm text-gray-600 space-y-2 list-disc pl-5 leading-relaxed">
                    <li>
                      <strong>Procurement Officers:</strong> Get volume
                      discounts and tender pricing. Request a bulk quote from any product page.
                    </li>
                    <li>
                      <strong>Contractors &amp; SMEs:</strong> Locate standard-compliant machinery,
                      safety wear, and assembly components on our main{" "}
                      <Link href="/products" className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline">
                        products page
                      </Link>
                      .
                    </li>
                    <li>
                      <strong>DIY Professionals:</strong> Shop premium hand tools and domestic hardware
                      with manufacturer warranties. Check our{" "}
                      <Link href="/blog" className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline">
                        blog
                      </Link>{" "}
                      for handy guides.
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* WhatsApp B2B CTA */}
        {(() => {
          const waUrl = buildWhatsAppUrl("Hi Optima Connect, I need bulk pricing and a quote for industrial supplies. Please share details.");
          return (
            <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 leading-snug">
                  Need bulk pricing or a B2B quotation?
                </p>
                <p className="text-xs text-gray-600 mt-0.5">
                  WhatsApp our B2B desk for instant pricing, GST invoice and verified distributor quotes — {SUPPORT_PHONE_FORMATTED}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 hover:bg-green-700 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 transition-colors no-underline"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 flex-shrink-0" aria-hidden="true">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                    <path d="M12 0C5.373 0 0 5.373 0 12c0 2.136.561 4.14 1.535 5.874L.057 23.882a.5.5 0 0 0 .613.613l6.008-1.478A11.95 11.95 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.818 9.818 0 0 1-5.015-1.374l-.36-.214-3.724.916.933-3.609-.234-.372A9.818 9.818 0 1 1 12 21.818z"/>
                  </svg>
                  WhatsApp Enquiry
                </a>
                <a
                  href="/bulk-order"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 text-xs sm:text-sm font-medium px-3 py-2.5 transition-colors no-underline"
                >
                  Bulk Order
                </a>
              </div>
            </div>
          );
        })()}

        <div className="cv-auto space-y-4 pb-6 border-b border-gray-200/80">
          <h2 className="text-lg sm:text-xl font-bold text-gray-900">
            Industry Sourcing &amp; Quality Standards Reference
          </h2>
          <p className="text-xs sm:text-sm text-gray-600 leading-relaxed category-page-content">
            Compare the major product groups on our{" "}
            <Link href="/products" className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline">
              catalog
            </Link>{" "}
            to align with your project requirements, safety mandates, and corporate compliance
            targets.
          </p>
          <div className="overflow-x-auto pt-2 category-page-content">
            <table className="w-full text-left text-sm text-gray-600 border-collapse">
              <thead>
                <tr className="border-b border-gray-200 text-gray-800 font-semibold text-xs sm:text-sm">
                  <th className="py-2.5 sm:py-3 px-1">Category Group</th>
                  <th className="py-2.5 sm:py-3 px-1">Key Use Case</th>
                  <th className="py-2.5 sm:py-3 px-1">Target Industry</th>
                  <th className="py-2.5 sm:py-3 px-1">Reference Standards</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs sm:text-sm">
                <tr className="hover:bg-gray-50/50">
                  <td className="py-2.5 sm:py-3 px-1 font-medium text-gray-900">
                    <Link href="/products" className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline">
                      Heavy Machinery &amp; Power Tools
                    </Link>
                  </td>
                  <td className="py-2.5 sm:py-3 px-1">High-torque operations, concrete mixing, assembly.</td>
                  <td className="py-2.5 sm:py-3 px-1">Construction &amp; Infrastructure</td>
                  <td className="py-2.5 sm:py-3 px-1">ISO 9001, BIS certified</td>
                </tr>
                <tr className="hover:bg-gray-50/50">
                  <td className="py-2.5 sm:py-3 px-1 font-medium text-gray-900">
                    <Link href="/products" className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline">
                      Safety &amp; PPE
                    </Link>
                  </td>
                  <td className="py-2.5 sm:py-3 px-1">Fall arrest protection, heat shielding.</td>
                  <td className="py-2.5 sm:py-3 px-1">Mining &amp; Manufacturing</td>
                  <td className="py-2.5 sm:py-3 px-1">CE, EN397 standard compliant</td>
                </tr>
                <tr className="hover:bg-gray-50/50">
                  <td className="py-2.5 sm:py-3 px-1 font-medium text-gray-900">
                    <Link href="/products" className="text-accent-orange-dark font-medium no-underline hover:text-accent-orange-dark hover:no-underline">
                      Electrical &amp; Wiring
                    </Link>
                  </td>
                  <td className="py-2.5 sm:py-3 px-1">Network wiring, circuit protection.</td>
                  <td className="py-2.5 sm:py-3 px-1">Electrical Contracting</td>
                  <td className="py-2.5 sm:py-3 px-1">NABL, IEEE standards</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="cv-auto space-y-4">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 border-b pb-2">
            Frequently Asked Questions ({faqs.length})
          </h2>
          <div className="space-y-2 w-full">
            {faqs.map((faq, index) => (
              <details
                key={(faq as any).id || index}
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
                <div
                  className="mt-2 text-xs sm:text-sm text-gray-600 font-normal leading-relaxed cursor-default pl-1 pr-6 pb-1 category-faq-answer dynamic-rich-text"
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(faq.answer) }}
                />
              </details>
            ))}
          </div>
        </div>

        <TopBrandsSection brands={customContent?.topBrands ?? []} />
      </div>
    </section>
  );
}
