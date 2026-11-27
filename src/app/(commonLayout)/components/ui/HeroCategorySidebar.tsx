import Link from "next/link";
import { ChevronRight, LayoutGrid } from "lucide-react";
import CategoryImage from "./CategoryImage";
import type { CategoryTreeNode } from "@/lib/catalog/categoryTree";

interface SidebarCategory {
  _id: string;
  name: string;
  slug: string;
  image?: string;
}

// Used only until the main/sub category tree exists in the database.
const PINNED_SLUGS = [
  "thermal-imager",
  "oscilloscope",
  "spectrum-analyzer",
  "dc-electronic-load-tester",
  "soldering-station",
  "thickness-gages",
  "multimeter",
  "clamp-meter",
  "electrical-tester",
  "power-tools",
  "crimping-tools",
  "connectors",
];
const MAX_ROWS = 12;

const asideClass =
  "hidden lg:flex flex-col w-64 xl:w-72 shrink-0 h-[clamp(281px,14.73vw_+_167.87px,380px)] min-[1440px]:h-[clamp(380px,20.83vw_+_80px,480px)] bg-white border border-gray-200 rounded-xl shadow-xs relative z-20";

function Thumb({ src, name, small }: { src?: string; name: string; small?: boolean }) {
  return (
    <span className={`relative ${small ? "w-5 h-5" : "w-7 h-7"} shrink-0 rounded-md bg-white border border-gray-100 overflow-hidden`}>
      <CategoryImage src={src || "/placeholder-category.svg"} alt={name} title={name} fill sizes="28px" className="object-contain p-0.5" />
    </span>
  );
}

export default function HeroCategorySidebar({
  categories,
  tree = [],
}: {
  categories: SidebarCategory[];
  tree?: CategoryTreeNode[];
}) {
  const header = (
    <div className="flex items-center gap-2 px-4 py-2.5 bg-[#0B3366] text-white rounded-t-xl">
      <LayoutGrid className="w-4 h-4" />
      <span className="text-sm font-bold tracking-wide uppercase">Categories</span>
    </div>
  );
  const footer = (
    <Link
      href="/category"
      prefetch={false}
      className="block px-4 py-2.5 text-sm font-semibold text-[#C24500] border-t border-gray-100 hover:bg-orange-50 rounded-b-xl"
    >
      View all categories →
    </Link>
  );

  // Two-level menu: main categories, sub-categories open to the right on hover.
  if (tree.length > 0) {
    return (
      <aside aria-label="Shop by category" className={asideClass}>
        {header}
        <ul className="flex-1 min-h-0 overflow-y-auto no-scrollbar py-0.5">
          {tree.map((main) => (
            <li key={main._id} className="group/main">
              <Link
                href={`/category/${main.slug}`}
                prefetch={false}
                className="flex items-center gap-2.5 px-3 py-[5px] text-[13px] text-gray-800 hover:bg-orange-50 hover:text-[#C24500] transition-colors"
              >
                <Thumb src={main.image} name={main.name} small />
                <span className="flex-1 truncate font-medium">{main.name}</span>
                <ChevronRight className="w-4 h-4 text-gray-300 group-hover/main:text-[#C24500]" />
              </Link>
              <div className="hidden group-hover/main:block absolute left-full top-0 ml-1 w-[min(640px,55vw)] h-full bg-white border border-gray-200 rounded-xl shadow-lg p-4 overflow-y-auto">
                <Link href={`/category/${main.slug}`} prefetch={false} className="block text-base font-bold text-[#0B3366] hover:text-[#C24500] mb-3">
                  {main.name} →
                </Link>
                <ul className="grid grid-cols-2 gap-x-4 gap-y-1">
                  {main.children.map((sub) => (
                    <li key={sub._id}>
                      <Link
                        href={`/category/${sub.slug}`}
                        prefetch={false}
                        className="flex items-center gap-2 px-2 py-1.5 rounded-md text-sm text-gray-700 hover:bg-orange-50 hover:text-[#C24500]"
                      >
                        <Thumb src={sub.image} name={sub.name} />
                        <span className="truncate">{sub.name}</span>
                        {sub.productCount ? <span className="ml-auto text-xs text-gray-400">{sub.productCount}</span> : null}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ul>
        {footer}
      </aside>
    );
  }

  const bySlug = new Map(categories.map((c) => [c.slug, c]));
  const list: SidebarCategory[] = [];
  for (const slug of PINNED_SLUGS) {
    const c = bySlug.get(slug);
    if (c) list.push(c);
  }
  for (const c of categories) {
    if (list.length >= MAX_ROWS) break;
    if (!list.includes(c)) list.push(c);
  }
  const rows = list.slice(0, MAX_ROWS);
  if (rows.length === 0) return null;

  return (
    <aside aria-label="Shop by category" className={`${asideClass} overflow-hidden`}>
      {header}
      <ul className="flex-1 overflow-y-auto no-scrollbar py-1">
        {rows.map((c) => (
          <li key={c._id || c.slug}>
            <Link
              href={`/category/${c.slug}`}
              prefetch={false}
              className="group flex items-center gap-3 px-3 py-1.5 text-sm text-gray-800 hover:bg-orange-50 hover:text-[#C24500] transition-colors"
            >
              <Thumb src={c.image} name={c.name} />
              <span className="flex-1 truncate font-medium">{c.name}</span>
              <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-[#C24500]" />
            </Link>
          </li>
        ))}
      </ul>
      {footer}
    </aside>
  );
}
