import { cache } from "react";
import { Metadata } from "next";
import BrandPageClient from "./BrandPageClient";
import { SITE_URL } from "../../components/seo/seoConstants";

export const dynamic = "force-dynamic";

interface BrandItem {
  _id: string;
  name: string;
  slug: string;
  logo?: string;
  description?: string;
  status?: string;
  productCount?: number;
}

interface BrandsResponse {
  brands: BrandItem[];
  total: number;
  totalPages: number;
}

const PER_PAGE = 35;

const getBrandsData = cache(async (page = 1, limit = PER_PAGE): Promise<BrandsResponse> => {
  const apiUrl = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) return { brands: [], total: 0, totalPages: 1 };
  try {
    const res = await fetch(`${apiUrl}/brand/with-products?page=${page}&limit=${limit}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return { brands: [], total: 0, totalPages: 1 };
    const json = await res.json();
    const list: BrandItem[] = Array.isArray(json?.data) ? json.data : [];
    const total = Number(json?.meta?.total ?? list.length);
    const totalPages = Math.max(1, Number(json?.meta?.totalPage ?? Math.ceil(total / limit)));
    return {
      brands: list,
      total,
      totalPages,
    };
  } catch (error) {
    console.error("Error fetching all brands:", error);
    return { brands: [], total: 0, totalPages: 1 };
  }
});

const getBrandPageContent = cache(async () => {
  try {
    const apiUrl = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) return null;
    const res = await fetch(`${apiUrl}/marketing/page-content/by-route?route=/brand`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data ?? null;
  } catch {
    return null;
  }
});

import { clampTitle, clampDescription } from "@/lib/utils/seoClamp";
import { canonicalUrl } from "@/lib/canonical";

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Promise<{ page?: string }>;
}): Promise<Metadata> {
  const resolvedSearchParams = await searchParams;
  const page = Math.max(1, Number(resolvedSearchParams?.page) || 1);
  const customContent = await getBrandPageContent();
  const rawTitle =
    customContent?.metaTitle?.trim() || "Top Tool Brands and Manufacturers";
  const BRAND_SUFFIX = " | Optima Connect";
  let baseTitle = rawTitle;
  if (page > 1) {
    if (baseTitle.endsWith(BRAND_SUFFIX)) {
      const base = baseTitle.slice(0, -BRAND_SUFFIX.length).trim();
      baseTitle = `${base} – Page ${page}${BRAND_SUFFIX}`;
    } else {
      baseTitle = `${baseTitle} – Page ${page}`;
    }
  }
  const title = clampTitle(baseTitle, 60);
  const rawDescription =
    customContent?.metaDescription?.trim() ||
    "Browse all top industrial brands on Optima Connect: Bosch, Makita, Dewalt, 3M, Taparia, Stanley & more. 100% genuine products with manufacturer warranty.";
  const description = page > 1 ? clampDescription(`${rawDescription} (Page ${page})`, 155) : clampDescription(rawDescription, 155);
  const keywords = customContent?.metaKeywords?.trim()
    ? customContent.metaKeywords.split(",").map((k: string) => k.trim()).filter(Boolean)
    : [
        "industrial tool brands",
        "top tool manufacturers India",
        "Bosch industrial tools",
        "Makita power tools",
        "Dewalt dealer India",
        "3M safety equipment",
        "Taparia hand tools",
      ];

  const canonicalUrlString = canonicalUrl("/brand", { page });

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: canonicalUrlString,
    },
    openGraph: {
      title: customContent?.metaTitle?.trim()
        ? `${customContent.metaTitle.trim()} | Optima Connect`
        : `${title} | Optima Connect`,
      description,
      url: canonicalUrlString,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function BrandsDirectoryPage({
  searchParams,
}: {
  searchParams?: Promise<{ page?: string }>;
}) {
  const resolvedSearchParams = await searchParams;
  const page = Math.max(1, Number(resolvedSearchParams?.page) || 1);
  const [{ brands, total, totalPages }, customContent] = await Promise.all([
    getBrandsData(page, PER_PAGE),
    getBrandPageContent(),
  ]);

  return (
    <BrandPageClient
      brands={brands}
      currentPage={page}
      totalBrands={total}
      totalPages={totalPages}
      itemsPerPage={PER_PAGE}
      initialCustomContent={customContent}
    />
  );
}
