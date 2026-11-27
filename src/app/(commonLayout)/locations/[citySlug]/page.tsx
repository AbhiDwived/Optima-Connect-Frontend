import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import BreadcrumbSchema from "@/app/components/seo/BreadcrumbSchema";
import FaqSchema from "@/app/components/seo/FaqSchema";
import JsonLd from "@/app/components/seo/JsonLd";
import { SITE_URL, SITE_NAME, SITE_LOGO } from "@/app/components/seo/seoConstants";
import { TOP_INDUSTRIAL_HUBS, INDEXED_CITY_SET } from "./hubData";

interface IPageProps {
  params: Promise<{ citySlug: string }>;
}

export const revalidate = 86400;
export const dynamicParams = true;

export async function generateStaticParams() {
  return Object.keys(TOP_INDUSTRIAL_HUBS).map((slug) => ({
    citySlug: slug,
  }));
}

export async function generateMetadata({ params }: IPageProps): Promise<Metadata> {
  const { citySlug } = await params;
  const hub = TOP_INDUSTRIAL_HUBS[citySlug];
  if (!hub) return { title: "Location Not Found | Optima Connect" };

  const isIndexed = INDEXED_CITY_SET.has(hub.slug);

  return {
    title: hub.metaTitle,
    description: hub.metaDescription,
    keywords: hub.keywords,
    robots: isIndexed
      ? { index: true, follow: true }
      : { index: false, follow: true },
    alternates: {
      canonical: `${SITE_URL}/locations/${hub.slug}`,
    },
    openGraph: {
      title: hub.metaTitle,
      description: hub.metaDescription,
      url: `${SITE_URL}/locations/${hub.slug}`,
      siteName: SITE_NAME,
      locale: "en_IN",
      type: "website",
    },
  };
}

