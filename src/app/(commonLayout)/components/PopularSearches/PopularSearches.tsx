import { cache } from "react";
import Link from "next/link";
import { slugify } from "@/lib/utils/slug";
import { getCategoryTree } from "@/lib/catalog/categoryTree";

const API_BASE_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;

interface PopularProduct {
  _id: string;
  name: string;
  urlSlug?: string;
}

const PRODUCTS_PER_CATEGORY = 10;

const getProductsByCategory = cache(async (slug: string): Promise<PopularProduct[]> => {
  if (!API_BASE_URL) return [];
  try {
    const res = await fetch(`${API_BASE_URL}/product/category/${slug}?compact=true&page=1&limit=${PRODUCTS_PER_CATEGORY}`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const json = await res.json();
    const items = Array.isArray(json.data) ? json.data : [];
    return items.map((p: any) => ({
      _id: String(p._id || ""),
      name: String(p.name || ""),
      urlSlug: p.urlSlug ? String(p.urlSlug) : undefined,
    }));
  } catch {
    return [];
  }
});

/** One column per main category (from the category tree) with its products. */
export default async function PopularSearches() {
  const tree = await getCategoryTree();
  const results = await Promise.all(
    tree.map(async (m) => ({ label: m.name, slug: m.slug, products: await getProductsByCategory(m.slug) }))
  );
  const populated = results.filter((r) => r.products.length > 0);

  if (populated.length === 0) return null;

  return (
    <section className="w-full py-2.5 sm:py-3.5 px-3 sm:px-5 bg-white rounded-lg shadow-sm">
      <h2 className="text-lg sm:text-xl font-bold text-center mb-2.5 sm:mb-3 text-gray-900">
        Popular Searches
      </h2>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3 sm:gap-4">
        {populated.map((group, gi) => (
          <div key={`${group.slug}-${gi}`} className="h-full flex flex-col min-w-0">
            <Link
              href={`/category/${group.slug}`}
              prefetch={false}
              className="block w-full truncate whitespace-nowrap flex items-center text-xs sm:text-sm font-bold text-[#0A3D62] hover:text-orange-600 mb-1 pb-1 border-b border-gray-200"
              title={group.label}
            >
              {group.label}
            </Link>
            <ul className="space-y-0.5 sm:space-y-1 w-full min-w-0">
              {group.products.slice(0, PRODUCTS_PER_CATEGORY).map((product, pi) => (
                <li key={product._id} className={`w-full min-w-0 ${pi >= 5 ? "hidden sm:block" : ""}`}>
                  <Link
                    href={`/product/${product.urlSlug || (product.name ? slugify(product.name) : product._id)}`}
                    prefetch={false}
                    className="ig-popular-link"
                    title={product.name}
                  >
                    {product.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
