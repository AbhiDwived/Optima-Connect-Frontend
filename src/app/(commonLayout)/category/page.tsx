import { getCategoryTree } from "@/lib/catalog/categoryTree";
import { cache } from "react";
import { Metadata } from "next";
import CategoryPageClient from "./CategoryPageClient";

export const revalidate = 60;

interface Category {
  _id: string;
  name: string;
  slug: string;
  bannerImage?: string;
  image?: string;
  productCount?: number;
}

interface CategoriesResponse {
  categories: Category[];
  total: number;
  totalPages: number;
}

const PER_PAGE = 35;

import { clampTitle, clampDescription } from "@/lib/utils/seoClamp";
import { canonicalUrl } from "@/lib/canonical";

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Promise<{ page?: string }>;
}): Promise<Metadata> {
  const resolvedSearchParams = await searchParams;
  const page = Math.max(1, Number(resolvedSearchParams?.page) || 1);
  const customContent = await getCategoryPageContent();
  const rawTitle =
    customContent?.metaTitle?.trim() ||
    "All Industrial Categories – Browse Catalogue | Optima Connect";
  const rawDescription =
    customContent?.metaDescription?.trim() ||
    "Browse all industrial equipment categories on Optima Connect. Explore power tools, hand tools, abrasives, testing gear and electrical supplies with GST.";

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
  const description = page > 1 ? clampDescription(`${rawDescription} (Page ${page})`, 155) : clampDescription(rawDescription, 155);
  const keywords = customContent?.metaKeywords?.trim()
    ? customContent.metaKeywords.split(",").map((k: string) => k.trim()).filter(Boolean)
    : [
        "industrial product categories",
        "power tools directory",
        "hand tools category",
        "electrical instruments online",
        "abrasives and welding supplies",
        "safety gear categories India",
      ];

  const canonical = canonicalUrl("/category", { page });

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

const getCategoriesData = cache(async (page = 1, limit = PER_PAGE): Promise<CategoriesResponse> => {
  try {
    const apiUrl = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) return { categories: [], total: 0, totalPages: 1 };
    const res = await fetch(`${apiUrl}/category/with-products?page=${page}&limit=${limit}`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return { categories: [], total: 0, totalPages: 1 };
    const json = await res.json();
    const list: Category[] = Array.isArray(json.data) ? json.data : [];
    const total = Number(json?.meta?.total ?? list.length);
    const totalPages = Math.max(1, Number(json?.meta?.totalPage ?? Math.ceil(total / limit)));
    return {
      categories: list,
      total,
      totalPages,
    };
  } catch {
    return { categories: [], total: 0, totalPages: 1 };
  }
});

const getCategoryPageContent = cache(async () => {
  try {
    const apiUrl = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) return null;
    const res = await fetch(`${apiUrl}/marketing/page-content/by-route?route=/category`, {
      next: { revalidate: 30, tags: ["page-content-/category"] },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data ?? null;
  } catch {
    return null;
  }
});

export default async function CategoryIndexPage({
  searchParams,
}: {
  searchParams?: Promise<{ page?: string }>;
}) {
  const resolvedSearchParams = await searchParams;
  const page = Math.max(1, Number(resolvedSearchParams?.page) || 1);
  const [{ categories, total, totalPages }, customContent, tree] = await Promise.all([
    getCategoriesData(page, PER_PAGE),
    getCategoryPageContent(),
    getCategoryTree(),
  ]);

  return (
    <CategoryPageClient
      categories={categories}
      currentPage={page}
      totalCategories={total}
      totalPages={totalPages}
      itemsPerPage={PER_PAGE}
      initialCustomContent={customContent}
      tree={tree}
    />
  );
}
