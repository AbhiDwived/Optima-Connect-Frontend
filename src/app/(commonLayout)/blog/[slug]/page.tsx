import { notFound } from "next/navigation";
import { Suspense, cache } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Calendar, Clock, Eye, Tag } from "lucide-react";
import ArticleSchema from "../../../components/seo/ArticleSchema";
import BreadcrumbSchema from "../../../components/seo/BreadcrumbSchema";
import PersonSchema from "../../../components/seo/PersonSchema";
import FaqSchema from "../../../components/seo/FaqSchema";
import HowToSchema from "../../../components/seo/HowToSchema";
import SpeakableSchema from "../../../components/seo/SpeakableSchema";
import VideoObjectSchema, {
  parseYouTubeVideoId,
  buildYouTubeEmbedUrl,
  buildYouTubeThumbnailUrl,
  safeIsoDate,
} from "../../../components/seo/VideoObjectSchema";
import { BLOG_HOW_TO_GUIDES } from "@/lib/seo/blogHowToGuides";
import { Metadata } from "next";
import { formatDate as formatDateDMY } from "@/lib/utils/date";
import { SITE_URL } from "@/app/lib/sitemapUtils";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";
import { getBlogAltText, getBlogImageTitle } from "@/lib/utils/seoImageHelper";
import ReadingProgressBar from "./BlogPostClientEnhancements";
import RelatedProductsSection from "./RelatedProductsSection";
import RelatedBlogsSection from "./RelatedBlogsSection";
import { sanitizeHtml } from "@/lib/utils/sanitizeHtml";
import "../blog.css";

function demoteEmbeddedH1s(html: string): string {
  if (!html) return html;
  return html
    .replace(/<h1(\s[^>]*)?>/gi, "<h2$1>")
    .replace(/<\/h1>/gi, "</h2>");
}

