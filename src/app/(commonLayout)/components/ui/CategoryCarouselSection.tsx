import { cache } from "react";
import CategorySection from "./CategorySection";

export interface Category {
  _id: string;
  name: string;
  slug: string;
  bannerImage?: string;
  image?: string;
  productCount?: number;
  isFeatured?: boolean;
}

const API_BASE_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;

export const getCarouselCategories = cache(async (): Promise<Category[]> => {
  try {
    if (!API_BASE_URL) return [];

    const res = await fetch(`${API_BASE_URL}/category/with-products`, {
      next: { revalidate: 3600 },
    });

    if (!res.ok) return [];

    const data = await res.json();
    const categories: Category[] = Array.isArray(data?.data) ? data.data : [];

    // Dynamically sort: featured categories first, then by highest product count, then active
    return categories
      .filter((cat) => Boolean(cat?.name && cat?.slug))
      .sort((a, b) => {
        if (a.isFeatured && !b.isFeatured) return -1;
        if (!a.isFeatured && b.isFeatured) return 1;
        return (b.productCount || 0) - (a.productCount || 0);
      });
  } catch (error) {
    console.error("Error fetching dynamic categories:", error);
    return [];
  }
});

export default async function CategoryCarouselSection({
  initialCategories,
}: {
  initialCategories?: Category[];
}) {
  const categories = initialCategories ?? (await getCarouselCategories());

  if (!categories || categories.length === 0) {
    return null;
  }

  // Display top 24 active categories dynamically from database, pruned of internal DB fields
  const listToUse: Category[] = categories.slice(0, 24).map((c) => ({
    _id: String(c._id || c.slug),
    name: String(c.name || ""),
    slug: String(c.slug || ""),
    image: c.image || c.bannerImage,
  }));

  return <CategorySection categories={listToUse} />;
}
