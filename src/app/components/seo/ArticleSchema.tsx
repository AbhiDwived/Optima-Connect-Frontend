import JsonLd from "./JsonLd";
import { SITE_URL, SITE_NAME, SITE_LOGO } from "./seoConstants";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";

export interface ArticleSchemaInput {
  title: string;
  slug: string;
  excerpt?: string;
  content?: string;
  featuredImage?: string;
  author: string;
  publishedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export default function ArticleSchema({ post }: { post: ArticleSchemaInput }) {
  const canonicalUrl = `${SITE_URL}/blog/${post.slug}`;

  const data = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    image: post.featuredImage ? [getOptimizedImageUrl(post.featuredImage, '1000') || post.featuredImage] : undefined,
    datePublished: post.publishedAt || post.createdAt,
    dateModified: post.updatedAt || post.publishedAt || post.createdAt,
    author: {
      "@type": "Person",
      name: post.author,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      logo: {
        "@type": "ImageObject",
        url: SITE_LOGO,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonicalUrl,
    },
  };

  return <JsonLd data={data} />;
}
