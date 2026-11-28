import type { ListingFacets, BrandOption } from "@/app/(commonLayout)/components/ui/ListingFilters";

const apiBase = () => (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

/** Brand and sub-category counts for a set of listing filters (server side). */
export async function getListingFacets(query: Record<string, string>): Promise<ListingFacets | null> {
  const base = apiBase();
  if (!base) return null;
  try {
    const res = await fetch(`${base}/product/listing-facets?${new URLSearchParams(query).toString()}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    const d = (await res.json())?.data;
    return d && Array.isArray(d.brands) && Array.isArray(d.categories) ? d : null;
  } catch {
    return null;
  }
}

/** All brands (name, slug, logo) for the brand filter (server side). */
export async function getBrandOptions(): Promise<BrandOption[]> {
  const base = apiBase();
  if (!base) return [];
  try {
    const res = await fetch(`${base}/brand?compact=true`, { next: { revalidate: 3600 } });
    if (!res.ok) return [];
    const list = (await res.json())?.data;
    if (!Array.isArray(list)) return [];
    return list
      .map((b: { name?: string; slug?: string; logo?: string }) => ({
        name: (b.name || "").replace(/[‎‏​‌‍]/g, "").trim(),
        slug: b.slug || "",
        logo: b.logo,
      }))
      .filter((b: BrandOption) => b.name);
  } catch {
    return [];
  }
}
