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

      {/* One row per main category: category name on the left, its product names along the row. */}
      <div className="divide-y divide-gray-100">
        {populated.map((group) => (
          <div key={group.slug} className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3 py-1.5">
            <Link
              href={`/category/${group.slug}`}
              prefetch={false}
              className="sm:w-48 shrink-0 truncate text-xs sm:text-sm font-bold text-[#0A3D62] hover:text-orange-600"
              title={group.label}
            >
              {group.label}
            </Link>
            <p className="min-w-0 flex-1 text-xs leading-relaxed text-gray-600">
              {group.products.slice(0, PRODUCTS_PER_CATEGORY).map((product, i) => (
                <span key={product._id}>
                  {i > 0 && <span className="text-gray-300 mx-1.5" aria-hidden="true">|</span>}
                  <Link
                    href={`/product/${product.urlSlug || (product.name ? slugify(product.name) : product._id)}`}
                    prefetch={false}
                    className="hover:text-orange-600 hover:underline"
                    title={product.name}
                  >
                    {product.name}
                  </Link>
                </span>
              ))}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