function normalizeTableOfContentsHeading(html: string): string {
  if (!html) return html;
  return html.replace(
    /(<div\b[^>]*class=["'][^"']*\bmce-toc\b[^"']*["'][^>]*>\s*)<h3(\s[^>]*)?>([\s\S]*?)<\/h3>/i,
    "$1<h2$2>$3</h2>"
  );
}

function optimizeEmbeddedImages(html: string, fallbackTitle?: string): string {
  if (!html) return html;
  return html.replace(/<img\b([^>]*?)\bsrc=["']([^"']+)["']([^>]*?)>/gi, (match, before, src, after) => {
    let rest = `${before} ${after}`.replace(/\s+/g, " ").trim();
    const safeTitle = (fallbackTitle || "Industrial Equipment Guide").replace(/[<>"'&]/g, "").trim();
    if (!/\balt=["'][^"']+["']/i.test(rest)) {
      rest += ` alt="${safeTitle} - Optima Connect"`;
    }
    if (!/\btitle=["'][^"']+["']/i.test(rest)) {
      rest += ` title="${safeTitle} - Optima Connect"`;
    }
    if (src.startsWith("http://") || src.startsWith("https://")) {
      const cdnSrc = getOptimizedImageUrl(src, "1000") || src;
      const encoded = encodeURIComponent(cdnSrc);
      const optimizedSrc = `/_next/image?url=${encoded}&w=1200&q=75`;
      const srcSet = `/_next/image?url=${encoded}&w=640&q=75 640w, /_next/image?url=${encoded}&w=828&q=75 828w, /_next/image?url=${encoded}&w=1200&q=75 1200w`;
      const sizes = "(max-width: 768px) 100vw, 800px";
      if (!/\bloading=/i.test(rest)) rest += ' loading="lazy"';
      if (!/\bdecoding=/i.test(rest)) rest += ' decoding="async"';
      if (!/\bsizes=/i.test(rest)) rest += ` sizes="${sizes}"`;
      if (!/\bsrcset=/i.test(rest)) rest += ` srcset="${srcSet}"`;
      return `<img src="${optimizedSrc}" ${rest}>`;
    }
    if (!/\bloading=/i.test(match)) {
      return match.replace(/<img/i, '<img loading="lazy" decoding="async"');
    }
    return match;
  });
}

function enhanceBlogContentHtml(html: string, blogTitle?: string): string {
  if (!html) return html;
  let processed = demoteEmbeddedH1s(html);
  processed = normalizeTableOfContentsHeading(processed);
  processed = optimizeEmbeddedImages(processed, blogTitle);

  processed = processed.replace(
    /<table\b[^>]*>\s*<tbody>\s*<tr>\s*<td>\s*(<p>[\s\S]*?<\/p>)\s*<\/td>\s*<\/tr>\s*<\/tbody>\s*<\/table>/gi,
    '<div class="blog-callout-card">$1</div>'
  );

  processed = processed.replace(
    /(<table\b[^>]*>[\s\S]*?<\/table>)/gi,
    '<div class="blog-table-container">$1</div>'
  );

  // Normalize relative internal links (e.g. "../../category/..." to "/category/...")
  processed = processed.replace(/href=["'](?:\.\.\/)+([^"']*)["']/gi, 'href="/$1"');

  return processed;
}

function getReadingTime(html: string): number {
  if (!html) return 3;
  const clean = html.replace(/<[^>]*>/g, "").trim();
  const words = clean.split(/\s+/).length;
  return Math.max(1, Math.ceil(words / 220));
}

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
  updatedAt?: string;
  faqList?: Array<{ question: string; answer: string }>;
}

const formatDate = (value?: string) => formatDateDMY(value, "");

export const revalidate = 86400;
export const dynamicParams = true;

const API_BASE_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;

export async function generateStaticParams() {
  try {
    if (API_BASE_URL) {
      const res = await fetch(`${API_BASE_URL}/blog/published?compact=true&page=1&limit=50`, {
        next: { revalidate: 86400 },
      });
      if (res.ok) {
        const json = await res.json();
        const list = Array.isArray(json.data) ? json.data : [];
        return list.filter((p: any) => p.slug).map((p: any) => ({ slug: p.slug }));
      }
    }
  } catch {
    // fallback
  }
  return [];
}

const getPost = cache(async (slug: string): Promise<BlogPost | null> => {
  try {
    if (API_BASE_URL) {
      const res = await fetch(`${API_BASE_URL}/blog/${encodeURIComponent(slug)}`, {
        next: { revalidate: 86400, tags: [`blog-${slug}`] },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.data) return data.data;
      }
    }
  } catch (error) {
    console.error("Error fetching blog post:", error);
  }

  return null;
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);

  if (!post) {
    notFound();
  }

  // Keep SEO tags within the lengths Google renders: titles truncate ~60 chars, descriptions ~160.
  // The full title/excerpt still render in the page H1 and body; only the meta tags are trimmed.
  const truncate = (text: string, max: number) => {
    const clean = text.replace(/\s+/g, " ").trim();
    if (clean.length <= max) return clean;
    const cut = clean.slice(0, max);
    const lastSpace = cut.lastIndexOf(" ");
    return (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd() + "…";
  };

  const metaTitle = truncate(post.title, 60);
  const rawDescription = post.excerpt || post.content?.replace(/<[^>]*>/g, "") || "";
  const description = truncate(rawDescription, 155);
  const canonicalUrl = `${SITE_URL}/blog/${post.slug}`;

  return {
    title: metaTitle,
    description,
    keywords: post.tags?.join(", ") || "",
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: metaTitle,
      description,
      url: canonicalUrl,
      images: post.featuredImage ? [{ url: post.featuredImage }] : [],
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPost(slug);

  if (!post) {
    notFound();
  }

  const readingTime = getReadingTime(post.content);
  const ytVideoId = parseYouTubeVideoId(post.content);

  return (
    <div className="min-h-screen bg-[#fcfdfd]">
      {post.featuredImage && (
        <link
          rel="preload"
          as="image"
          href={getOptimizedImageUrl(post.featuredImage, "1000")}
          fetchPriority="high"
        />
      )}
      <ArticleSchema
        post={{
          title: post.title,
          slug: post.slug,
          excerpt: post.excerpt,
          featuredImage: post.featuredImage,
          author: post.author,
          publishedAt: post.publishedAt,
          createdAt: post.createdAt,
          updatedAt: post.updatedAt || post.publishedAt || post.createdAt,
        }}
      />
      {post.faqList && post.faqList.length > 0 && (
        <FaqSchema faqs={post.faqList} />
      )}
      {BLOG_HOW_TO_GUIDES[post.slug] && (
        <HowToSchema
          name={BLOG_HOW_TO_GUIDES[post.slug].name}
          description={BLOG_HOW_TO_GUIDES[post.slug].description}
          steps={BLOG_HOW_TO_GUIDES[post.slug].steps}
        />
      )}
      {ytVideoId && (
        <VideoObjectSchema
          video={{
            name: `${post.title} - Video Guide`,
            description: post.excerpt || post.title,
            thumbnailUrl: post.featuredImage || buildYouTubeThumbnailUrl(ytVideoId),
            uploadDate: safeIsoDate(post.publishedAt || post.createdAt),
            embedUrl: buildYouTubeEmbedUrl(ytVideoId),
            contentUrl: `https://www.youtube.com/watch?v=${ytVideoId}`,
          }}
        />
      )}
      <BreadcrumbSchema
        crumbs={[
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
          { name: post.title, path: `/blog/${post.slug}` },
        ]}
      />
      <SpeakableSchema
        path={`/blog/${post.slug}`}
        cssSelectors={["#blog-key-takeaways", ".blog-callout-card", "h1"]}
      />
      <PersonSchema
        person={{
          name: post.author || "Optima Connect Technical Team",
          jobTitle: "Industrial Tooling & Hardware Specialist",
          description: "Technical editor and tooling consultant at Optima Connect.",
          url: "https://www.optimaconnect.in/about",
        }}
      />

      <ReadingProgressBar />

      <article className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm text-gray-500 mb-4">
          <Link href="/blog" className="text-gray-500 hover:text-[#ff6600] inline-flex items-center gap-1.5 font-medium transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Blog
          </Link>
          <span className="text-gray-300">/</span>
          {post.category && (
            <>
              <span className="text-gray-600 font-medium">{post.category}</span>
              <span className="text-gray-300">/</span>
            </>
          )}
          <span className="text-gray-400 truncate max-w-[200px] sm:max-w-md">{post.title}</span>
        </nav>

        <header className="mb-5">
          {post.category && (
            <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-orange-50 text-accent-orange-dark text-xs font-bold uppercase tracking-wider mb-3 border border-orange-100">
              {post.category}
            </span>
          )}

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#0A3D62] tracking-tight leading-tight mb-4">
            {post.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs sm:text-sm text-slate-600 pb-4 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-[#0A3D62] text-white flex items-center justify-center font-bold text-xs shadow-sm">
                {post.author ? post.author.charAt(0).toUpperCase() : "I"}
              </div>
              <div>
                <span className="font-semibold text-slate-900 block leading-tight">{post.author || "Optima Connect Team"}</span>
              </div>
            </div>

            <span className="flex items-center gap-1.5 text-slate-500">
              <Calendar className="w-4 h-4 text-[#ff6600]" /> {formatDate(post.publishedAt || post.createdAt)}
            </span>

            <span className="flex items-center gap-1.5 text-slate-500">
              <Clock className="w-4 h-4 text-slate-400" /> {readingTime} min read
            </span>

            <span className="flex items-center gap-1.5 text-slate-500">
              <Eye className="w-4 h-4 text-slate-400" /> {post.views ?? 0} views
            </span>
          </div>

          <div id="blog-key-takeaways" className="my-4 p-4 sm:p-5 rounded-xl bg-gradient-to-r from-orange-50 to-amber-50/40 border-l-4 border-[#ff6600] shadow-xs">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-[#ff6600] text-sm sm:text-base font-bold">⚡</span>
              <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-900 m-0 p-0">
                Key Takeaways &amp; Quick Guide
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed m-0 font-medium">
              {post.excerpt || `Comprehensive buying guide for ${post.title}: In-depth technical specifications, operating principles, safety ratings, and price benchmarks across verified industrial brands in India.`}
            </p>
          </div>
        </header>

        {post.featuredImage && (
          <div className="relative w-full rounded-2xl overflow-hidden mb-6 shadow-sm border border-slate-200 bg-slate-900 flex items-center justify-center">
            <Image
              src={getOptimizedImageUrl(post.featuredImage, "1000")}
              alt={getBlogAltText(post, 'cover')}
              title={getBlogImageTitle(post, 'cover')}
              width={1200}
              height={630}
              priority
              fetchPriority="high"
              quality={65}
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 90vw, 1200px"
              className="w-full h-auto max-h-[580px] object-contain mx-auto block"
            />
          </div>
        )}

        <main className="w-full">
          <div
            className="blog-content w-full"
            dangerouslySetInnerHTML={{
              __html: sanitizeHtml(enhanceBlogContentHtml(post.content, post.title)),
            }}
          />

          {post.tags && post.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 mt-8 pt-4 border-t border-slate-200">
              <Tag className="w-4 h-4 text-slate-400" />
              <span className="text-xs font-semibold text-slate-500 mr-1">Tags:</span>
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* E-E-A-T Editorial Review, Author Credentials & Fact-Checking Disclaimer */}
          <section className="mt-8 p-5 sm:p-6 rounded-2xl bg-slate-50 border border-slate-200 shadow-xs" aria-label="Editorial Transparency &amp; Review">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pb-4 border-b border-slate-200">
              <div className="w-12 h-12 rounded-full bg-[#0A3D62] text-white flex items-center justify-center font-bold text-base shadow-sm shrink-0">
                {post.author ? post.author.charAt(0).toUpperCase() : "I"}
              </div>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900 m-0 p-0">
                    {post.author || "Optima Connect Technical Editorial Team"}
                  </h3>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                    ✓ Verified Technical Editor
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 mb-0 leading-normal">
                  Industrial Tooling &amp; Electrical Instrumentation Specialist. Technical consultant reviewing equipment benchmarks, calibration protocols, and plant safety standards across India.
                </p>
              </div>
            </div>

            <div className="pt-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-700">Standards &amp; Review:</span>
                <span>IEC 61010 electrical safety, BIS ISI quality norms, manufacturer technical datasheets.</span>
              </div>
              <Link href="/about" prefetch={false} className="text-[#ff6600] font-semibold hover:underline shrink-0">
                About Editorial Standards &rarr;
              </Link>
            </div>
          </section>
        </main>

        <Suspense fallback={<div className="my-12 h-64 w-full rounded-xl bg-slate-100 animate-pulse" />}>
          <RelatedProductsSection category={post.category} />
        </Suspense>

        <Suspense fallback={<div className="my-16 h-64 w-full rounded-2xl bg-slate-100 animate-pulse" />}>
          <RelatedBlogsSection currentSlug={post.slug} />
        </Suspense>
      </article>
    </div>
  );
}
