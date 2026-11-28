import { cache } from "react";
import ServerProductGrid from "../ui/ServerProductGrid";
import type { Product } from "../ui/ProductCart";
import { pruneProductForCard } from "@/lib/utils/productUtils";

const API_BASE_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;

const getCandidatePool = cache(async (): Promise<Product[]> => {
  if (!API_BASE_URL) return [];
  try {
    const res = await fetch(`${API_BASE_URL}/product?limit=40&compact=true`, {
      next: { revalidate: 86400, tags: ["bestsellers-pool"] },
    });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json.data) ? json.data : [];
  } catch {
    return [];
  }
});

const normalize = (value: number, max: number) => (max > 0 ? value / max : 0);

interface BestsellersProps {
  limit?: number;
  initialProducts?: Product[];
}

export const getRankedBestsellers = cache(async (limit = 12): Promise<Product[]> => {
  const pool = await getCandidatePool();
  if (pool.length === 0) return [];

  // Filter pool to only include products with at least one valid image
  const poolWithImages = pool.filter((p) => {
    const hasImg =
      (Array.isArray(p.productImages) && p.productImages.some((img) => typeof img === "string" && img.trim() !== "")) ||
      (typeof (p as any).image === "string" && (p as any).image.trim() !== "") ||
      (Array.isArray((p as any).images) && (p as any).images.some((img: any) => typeof img === "string" && img.trim() !== "")) ||
      (Array.isArray(p.variants) && p.variants.some((v: any) => Array.isArray(v.images) && v.images.length > 0));
    return Boolean(hasImg);
  });

  const candidates = poolWithImages.length > 0 ? poolWithImages : pool;
  const maxRating = Math.max(...candidates.map((p) => p.averageRating ?? p.rating ?? 0), 1);
  const maxViews = Math.max(...candidates.map((p) => p.viewCount ?? 0), 1);
  const maxWishlist = Math.max(...candidates.map((p) => p.wishlistCount ?? 0), 1);

  return [...candidates]
    .map((product) => {
      const rating = product.averageRating ?? product.rating ?? 0;
      const views = product.viewCount ?? 0;
      const wishlist = product.wishlistCount ?? 0;
      const score =
        normalize(rating, maxRating) * 0.5 +
        normalize(views, maxViews) * 0.3 +
        normalize(wishlist, maxWishlist) * 0.2;
      return { product, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => pruneProductForCard(entry.product));
});

export default async function Bestsellers({ limit = 12, initialProducts }: BestsellersProps) {
  const rawRanked = (initialProducts && initialProducts.length > 0) ? initialProducts : (await getRankedBestsellers(limit));
  const ranked = rawRanked
    .map(pruneProductForCard)
    .filter((p) => {
      return (
        (Array.isArray(p.productImages) && p.productImages.length > 0) ||
        (typeof (p as any).image === "string" && (p as any).image) ||
        (Array.isArray(p.variants) && p.variants.some((v: any) => Array.isArray(v.images) && v.images.length > 0))
      );
    });
  if (ranked.length === 0) return null;

  return (
    <section className="w-full py-1.5 sm:py-2.5 px-2 sm:px-4">
      <h2 className="text-2xl sm:text-3xl font-bold text-left mb-3 sm:mb-4 text-gray-800">
        Bestsellers
      </h2>

      <ServerProductGrid products={ranked} columns={12} singleRow />
    </section>
  );
}
