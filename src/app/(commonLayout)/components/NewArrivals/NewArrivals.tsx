import Link from "next/link";
import ServerProductGrid from "../ui/ServerProductGrid";
import type { Product } from "../ui/ProductCart";
import { pruneProductForCard } from "@/lib/utils/productUtils";

const API_BASE_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;

export async function getNewArrivals(limit = 12): Promise<Product[]> {
  if (!API_BASE_URL) return [];
  try {
    const res = await fetch(`${API_BASE_URL}/product/new-arrivals?limit=${limit}&compact=true`, {
      next: { revalidate: 86400, tags: ["new-arrivals"] },
    });
    if (res.ok) {
      const json = await res.json();
      const list = Array.isArray(json.data) ? json.data : [];
      if (list.length > 0) return list.map(pruneProductForCard);
    }
    const fallbackRes = await fetch(`${API_BASE_URL}/product?limit=12&compact=true`, {
      next: { revalidate: 86400, tags: ["new-arrivals-fallback"] },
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

interface NewArrivalsProps {
  limit?: number;
  initialProducts?: Product[];
}

export default async function NewArrivals({ limit = 12, initialProducts }: NewArrivalsProps) {
  const rawProducts = initialProducts ?? (await getNewArrivals(limit));
  const products = rawProducts.slice(0, limit).map(pruneProductForCard);
  if (products.length === 0) return null;

  return (
    <section className="w-full py-1.5 sm:py-2.5 px-2 sm:px-4">
      <div className="flex items-center justify-between mb-3 sm:mb-4">
        <h2 className="text-2xl sm:text-3xl font-bold text-gray-800">
          New Arrivals
        </h2>
      </div>
      <ServerProductGrid products={products} columns={12} singleRow eagerCount={0} />
    </section>
  );
}
