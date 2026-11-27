import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Calendar, BookText } from "lucide-react";
import { formatDate as formatDateDMY } from "@/lib/utils/date";
import { getBlogAltText, getBlogImageTitle } from "@/lib/utils/seoImageHelper";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";

const API_BASE_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;

const formatDate = (value?: string) => formatDateDMY(value, "");

interface BlogPost {
  _id: string;
  title: string;
  slug: string;
  category: string;
  author: string;
  excerpt?: string;
  content: string;
  featuredImage?: string;
  tags: string[];
  views: number;
  publishedAt?: string;
  createdAt: string;
}

interface RelatedBlogsSectionProps {
  currentSlug: string;
}

async function getRelatedBlogs(currentSlug: string): Promise<BlogPost[]> {
  try {
    if (API_BASE_URL) {
      const res = await fetch(`${API_BASE_URL}/blog/published?compact=true&page=1&limit=6`, { next: { revalidate: 3600 } });
      if (res.ok) {
        const data = await res.json();
        const list: BlogPost[] = Array.isArray(data.data) ? data.data : [];
        return list.filter((b) => b.slug !== currentSlug).slice(0, 3);
      }
    }
  } catch (error) {
    console.error("Error fetching related blogs:", error);
  }
  return [];
}

// Async Server Component: fetches related guides independently of the
// article body, so it can stream in behind a <Suspense> boundary below the
// main article without blocking the featured/LCP image in page.tsx.
export default async function RelatedBlogsSection({ currentSlug }: RelatedBlogsSectionProps) {
  const relatedBlogs = await getRelatedBlogs(currentSlug);

  if (relatedBlogs.length === 0) return null;

  return (
    <section className="my-16 pt-10 border-t border-slate-200">
      <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-200">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold text-[#0A3D62]">
            Related Buying Guides & Articles
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Stay updated with our latest industrial equipment reviews and maintenance tips
          </p>
        </div>
        <Link
          href="/blog"
          className="text-xs sm:text-sm font-semibold text-accent-orange-dark hover:text-orange-800 flex items-center gap-1 transition"
        >
          View All <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {relatedBlogs.map((b) => (
          <Link
            key={b._id}
            href={`/blog/${b.slug}`}
            className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md hover:border-orange-200 transition group flex flex-col"
          >
            <div className="relative w-full h-48 bg-slate-900 overflow-hidden">
              {b.featuredImage ? (
                <Image
                  src={getOptimizedImageUrl(b.featuredImage, "600")}
                  alt={getBlogAltText(b, 'cover')}
                  title={getBlogImageTitle(b, 'cover')}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-600">
                  <BookText className="w-8 h-8" />
                </div>
              )}
              {b.category && (
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-accent-orange-dark text-[11px] font-bold shadow-sm z-10">
                  {b.category}
                </span>
              )}
            </div>
            <div className="p-5 flex flex-col flex-1">
              <h4 className="font-bold text-slate-900 group-hover:text-[#0A3D62] transition-colors line-clamp-2 text-base mb-2">
                {b.title}
              </h4>
              {b.excerpt && (
                <p className="text-xs text-slate-500 line-clamp-3 mb-4 flex-1">
                  {b.excerpt}
                </p>
              )}
              <div className="flex items-center justify-between text-xs text-slate-400 pt-3 border-t border-slate-100 mt-auto">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#ff6600]" />
                  {formatDate(b.publishedAt || b.createdAt)}
                </span>
                <span className="text-accent-orange-dark font-semibold group-hover:translate-x-1 transition-transform flex items-center gap-1">
                  Read Guide →
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
