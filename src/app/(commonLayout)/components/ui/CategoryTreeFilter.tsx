"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { CategoryTreeNode } from "@/lib/catalog/categoryTree";

/**
 * Sidebar category filter used on every product listing page.
 * Step 1 shows the main categories. Picking one shows its sub-categories (and lists all of its
 * products). Picking a sub-category lists only that sub-category's products.
 *
 * mode "products": links go to /products?category=<slug> (plus `extraQuery`, e.g. brand=bosch)
 * mode "category": links go to /category/<slug>
 */
export default function CategoryTreeFilter({
  tree,
  activeSlug = "",
  mode = "products",
  extraQuery = "",
  allHref,
  hrefForSlug,
  counts,
}: {
  tree: CategoryTreeNode[];
  activeSlug?: string;
  mode?: "products" | "category";
  extraQuery?: string;
  allHref?: string;
  /** Custom link builder (overrides mode/extraQuery) */
  hrefForSlug?: (slug: string) => string;
  /** Product counts by sub-category name (lower-case). When given, only sub-categories with products show. */
  counts?: Map<string, number> | null;
}) {
  if (counts) {
    tree = tree
      .map((m) => {
        const children = m.children
          .filter((c) => (counts.get(c.name.toLowerCase()) || 0) > 0 || c.slug === activeSlug)
          .map((c) => ({ ...c, productCount: counts.get(c.name.toLowerCase()) || 0 }));
        return { ...m, children, productCount: children.reduce((n, c) => n + (c.productCount || 0), 0) };
      })
      .filter((m) => m.children.length > 0 || m.slug === activeSlug);
  }
  const mainOf = (slug: string) =>
    tree.find((m) => m.slug === slug || m.children.some((c) => c.slug === slug)) || null;

  const [openSlug, setOpenSlug] = useState<string | null>(() => mainOf(activeSlug)?.slug || null);
  useEffect(() => {
    setOpenSlug(mainOf(activeSlug)?.slug || null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSlug]);

  const hrefFor = (slug: string) => {
    if (hrefForSlug) return hrefForSlug(slug);
    if (mode === "category") return `/category/${slug}`;
    const q = new URLSearchParams(extraQuery);
    q.set("category", slug);
    return `/products?${q.toString()}`;
  };
  const allLink = allHref || (mode === "category" ? "/category" : `/products${extraQuery ? `?${extraQuery}` : ""}`);

  const open = tree.find((m) => m.slug === openSlug) || null;

  const row = (active: boolean) =>
    `flex items-center gap-2 rounded-lg px-1.5 py-1 min-w-0 transition-colors ${active ? "bg-orange-50" : "hover:bg-gray-50"}`;
  const dot = (active: boolean) =>
    `shrink-0 w-3.5 h-3.5 rounded-full border ${active ? "border-orange-600 bg-orange-600 ring-2 ring-inset ring-white" : "border-gray-400 bg-white"}`;
  const text = (active: boolean) =>
    `text-sm truncate min-w-0 flex-1 ${active ? "text-orange-700 font-semibold" : "text-gray-700"}`;

  return (
    <div className="flex flex-col shrink-0 rounded-xl border border-gray-100 p-2">
      <p className="text-xs font-bold text-gray-500 uppercase tracking-wide shrink-0 mb-1 px-1">
        {open ? "Sub-category" : "Category"}
      </p>

      {!open ? (
        <div className="no-scrollbar overflow-y-auto max-h-[420px]">
          <Link href={allLink} prefetch={false} className={row(!activeSlug)}>
            <span className={dot(!activeSlug)} />
            <span className={text(!activeSlug)}>All Categories</span>
          </Link>
          {tree.map((m) => {
            const current = mainOf(activeSlug)?.slug === m.slug;
            return (
              <Link
                key={m._id}
                href={hrefFor(m.slug)}
                prefetch={false}
                onClick={() => setOpenSlug(m.slug)}
                className={row(current)}
              >
                <span className={dot(current)} />
                <span className={text(current)}>{m.name}</span>
                <ChevronRight className="w-3.5 h-3.5 text-gray-300 shrink-0" />
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="no-scrollbar overflow-y-auto max-h-[420px]">
          <button
            type="button"
            onClick={() => setOpenSlug(null)}
            className="flex items-center gap-1 px-1.5 py-1 text-xs font-semibold text-accent-orange-dark hover:text-orange-800"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> All Categories
          </button>
          <Link href={hrefFor(open.slug)} prefetch={false} className={row(activeSlug === open.slug)}>
            <span className={dot(activeSlug === open.slug)} />
            <span className={`${text(activeSlug === open.slug)} font-semibold`}>All {open.name}</span>
            {open.productCount ? <span className="text-xs text-gray-400 shrink-0">{open.productCount}</span> : null}
          </Link>
          <div className="ml-2 border-l border-gray-100 pl-1">
            {open.children.map((c) => {
              const active = activeSlug === c.slug;
              return (
                <Link key={c._id} href={hrefFor(c.slug)} prefetch={false} className={row(active)}>
                  <span className={dot(active)} />
                  <span className={text(active)}>{c.name}</span>
                  {c.productCount ? <span className="text-xs text-gray-400 shrink-0">{c.productCount}</span> : null}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
