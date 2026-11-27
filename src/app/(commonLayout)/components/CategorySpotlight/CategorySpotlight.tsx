import Image from "next/image";
import Link from "next/link";
import ServerProductGrid from "../ui/ServerProductGrid";
import type { Product } from "../ui/ProductCart";
import { getCategoryAltText, getCategoryImageTitle } from "@/lib/utils/seoImageHelper";

interface CategoryData {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  bannerImage?: string;
}

const API_BASE_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;

async function getCategory(slug: string): Promise<CategoryData | null> {
  if (!API_BASE_URL) return null;
  try {
    const res = await fetch(`${API_BASE_URL}/category/${slug}`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json.data ?? null;
  } catch {
    return null;
  }
}

async function getProductsByCategory(slug: string, limit: number): Promise<Product[]> {
  if (!API_BASE_URL) return [];
  try {
    const res = await fetch(`${API_BASE_URL}/product/category/${slug}?compact=true&page=1&limit=${limit}`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json.data) ? json.data : [];
  } catch {
    return [];
  }
}

interface CategorySpotlightProps {
  category: string;
  limit?: number;
}

export default async function CategorySpotlight({ category, limit = 12 }: CategorySpotlightProps) {
  const [categoryData, allProducts] = await Promise.all([
    getCategory(category),
    getProductsByCategory(category, limit),
  ]);

  if (!categoryData || allProducts.length === 0) return null;

  const products = allProducts.slice(0, limit);
  const bannerSrc = categoryData.bannerImage || categoryData.image;

  return (
    <section className="w-full py-4 sm:py-8 px-2 sm:px-4">
      <div className="w-full">
        <div className="relative rounded-xl overflow-hidden bg-gray-100 mb-4 sm:mb-6">
          {bannerSrc && (
            <div className="relative h-24 sm:h-40 w-full">
              <Image
                src={bannerSrc}
                alt={getCategoryAltText(categoryData.name)}
                title={getCategoryImageTitle(categoryData.name, { context: 'banner' })}
                fill
                sizes="(max-width: 1600px) 100vw, 1600px"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-black/40" />
            </div>
          )}
          <div className={bannerSrc ? "absolute inset-0 flex flex-col justify-center px-4 sm:px-8" : "px-2 py-3"}>
            <h2 className={`text-xl sm:text-3xl font-bold ${bannerSrc ? "text-white" : "text-gray-800"}`}>
              {categoryData.name}
            </h2>
            {categoryData.description && (
              <p className={`mt-1 text-xs sm:text-sm max-w-2xl line-clamp-2 ${bannerSrc ? "text-gray-100" : "text-gray-600"}`}>
                {categoryData.description}
              </p>
            )}
          </div>
        </div>

        <ServerProductGrid products={products} />

        <div className="text-center mt-1 sm:mt-2">
          <Link
            href={`/category/${categoryData.slug}`}
            className="inline-block bg-orange-600 hover:bg-orange-700 text-white font-semibold px-6 py-3 rounded-lg transition"
          >
            View All {categoryData.name}
          </Link>
        </div>
      </div>
    </section>
  );
}