export default async function IndustrialHubLocationPage({ params }: IPageProps) {
  const { citySlug } = await params;
  const hub = TOP_INDUSTRIAL_HUBS[citySlug];

  if (!hub) {
    notFound();
  }

  const whatsappMsg = encodeURIComponent(
    `Hi Optima Connect, I need an industrial tools & equipment quotation for our facility in ${hub.cityName}.`
  );

  const serviceJsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: `Industrial Equipment & Tools Supply in ${hub.cityName}`,
    serviceType: "Industrial Tools & Electrical Testing Instruments Wholesale",
    description: hub.metaDescription,
    provider: {
      "@type": "Organization",
      name: SITE_NAME,
      legalName: "Optima Connect Pvt. Ltd.",
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: SITE_LOGO,
      },
      telephone: "+91 9818230418",
      email: "info@optimaconnect.in",
      address: {
        "@type": "PostalAddress",
        streetAddress: "Mohan Nagar",
        addressLocality: "Ghaziabad",
        addressRegion: "Uttar Pradesh",
        postalCode: "201007",
        addressCountry: "IN",
      },
    },
    areaServed: {
      "@type": "City",
      name: hub.cityName,
      containedInPlace: {
        "@type": "State",
        name: hub.state,
      },
    },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: `${hub.cityName} Industrial Tools Catalog`,
      itemListElement: hub.recommendedCategories.map((cat, idx) => ({
        "@type": "OfferCatalog",
        position: idx + 1,
        name: cat.name,
        url: `${SITE_URL}/category/${cat.slug}`,
      })),
    },
  };

  return (
    <div className="w-full bg-gray-50/60 py-6 sm:py-10">
      <BreadcrumbSchema
        crumbs={[
          { name: "Home", path: "/" },
          { name: "Locations", path: "/locations" },
          { name: `${hub.cityName} Supplier`, path: `/locations/${hub.slug}` },
        ]}
      />
      <FaqSchema faqs={hub.faqs} />
      <JsonLd data={serviceJsonLd} />

      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="mb-6 text-xs sm:text-sm text-gray-500 flex items-center gap-1.5 flex-wrap">
          <Link href="/" prefetch={false} className="hover:text-orange-600 transition-colors">
            Home
          </Link>
          <span className="text-gray-400">/</span>
          <span className="text-gray-600">Industrial Hubs</span>
          <span className="text-gray-400">/</span>
          <span className="text-gray-900 font-medium">{hub.cityName}</span>
        </nav>

        {/* Hero Card */}
        <div className="bg-white p-6 sm:p-10 rounded-2xl border border-gray-200 shadow-sm mb-8">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="px-3 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-bold uppercase tracking-wider">
              Industrial Hub Supply
            </span>
            <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-medium border border-blue-200/60">
              {hub.state} • {hub.region} India
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold text-gray-900 tracking-tight leading-tight">
            Industrial Tools &amp; Testing Instruments Supplier in {hub.cityName}
          </h1>

          <p className="mt-3 text-sm sm:text-base text-gray-600 leading-relaxed max-w-4xl">
            {hub.heroTagline}. {hub.industryContext}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={`https://wa.me/919818230418?text=${whatsappMsg}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm transition-all shadow-sm"
            >
              <span>💬 WhatsApp {hub.cityName.split(" ")[0]} Desk</span>
            </a>
            <a
              href="tel:+919818230418"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs sm:text-sm transition-all shadow-sm"
            >
              <span>📞 +91 9818230418</span>
            </a>
            <Link
              href="/bulk-order"
              prefetch={false}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-300 hover:border-gray-400 text-gray-800 font-semibold text-xs sm:text-sm transition-all bg-white"
            >
              <span>Submit Factory RFQ &rarr;</span>
            </Link>
          </div>
        </div>

        {/* Industrial Estates Covered */}
        <div className="mb-8">
          <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3">
            Industrial Zones &amp; Estates Served in {hub.cityName}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs sm:text-sm">
            {hub.industrialEstates.map((estate) => (
              <div key={estate} className="bg-white p-3 rounded-xl border border-gray-200 flex items-center gap-2">
                <span className="text-orange-600 font-bold">📍</span>
                <span className="text-gray-800 font-medium">{estate}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Local Industry Context */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-gray-200 mb-8">
          <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-2">
            Local Industrial Profile &amp; Tool Procurement
          </h2>
          <p className="text-xs sm:text-sm text-gray-600 leading-relaxed mb-4">
            {hub.industryContext}
          </p>
          <div className="flex flex-wrap gap-2">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider py-1">Key Sectors:</span>
            {hub.primaryIndustries.map((ind) => (
              <span key={ind} className="px-2.5 py-1 text-xs font-medium bg-gray-100 text-gray-700 rounded-md">
                {ind}
              </span>
            ))}
          </div>
        </div>

        {/* Recommended Categories for this Hub */}
        <div className="mb-10">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                Recommended Tool &amp; Instrumentation Categories
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Popular product groups demanded by engineering facilities in {hub.cityName}.
              </p>
            </div>
            <Link
              href="/category"
              prefetch={false}
              className="text-xs font-semibold text-orange-600 hover:text-orange-700 hover:underline"
            >
              All Categories &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {hub.recommendedCategories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/category/${cat.slug}`}
                prefetch={false}
                className="bg-white p-4 rounded-xl border border-gray-200 hover:border-orange-500 hover:shadow-xs transition-all flex flex-col justify-between group"
              >
                <div>
                  <h3 className="font-bold text-sm text-gray-900 group-hover:text-orange-700 mb-1">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    {cat.description}
                  </p>
                </div>
                <div className="mt-3 text-xs font-semibold text-orange-600 group-hover:underline inline-flex items-center gap-1">
                  Browse {cat.name} &rarr;
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* B2B Assurance Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
          <div className="bg-white p-5 rounded-xl border border-gray-200">
            <div className="text-xl mb-1.5">⚡</div>
            <h3 className="font-bold text-sm text-gray-900 mb-1">Logistics &amp; Delivery SLA</h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              {hub.deliveryDays} Real-time airway bill (AWB) tracking provided upon dispatch.
            </p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-gray-200">
            <div className="text-xl mb-1.5">📄</div>
            <h3 className="font-bold text-sm text-gray-900 mb-1">100% Tax-Deductible GST</h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              B2B invoice with your state GSTIN for complete Input Tax Credit (ITC) claiming under Indian tax law.
            </p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-gray-200">
            <div className="text-xl mb-1.5">🛡️</div>
            <h3 className="font-bold text-sm text-gray-900 mb-1">Genuine Brand Warranty</h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              Direct master distributor tie-ups for UNI-T, Fluke, Bosch, Mastech, Bakon, and Taparia.
            </p>
          </div>
        </div>

        {/* FAQs */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-gray-200">
          <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-4">
            Frequently Asked Questions – {hub.cityName} Tool Supply
          </h2>
          <div className="space-y-4">
            {hub.faqs.map((faq) => (
              <div key={faq.question} className="border-b border-gray-100 pb-3.5 last:border-0 last:pb-0">
                <h3 className="text-xs sm:text-sm font-bold text-gray-900 mb-1">{faq.question}</h3>
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

