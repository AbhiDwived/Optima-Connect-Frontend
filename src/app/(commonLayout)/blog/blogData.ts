export interface StaticBlogPost {
  _id: string;
  title: string;
  slug: string;
  category: string;
  author: string;
  excerpt: string;
  content: string;
  featuredImage: string;
  tags: string[];
  views: number;
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
  faqList?: Array<{ question: string; answer: string }>;
}

/**
 * All blog posts are now dynamically managed in MongoDB via the `/blog` API.
 */
export const STATIC_BLOG_POSTS: StaticBlogPost[] = [];
