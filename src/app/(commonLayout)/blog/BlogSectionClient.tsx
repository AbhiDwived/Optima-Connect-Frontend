"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { BookText, Calendar, ChevronLeft, ChevronRight, Search, User, ArrowRight, RefreshCw } from "lucide-react";
import { formatDate as formatDateDMY } from "@/lib/utils/date";
import { getBlogAltText, getBlogImageTitle } from "@/lib/utils/seoImageHelper";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";

export interface BlogPost {
  _id: string;
  title: string;
  slug: string;
  category: string;
  author: string;
  excerpt?: string;
  featuredImage?: string;
  views: number;
  publishedAt?: string;
  createdAt: string;
}

const POSTS_PER_PAGE = 36;

const formatDate = (value?: string) => formatDateDMY(value, "");

const blogFeaturedImageValid = (url?: string) =>
  !!url &&
  typeof url === "string" &&
  !url.includes("example.com") &&
  (url.startsWith("http") || url.startsWith("/"));

const isHostedOrInternal = (url?: string) => {
  if (!url) return false;
  return (
    url.startsWith("/") ||
    url.includes("cloudfront.net") ||
    url.includes("industryguru.s3") ||
    url.includes("amazonaws.com")
  );
};

export default function BlogSectionClient({ initialBlogs = [] }: { initialBlogs?: BlogPost[] }) {
  const [blogsList, setBlogsList] = useState<BlogPost[]>(() =>
    Array.isArray(initialBlogs) ? initialBlogs : []
  );
  const [isLoadingFallback, setIsLoadingFallback] = useState(false);

  useEffect(() => {
    if (Array.isArray(initialBlogs) && initialBlogs.length > 0) {
      setBlogsList(initialBlogs);
    }
  }, [initialBlogs]);

  // Client-side fallback: If initialBlogs was empty (e.g. transient SSR timeout), attempt client fetch
  useEffect(() => {
    if (!initialBlogs || (Array.isArray(initialBlogs) && initialBlogs.length === 0)) {
      let isMounted = true;
      setIsLoadingFallback(true);
      fetch("/api/blog?status=published")
        .then((res) => res.json())
        .then((data) => {
          if (isMounted && data?.success && Array.isArray(data.data) && data.data.length > 0) {
            setBlogsList(data.data);
          }
        })
        .catch((err) => {
          console.warn("Client fallback blog fetch warning:", err);
        })
        .finally(() => {
          if (isMounted) setIsLoadingFallback(false);
        });
      return () => {
        isMounted = false;
      };
    }
  }, [initialBlogs]);

  const blogs = useMemo(() => {
    const list = Array.isArray(blogsList) ? blogsList : [];
    return [...list].sort((a, b) => {
      const timeA = new Date(a?.publishedAt || a?.createdAt || 0).getTime();
      const timeB = new Date(b?.publishedAt || b?.createdAt || 0).getTime();
      return (isNaN(timeB) ? 0 : timeB) - (isNaN(timeA) ? 0 : timeA);
    });
  }, [blogsList]);

  const [activeCategory, setActiveCategory] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const hero = blogs[0];

  const categories = useMemo(() => {
    const counts: Record<string, number> = {};
    blogs.forEach((b) => {
      if (!b?.category) return;
      counts[b.category] = (counts[b.category] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [blogs]);

  const filteredBlogs = useMemo(() => {
    const term = (search || "").trim().toLowerCase();
    return blogs.filter((b) => {
      if (!b) return false;
      const matchesCategory = !activeCategory || b.category === activeCategory;
      const matchesSearch =
        !term ||
        (b.title && b.title.toLowerCase().includes(term)) ||
        (b.excerpt && b.excerpt.toLowerCase().includes(term)) ||
        (b.category && b.category.toLowerCase().includes(term));
      return matchesCategory && matchesSearch;
    });
  }, [blogs, activeCategory, search]);

  const totalPages = Math.max(1, Math.ceil(filteredBlogs.length / POSTS_PER_PAGE));
  const paginatedBlogs = filteredBlogs.slice((page - 1) * POSTS_PER_PAGE, page * POSTS_PER_PAGE);

  const changeFilter = (fn: () => void) => {
    fn();
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b">
        <div className="w-full px-4 sm:px-8 lg:px-12 pt-5 pb-10">
          <nav aria-label="Breadcrumb" className="text-xs sm:text-sm text-gray-500 mb-4 text-left">
            <Link href="/" className="hover:text-accent-orange-dark transition-colors">
              Home
            </Link>
            <span className="mx-2 text-gray-400">/</span>
            <span className="text-gray-900 font-medium">Blog</span>
          </nav>

          <div className="text-center max-w-3xl mx-auto">
            <h1 className="text-3xl sm:text-4xl font-bold text-[#0A3D62] mb-2">Blogs</h1>
            <p className="text-gray-500 mb-6 text-sm sm:text-base">Get inspired with our collection of articles, tips, and ideas</p>
            <form
              onSubmit={(e) => e.preventDefault()}
              className="flex max-w-xl mx-auto shadow-sm rounded-lg overflow-hidden border border-gray-200 bg-white focus-within:border-accent-orange-dark focus-within:ring-1 focus-within:ring-accent-orange-dark transition-all"
            >
              <input
                type="text"
                value={search}
                onChange={(e) => changeFilter(() => setSearch(e.target.value))}
                placeholder="Search by title..."
                className="flex-1 px-4 py-3 outline-none text-sm text-gray-800 placeholder:text-gray-400"
              />
              <button
                type="submit"
                className="px-6 bg-accent-orange-dark hover:bg-orange-800 text-white text-sm font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Search className="w-4 h-4" /> Search
              </button>
            </form>
          </div>
        </div>
      </div>

      <div className="w-full px-4 sm:px-8 lg:px-12 py-10">
        {blogs.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-lg border">
            {isLoadingFallback ? (
              <div className="flex flex-col items-center justify-center gap-3">
                <RefreshCw className="w-8 h-8 text-accent-orange-dark animate-spin" />
                <p className="text-gray-500 text-sm">Loading blog articles...</p>
              </div>
            ) : (
              <>
                <BookText className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No blog posts published yet. Check back soon!</p>
              </>
            )}
          </div>
        ) : (
          <>
            {hero && (
              <Link
                href={`/blog/${hero.slug}`}
                className="flex flex-col md:flex-row bg-white rounded-xl border shadow-sm overflow-hidden mb-10 hover:shadow-md transition-shadow group"
              >
                <div className="relative w-full md:w-1/2 h-[220px] sm:h-[300px] md:h-auto md:min-h-[360px] lg:min-h-[400px] bg-gray-900 overflow-hidden shrink-0">
                  {blogFeaturedImageValid(hero.featuredImage) ? (
                    <Image
                      src={getOptimizedImageUrl(hero.featuredImage, '1000')}
                      alt={getBlogAltText(hero, 'cover')}
                      title={getBlogImageTitle(hero, 'cover')}
                      fill
                      priority
                      quality={65}
                      unoptimized={!isHostedOrInternal(hero.featuredImage)}
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="flex items-center justify-center w-full h-full min-h-[260px] text-gray-300">
                      <BookText className="w-12 h-12" />
                    </div>
                  )}
                </div>

                <div className="flex-1 p-6 md:p-8 flex flex-col justify-center">
                  {hero.category && (
                    <span className="inline-block w-fit px-3 py-1 rounded-full bg-[#0A3D62] text-white text-xs font-semibold mb-3">
                      {hero.category}
                    </span>
                  )}
                  <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 mb-3 group-hover:text-[#0A3D62] transition-colors leading-snug">
                    {hero.title}
                  </h2>
                  {hero.excerpt && (
                    <p className="text-gray-600 text-sm sm:text-base mb-5 line-clamp-4 leading-relaxed">
                      {hero.excerpt}
                    </p>
                  )}
                  <div className="flex items-center gap-4 text-xs text-gray-500 mt-auto pt-2">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-accent-orange-dark" /> {formatDate(hero.publishedAt || hero.createdAt)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5" /> By {hero.author || "Optima Connect Team"}
                    </span>
                  </div>
                </div>
              </Link>
            )}

            {categories.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-8">
                <button
                  onClick={() => changeFilter(() => setActiveCategory(""))}
                  className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                    !activeCategory ? "bg-[#0A3D62] text-white" : "bg-white border text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  All ({blogs.length})
                </button>
                {categories.map(([cat, count]) => (
                  <button
                    key={cat}
                    onClick={() => changeFilter(() => setActiveCategory(cat))}
                    className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                      activeCategory === cat ? "bg-[#0A3D62] text-white" : "bg-white border text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    {cat} ({count})
                  </button>
                ))}
              </div>
            )}

            {paginatedBlogs.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
                <p className="text-gray-500">No posts match your search.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {paginatedBlogs.map((blog) => (
                  <Link
                    key={blog._id}
                    href={`/blog/${blog.slug}`}
                    className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-lg hover:-translate-y-1 hover:border-orange-200 transition-all duration-300 flex flex-col group"
                  >
                    <div className="relative w-full h-52 sm:h-56 bg-slate-900 overflow-hidden">
                      {blogFeaturedImageValid(blog.featuredImage) ? (
                        <Image
                          src={getOptimizedImageUrl(blog.featuredImage, '600')}
                          alt={getBlogAltText(blog, 'cover')}
                          title={getBlogImageTitle(blog, 'cover')}
                          fill
                          unoptimized={!isHostedOrInternal(blog.featuredImage)}
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                          className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="flex items-center justify-center w-full h-full text-slate-400">
                          <BookText className="w-8 h-8" />
                        </div>
                      )}
                      {blog.category && (
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-accent-orange-dark text-[11px] font-bold shadow-sm z-10">
                          {blog.category}
                        </span>
                      )}
                    </div>
                    <div className="p-5 flex flex-col flex-1">
                      <h3 className="font-bold text-slate-900 group-hover:text-[#0A3D62] transition-colors mb-2 line-clamp-2 leading-snug">
                        {blog.title}
                      </h3>
                      {blog.excerpt && (
                        <p className="text-xs sm:text-sm text-slate-500 mb-4 line-clamp-3 flex-1 leading-relaxed">
                          {blog.excerpt}
                        </p>
                      )}
                      <div className="flex items-center justify-between text-xs text-slate-400 pt-3 border-t border-slate-100 mt-auto">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#ff6600]" /> {formatDate(blog.publishedAt || blog.createdAt)}
                        </span>
                        <span className="flex items-center gap-1 text-accent-orange-dark font-semibold group-hover:translate-x-1 transition-transform">
                          Read More <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {filteredBlogs.length > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-10">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="flex items-center gap-1 px-3 py-2 rounded-lg border text-sm font-medium text-gray-600 hover:bg-white disabled:opacity-40 disabled:hover:bg-transparent"
                  >
                    <ChevronLeft className="w-4 h-4" /> Previous
                  </button>
                  {Array.from({ length: totalPages }).map((_, i) => {
                    const pageNum = i + 1;
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setPage(pageNum)}
                        className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                          page === pageNum ? "bg-accent-orange-dark text-white" : "text-gray-600 hover:bg-white border"
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="flex items-center gap-1 px-3 py-2 rounded-lg border text-sm font-medium text-gray-600 hover:bg-white disabled:opacity-40 disabled:hover:bg-transparent"
                  >
                    Next <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-sm text-gray-500">
                  Showing {(page - 1) * POSTS_PER_PAGE + 1} to {Math.min(page * POSTS_PER_PAGE, filteredBlogs.length)} of{" "}
                  {filteredBlogs.length} blogs
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
