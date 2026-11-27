import type { Metadata } from "next";
import { cache } from "react";
import Banner from "./components/shared/Banner";
import HeroCategorySidebar from "./components/ui/HeroCategorySidebar";
import { getCategoryTree } from "@/lib/catalog/categoryTree";
import CategoryCarouselSection, { getCarouselCategories } from "./components/ui/CategoryCarouselSection";
import BreadcrumbSchema from "@/app/components/seo/BreadcrumbSchema";
import JsonLd from "@/app/components/seo/JsonLd";
import { SITE_URL } from "@/app/components/seo/seoConstants";

import NewArrivals from "./components/NewArrivals/NewArrivals";
import CategoryShowcase from "./components/CategoryShowcase/CategoryShowcase";
import FeaturedProducts from "./components/FeaturedProducts/FeaturedProducts";
import Bestsellers from "./components/Bestsellers/Bestsellers";
import TopBrandsSection from "./components/ui/TopBrandsSection";
import Testimonials from "./components/shared/Testimonial/TestimonialSection";
import RecentlyViewed from "./components/ui/RecentlyViewed";
import PopularSearches from "./components/PopularSearches/PopularSearches";
import TrustBadges from "./components/TrustBadges/TrustBadges";
import SeoContentBlock from "./components/SeoContentBlock/SeoContentBlock";
import FaqSection from "./components/FaqSection/FaqSection";
import LatestBlogs from "./components/LatestBlogs/LatestBlogs";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: {
    absolute: "Industrial Tools and Instruments Online | Optima Connect",
  },
  description:
    "Buy 4,800+ industrial tools, multimeters, clamp meters, soldering stations & power tools from genuine brands. GST invoice, bulk quotes on WhatsApp.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Industrial Tools & Testing Instruments Online | Optima Connect",
    description:
      "Buy 4,800+ industrial tools, multimeters, clamp meters, soldering stations & power tools from genuine brands. GST invoice, bulk quotes on WhatsApp.",
    url: "/",
    siteName: "Optima Connect",
    type: "website",
    locale: "en_IN",
    images: [
      {
        url: "https://www.optimaconnect.in/logo1.png",
        width: 800,
        height: 800,
        alt: "Optima Connect – Industrial Tools & Testing Instruments Online",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Industrial Tools & Testing Instruments Online | Optima Connect",
    description:
      "Buy 4,800+ industrial tools, multimeters, clamp meters, soldering stations & power tools from genuine brands. GST invoice, bulk quotes on WhatsApp.",
    images: [
      "https://www.optimaconnect.in/logo1.png",
    ],
    creator: "@Optima Connect",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  keywords: [
    "Optima Connect",
    "industrial tools supplier Delhi NCR",
    "electrical testing equipment Delhi",
    "power tools supplier Delhi NCR",
    "digital multimeter",
    "vernier caliper",
    "soldering station",
    "clamp meter",
    "industrial tools online India",
  ],
};

interface CategoryListItem {
  _id: string;
  name: string;
  slug: string;
}

const HOMEPAGE_SHOWCASE_SLUGS = [
  "thermal-imager",
  "spectrum-analyzer",
  "dc-electronic-load-tester",
  "oscilloscope",
  "soldering-station",
  "thickness-gages",
];

const FEATURED_CATEGORY_SLUGS = [
  "power-tools",
  "multimeter",
  "hot-air-gun",
  "solder-wire",
  "vernier-caliper",
  "crimping-tools",
  "electrical-screwdriver-bits",
  "precision-tweezer",
  "clamp-meter",
  "thermal-imager",
  "electrical-tester",
  "bosch-spare-parts",
  "abrasives",
  "test-probes-leads",
  "temperature-meter",
  "insulation-tester",
  "soldering-iron",
];

function pickShowcaseCategorySlugs(categories: CategoryListItem[], max = 6): string[] {
  if (categories.length === 0) return FEATURED_CATEGORY_SLUGS.slice(0, max);
  const live = new Set(categories.map((c) => c.slug));

  const slugs = FEATURED_CATEGORY_SLUGS.filter((s) => live.has(s)).slice(0, max);
  for (const c of categories) {
    if (slugs.length >= max) break;
    if (!slugs.includes(c.slug)) slugs.push(c.slug);
  }
  return slugs.length > 0 ? slugs : FEATURED_CATEGORY_SLUGS.slice(0, max);
}

const getAggregatedHomepageData = cache(async () => {
  const apiBase = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
  if (!apiBase) return null;
  try {
    const res = await fetch(`${apiBase}/homepage`, {
      next: { revalidate: 86400, tags: ["homepage"] },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data || null;
  } catch {
    return null;
  }
});

async function HomepageCatalogSections({ homeData }: { homeData?: any }) {
  const data = homeData ?? (await getAggregatedHomepageData());

  const carouselCategories =
    data?.categories && data.categories.length > 0
      ? data.categories
      : await getCarouselCategories();

  const allBrands =
    data?.brands && data.brands.length > 0
      ? data.brands
      : await fetch(
          `${process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || ""}/brand/with-products`,
          { next: { revalidate: 86400, tags: ["all-brands"] } }
        )
          .then((res) => (res.ok ? res.json() : { data: [] }))
          .then((json) => (Array.isArray(json.data) ? json.data : []))
          .catch(() => []);

  // Fixed homepage showcase categories (chosen by Optima Connect), each sorted by highest price.
  const slugs = HOMEPAGE_SHOWCASE_SLUGS;
  void pickShowcaseCategorySlugs;

  const showcaseMap = new Map<string, any>(
    (data?.categoryShowcases || []).map((s: any) => [s.categorySlug, s])
  );

  const topBrandNames = ["Bosch", "DeWalt", "Polymak", "Fluke", "Hioki", "Kyoritsu", "Soldron", "Mastech"];
  const matchedTopBrands = (allBrands || [])
    .filter((b: any) =>
      topBrandNames.some(
        (name) => name.toLowerCase() === b.name?.toLowerCase() || name.toLowerCase() === b.slug?.toLowerCase()
      )
    )
    .map((b: any) => ({
      _id: String(b._id || ""),
      name: String(b.name || ""),
      slug: String(b.slug || ""),
      logo: b.logo ? String(b.logo) : undefined,
    }));

  return (
    <>
      <NewArrivals limit={7} initialProducts={data?.newArrivals} />
      {slugs.slice(0, 3).map((slug, i) => {
        const sc = showcaseMap.get(slug);
        return (
          <div className="cv-auto" key={`showcase-a-${slug}-${i}`}>
            <CategoryShowcase
              category={slug}
              limit={7}
              initialProducts={sc?.products}
              initialFacets={sc?.facets}
              prefetchedCategories={carouselCategories}
              prefetchedBrands={allBrands}
            />
          </div>
        );
      })}
      <div className="cv-auto">
        <FeaturedProducts limit={7} initialProducts={data?.featuredProducts} />
      </div>
      {slugs.slice(3, 6).map((slug, i) => {
        const sc = showcaseMap.get(slug);
        return (
          <div className="cv-auto" key={`showcase-b-${slug}-${i}`}>
            <CategoryShowcase
              category={slug}
              limit={7}
              initialProducts={sc?.products}
              initialFacets={sc?.facets}
              prefetchedCategories={carouselCategories}
              prefetchedBrands={allBrands}
            />
          </div>
        );
      })}
      <div className="cv-auto">
        <Bestsellers limit={7} initialProducts={data?.bestsellers} />
      </div>
      <div className="cv-auto px-2 sm:px-4">
        <TopBrandsSection
          brands={topBrandNames}
          prefetchedBrands={matchedTopBrands}
        />
      </div>
      <div className="cv-auto">
      </div>
      <div className="cv-auto">
        <RecentlyViewed />
      </div>
      <div className="cv-auto"><LatestBlogs initialBlogs={data?.latestBlogs} /></div>
      <div className="cv-auto"><Testimonials /></div>
      <TrustBadges />
    </>
  );
}

const HomePage = async () => {
  const [homeData, categoryTree] = await Promise.all([getAggregatedHomepageData(), getCategoryTree()]);
  const rawCategories = homeData?.categories || [];
  const carouselCategoriesPruned = rawCategories
    .map((c: any) => ({
      _id: String(c._id || ""),
      name: String(c.name || ""),
      slug: String(c.slug || ""),
      image: c.image || c.bannerImage || undefined,
      bannerImage: c.bannerImage || undefined,
    }));

  return (
    <>
      <BreadcrumbSchema crumbs={[{ name: "Home", path: "/" }]} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Industrial Tools & Hardware Store | Optima Connect",
          description:
            "Shop industrial tools, hardware, and safety equipment from genuine brands, delivered across India. Compare brands and prices, then get fast, secure delivery.",
          url: SITE_URL,
          mainEntity: {
            "@type": "ItemList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Power Tools",
                url: `${SITE_URL}/category/power-tools`
              },
              {
                "@type": "ListItem",
                position: 2,
                name: "Multimeter",
                url: `${SITE_URL}/category/multimeter`
              },
              {
                "@type": "ListItem",
                position: 3,
                name: "Hot Air Gun",
                url: `${SITE_URL}/category/hot-air-gun`
              },
              {
                "@type": "ListItem",
                position: 4,
                name: "Solder Wire",
                url: `${SITE_URL}/category/solder-wire`
              },
              {
                "@type": "ListItem",
                position: 5,
                name: "Vernier Caliper",
                url: `${SITE_URL}/category/vernier-caliper`
              },
              {
                "@type": "ListItem",
                position: 6,
                name: "Crimping Tools",
                url: `${SITE_URL}/category/crimping-tools`
              },
              {
                "@type": "ListItem",
                position: 7,
                name: "Electrical Screwdriver Bits",
                url: `${SITE_URL}/category/electrical-screwdriver-bits`
              },
              {
                "@type": "ListItem",
                position: 8,
                name: "Precision Tweezer",
                url: `${SITE_URL}/category/precision-tweezer`
              }
            ]
          }
        }}
      />

      <div className="space-y-1 sm:space-y-3">
        <h1 className="sr-only">
          Industrial Tools &amp; Hardware Store — Get Quotes on Genuine Brands, Supplied Across India
        </h1>

        <div className="lg:flex lg:items-stretch lg:gap-3 lg:px-4 lg:pt-3">
          <HeroCategorySidebar categories={carouselCategoriesPruned} tree={categoryTree} />
          <div className="flex-1 min-w-0 lg:rounded-xl lg:overflow-hidden">
            <Banner />
          </div>
        </div>
        <CategoryCarouselSection initialCategories={carouselCategoriesPruned.length > 0 ? carouselCategoriesPruned : undefined} />

        <HomepageCatalogSections homeData={homeData} />

        <div className="cv-auto-home-seo">
          <SeoContentBlock prefetchedCategories={rawCategories} prefetchedBrands={homeData?.brands} />
        </div>

        <section className="w-full py-3 sm:py-5 px-4 bg-white rounded-lg shadow-sm">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-gray-900 mb-2">
            Buy Industrial Tools &amp; Hardware Online — Genuine Brands, Delivered Across India
          </h2>
          <div className="w-full text-[13px] sm:text-sm leading-relaxed text-gray-700">
            <p>
              <strong className="font-semibold text-gray-900">
                In summary, Optima Connect is an online store where buyers can browse and order
                industrial tools, hardware, safety equipment, electronics, and utility products from
                trusted brands, shipped across India.
              </strong>{" "}
              Every category lets you filter by brand and price, check real-time stock, and request
              bulk pricing on any listing.
            </p>
            <p className="mt-2 text-gray-600">
              <span className="font-semibold tracking-wide text-gray-700">Audience:</span> workshop owners,
              contractors, procurement teams, and individual buyers.{" "}
              <span className="font-semibold tracking-wide text-gray-700">Industry:</span> manufacturing,
              construction, electrical/MEP, and facility maintenance.{" "}
              <span className="font-semibold tracking-wide text-gray-700">Use case:</span> sourcing tools and
              consumables for a project, restocking supplies, or comparing brands before a
              bulk purchase decision.
            </p>
          </div>
        </section>

        <div className="cv-auto-deep">
          <FaqSection />
        </div>

        <div className="cv-auto-home-popular">
          <PopularSearches />
        </div>
      </div>
    </>
  );
};

export default HomePage;
