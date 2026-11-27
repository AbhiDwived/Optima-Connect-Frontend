import Link from "next/link";
import { ChevronRight, LayoutGrid } from "lucide-react";
import CategoryImage from "./CategoryImage";

interface SidebarCategory {
  _id: string;
  name: string;
  slug: string;
  image?: string;
}

// Categories pinned to the top of the homepage sidebar, in this order. Any other
// categories fill the remaining rows by the order they arrive in (featured / product count).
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

export default function HeroCategorySidebar({ categories }: { categories: SidebarCategory[] }) {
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
    <aside
      aria-label="Shop by category"
      className="hidden lg:flex flex-col w-64 xl:w-72 shrink-0 h-[clamp(281px,14.73vw_+_167.87px,380px)] min-[1440px]:h-[clamp(380px,20.83vw_+_80px,480px)] bg-white border border-gray-200 rounded-xl shadow-xs overflow-hidden"
    >
      <div className="flex items-center gap-2 px-4 py-2.5 bg-[#0B3366] text-white">
        <LayoutGrid className="w-4 h-4" />
        <span className="text-sm font-bold tracking-wide uppercase">Categories</span>
      </div>
      <ul className="flex-1 overflow-y-auto no-scrollbar py-1">
        {rows.map((c) => (
          <li key={c._id || c.slug}>
            <Link
              href={`/category/${c.slug}`}
              prefetch={false}
              className="group flex items-center gap-3 px-3 py-1.5 text-sm text-gray-800 hover:bg-orange-50 hover:text-[#C24500] transition-colors"
            >
              <span className="relative w-7 h-7 shrink-0 rounded-md bg-white border border-gray-100 overflow-hidden">
                <CategoryImage
                  src={c.image || "/placeholder-category.svg"}
                  alt={c.name}
                  title={c.name}
                  fill
                  sizes="28px"
                  className="object-contain p-0.5"
                />
              </span>
              <span className="flex-1 truncate font-medium">{c.name}</span>
              <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-[#C24500]" />
            </Link>
          </li>
        ))}
      </ul>
      <Link
        href="/category"
        prefetch={false}
        className="block px-4 py-2.5 text-sm font-semibold text-[#C24500] border-t border-gray-100 hover:bg-orange-50"
      >
        View all categories →
      </Link>
    </aside>
  );
}
