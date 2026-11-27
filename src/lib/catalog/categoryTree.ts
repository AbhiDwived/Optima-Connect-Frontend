export interface CategoryTreeChild {
  _id: string;
  name: string;
  slug: string;
  image?: string;
  productCount?: number;
}

export interface CategoryTreeNode {
  _id: string;
  name: string;
  slug: string;
  image?: string;
  productCount?: number;
  children: CategoryTreeChild[];
}

/** Server-side fetch of the two-level category tree (main categories with sub-categories). */
export async function getCategoryTree(): Promise<CategoryTreeNode[]> {
  const apiBase = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
  if (!apiBase) return [];
  try {
    const res = await fetch(`${apiBase}/category/tree`, { next: { revalidate: 300, tags: ["category-tree"] } });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.data) ? json.data : [];
  } catch {
    return [];
  }
}
