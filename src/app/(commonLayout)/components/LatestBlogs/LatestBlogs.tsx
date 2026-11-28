import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BookText, Calendar } from "lucide-react";
import { formatDate as formatDateDMY } from "@/lib/utils/date";
import { getBlogAltText, getBlogImageTitle } from "@/lib/utils/seoImageHelper";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";

interface BlogPost {
  _id: string;
  title: string;
  slug: string;
  category: string;
  author?: string;
  excerpt?: string;
  featuredImage?: string;
  publishedAt?: string;
  createdAt: string;
}

const API_BASE_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;

const formatDate = (value?: string) => formatDateDMY(value, "");

async function getLatestBlogs(limit = 4): Promise<BlogPost[]> {
  try {
    if (API_BASE_URL) {
      const res = await fetch(
        `${API_BASE_URL}/blog/published?compact=true&page=1&limit=${limit}`,
        { next: { revalidate: 60 } }
      );
      if (res.ok) {
        const json = await res.json();
        const list: BlogPost[] = Array.isArray(json.data) ? json.data : [];
        return list
          .sort((a, b) => {
            const timeA = new Date(a.publishedAt || a.createdAt || 0).getTime();
            const timeB = new Date(b.publishedAt || b.createdAt || 0).getTime();
            return timeB - timeA;
          })
          .slice(0, limit);
      }
    }
  } catch {
  }
  return [];
}

export default async function LatestBlogs({
  limit = 4,
  initialBlogs,
}: {
  limit?: number;
  initialBlogs?: BlogPost[];
}) {
  const blogs = (initialBlogs && initialBlogs.length > 0)
    ? initialBlogs.slice(0, limit)
    : await getLatestBlogs(limit);
  if (blogs.length === 0) return null;

  return (
    <section className="w-full py-1.5 sm:py-2.5 px-2 sm:px-4">
      <div className="flex items-center justify-between mb-3 sm:mb-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
            Buying Guides &amp; Insights
          </h2>
          <p className="text-xs sm:text-sm text-gray-700 mt-0.5">
            Expert comparison reviews, selection tips, and industrial guides
          </p>
        </div>
        <Link
          href="/blog"
          aria-label="View all blogs and guides"
          className="text-sm font-semibold text-gray-700 hover:text-accent-orange-dark border border-gray-300 rounded-md px-4 py-2.5 min-h-[48px] min-w-[100px] inline-flex items-center justify-center transition-colors gap-1"
        >
          View all <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
        {blogs.map((b) => (
          <Link
            key={b._id}
            href={`/blog/${b.slug}`}
            className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md hover:border-orange-200 transition-all duration-300 flex flex-col group"
          >
            <div className="relative w-full h-44 sm:h-48 aspect-[16/9] bg-slate-900 overflow-hidden">
              {b.featuredImage &&
              typeof b.featuredImage === "string" &&
              (b.featuredImage.startsWith("http") || b.featuredImage.startsWith("/")) ? (
                <Image
                  src={getOptimizedImageUrl(b.featuredImage, "600")}
                  alt={getBlogAltText(b, 'cover')}
                  title={getBlogImageTitle(b, 'cover')}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-500">
                  <BookText className="w-8 h-8" />
                </div>
              )}
              {b.category && (
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-accent-orange-dark text-[11px] font-bold shadow-xs z-10">
                  {b.category}
                </span>
              )}
            </div>

            <div className="p-4 sm:p-5 flex flex-col flex-1">
              <h3 className="font-bold text-slate-900 group-hover:text-[#0A3D62] transition-colors text-base line-clamp-2 mb-2 leading-snug">
                {b.title}
              </h3>
              {b.excerpt && (
                <p className="text-xs text-slate-700 line-clamp-2 mb-4 flex-1 leading-relaxed">
                  {b.excerpt}
                </p>
              )}
              <div className="flex items-center justify-between text-xs text-slate-700 pt-3 border-t border-slate-100 mt-auto">
                <span className="flex items-center gap-1.5" suppressHydrationWarning>
                  <Calendar className="w-3.5 h-3.5 text-[#C24500]" />
                  {formatDate(b.publishedAt || b.createdAt)}
                </span>
                <span className="text-[#B23800] font-bold group-hover:translate-x-1 transition-transform flex items-center gap-1">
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
