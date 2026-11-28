import ServerProductGrid from "../ui/ServerProductGrid";
import type { Product } from "../ui/ProductCart";
import { getRankedBestsellers } from "../Bestsellers/Bestsellers";
import { pruneProductForCard } from "@/lib/utils/productUtils";

const API_BASE_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;

export async function getFeaturedProducts(limit = 12): Promise<Product[]> {
  if (!API_BASE_URL) return [];
  try {
    const res = await fetch(`${API_BASE_URL}/product/featured?limit=${limit}&compact=true`, {
      next: { revalidate: 86400, tags: ["featured-products"] },
    });
    if (res.ok) {
      const json = await res.json();
      const list = Array.isArray(json.data) ? json.data : [];
      if (list.length > 0) return list.map(pruneProductForCard);
    }
    const fallbackRes = await fetch(`${API_BASE_URL}/product?limit=12&compact=true`, {
      next: { revalidate: 86400, tags: ["featured-fallback"] },
    });
    if (fallbackRes.ok) {
      const fallbackJson = await fallbackRes.json();
      const list = Array.isArray(fallbackJson.data) ? fallbackJson.data : [];
      return list.map(pruneProductForCard);
    }
    return [];
  } catch {
    return [];
  }
}

interface FeaturedProductsProps {
  limit?: number;
  initialProducts?: Product[];
}

export default async function FeaturedProducts({ limit = 12, initialProducts }: FeaturedProductsProps) {
  const [featured, bestsellers] = await Promise.all([
    initialProducts ? Promise.resolve(initialProducts) : getFeaturedProducts(limit),
    getRankedBestsellers(),
  ]);
  const shownAsBestseller = new Set(bestsellers.slice(0, 7).map((p) => p._id));
  const deduped = featured.filter((p) => !shownAsBestseller.has(p._id));
  const products = (deduped.length > 0 ? deduped : featured).slice(0, limit).map(pruneProductForCard);
  if (products.length === 0) return null;

  return (
    <section className="w-full py-1.5 sm:py-2.5 px-2 sm:px-4">
      <h2 className="text-2xl sm:text-3xl font-bold text-left mb-3 sm:mb-4 text-gray-800">
        Featured Products
      </h2>
      <ServerProductGrid products={products} columns={12} singleRow />
    </section>
  );
}
