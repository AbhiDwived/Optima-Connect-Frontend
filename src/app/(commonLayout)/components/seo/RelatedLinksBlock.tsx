import Link from "next/link";
import CategoryImage from "../ui/CategoryImage";
import { getRelatedLinks, type RelatedLinkItem, type RelatedLinksConfig } from "./relatedLinksData";

interface RelatedLinksBlockProps {
  slug: string;
  type: "category" | "brand";
  /** Category slugs chosen in the page-content CMS (topCategories). When set, they replace the static config. */
  dbCategorySlugs?: string[];
  /** Heading from the page-content CMS (relatedTitle). */
  dbTitle?: string;
}

async function getCategoryLink(slug: string): Promise<RelatedLinkItem | null> {
  try {
    const apiBase = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
    if (!apiBase) return null;
    const res = await fetch(`${apiBase}/category/${encodeURIComponent(slug)}`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const category = (await res.json())?.data;
    if (!category?.slug) return null;
    return {
      name: category.name,
      href: `/category/${category.slug}`,
      sublabel: "View products",
      image: category.bannerImage || category.image || "",
      type: "category",
    };
  } catch {
    return null;
  }
}

async function getDbRelatedLinks(
  slugs: string[],
  currentSlug: string,
  title?: string
): Promise<RelatedLinksConfig | null> {
  const cleanSlugs = Array.from(
    new Set(slugs.map((s) => s.replace(/^\/?(category\/)?/, "").trim()).filter(Boolean))
  ).filter((s) => s !== currentSlug);
  if (cleanSlugs.length === 0) return null;

  const links = (await Promise.all(cleanSlugs.map(getCategoryLink))).filter(
    (item): item is RelatedLinkItem => Boolean(item)
  );
  if (links.length === 0) return null;

  return { title: title?.trim() || "Related Categories", links };
}

export default async function RelatedLinksBlock({ slug, type, dbCategorySlugs, dbTitle }: RelatedLinksBlockProps) {
  const { title, links } =
    (dbCategorySlugs?.length ? await getDbRelatedLinks(dbCategorySlugs, slug, dbTitle) : null) ??
    getRelatedLinks(slug, type);

  if (!links || links.length === 0) return null;

  return (
    <div className="mt-8 border-t border-gray-200 pt-6">
      <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-3">
        {title}
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 text-xs">
        {links.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            prefetch={false}
            className="group p-2 sm:p-2.5 min-h-[48px] rounded-xl border border-gray-200 hover:border-orange-500 hover:shadow-xs hover:bg-orange-50/20 text-gray-800 transition-all flex items-center gap-2.5 sm:gap-3 bg-white"
          >
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center p-1 shrink-0 overflow-hidden group-hover:scale-105 transition-transform">
              <CategoryImage
                src={item.image}
                alt={item.name}
                width={48}
                height={48}
                className="max-h-full max-w-full object-contain"
              />
            </div>
            <div className="min-w-0 flex-1">
              <span className="font-semibold block text-gray-900 text-xs sm:text-sm truncate group-hover:text-orange-600 transition-colors">
                {item.name}
              </span>
              <span className="text-[11px] text-gray-500 block truncate">
                {item.sublabel}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
