import type { Metadata } from "next";
import "./blog.css";
import BlogSectionClient from "./BlogSectionClient";
import BreadcrumbSchema from "@/app/components/seo/BreadcrumbSchema";
import WebPageSchema from "@/app/components/seo/WebPageSchema";
import JsonLd from "@/app/components/seo/JsonLd";
import { SITE_URL, SITE_NAME, SITE_LOGO } from "@/app/components/seo/seoConstants";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";

const API_BASE_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;

export const metadata: Metadata = {
  title: "Industrial Insights, Buying Guides & Tool Reviews",
  description:
    "Read expert buying guides, tool comparisons, MRO maintenance tips & industrial machinery reviews on Optima Connect's official engineering & tools blog.",
  keywords: [
    "industrial buying guides",
    "power tools review India",
    "industrial equipment blog",
    "tool maintenance tips",
    "B2B procurement guides",
    "Optima Connect blog",
  ],
  alternates: {
    canonical: "/blog",
  },
  openGraph: {
    title: "Industrial Insights, Buying Guides & Tool Reviews | Optima Connect",
    description:
      "Read expert buying guides, tool comparisons, MRO maintenance tips & industrial machinery reviews on Optima Connect's official engineering & tools blog.",
    url: `${SITE_URL}/blog`,
    type: "website",
    images: [
      {
        url: "https://www.optimaconnect.in/logo1.png",
        width: 800,
        height: 800,
        alt: "Optima Connect Blog",
      },
    ],
  },
};

async function getBlogs() {
  try {
    if (API_BASE_URL) {
      const res = await fetch(`${API_BASE_URL}/blog/published?compact=true&page=1&limit=36`, { next: { revalidate: 60 } });
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data?.blogs)
          ? data.blogs
          : Array.isArray(data)
          ? data
          : [];
        return list.sort((a: any, b: any) => {
          const timeA = new Date(a?.publishedAt || a?.createdAt || 0).getTime();
          const timeB = new Date(b?.publishedAt || b?.createdAt || 0).getTime();
          return (isNaN(timeB) ? 0 : timeB) - (isNaN(timeA) ? 0 : timeA);
        });
      }
    }
  } catch (error) {
    console.error("Error fetching blogs:", error);
  }
  return [];
}

export default async function BlogPage() {
  const blogs = await getBlogs();

  return (
    <>
      <BreadcrumbSchema
        crumbs={[
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
        ]}
      />
      <WebPageSchema
        path="/blog"
        name="Blog – Optima Connect | Industrial Insights & Procurement Guides"
        description="Read the latest articles, buying guides, and industrial market insights on Optima Connect."
        dateModified={new Date().toISOString().slice(0, 10)}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Blog",
          name: "Optima Connect Blog",
          description: "Read the latest articles, buying guides, and industrial market insights on Optima Connect.",
          url: `${SITE_URL}/blog`,
          publisher: {
            "@type": "Organization",
            name: SITE_NAME,
            logo: { "@type": "ImageObject", url: SITE_LOGO },
          },
        }}
      />
      <BlogSectionClient initialBlogs={blogs} />
    </>
  );
}
