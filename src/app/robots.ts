import type { MetadataRoute } from "next";
import { SITE_URL } from "./lib/sitemapUtils";

export default function robots(): MetadataRoute.Robots {
  // Search indexing is OFF until ALLOW_INDEXING=true is set in .env (then rebuild).
  if (process.env.ALLOW_INDEXING !== "true") {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }

  const commonPublicAllow = [
    "/",
    "/blog",
    "/blog/",
    "/products",
    "/product/",
    "/category",
    "/category/",
    "/brand",
    "/brand/",
    "/about",
    "/contact",
    "/faq",
    "/bulk-order",
    "/industrial-tools-supplier-delhi-ncr-ghaziabad",
    "/privacy-policy",
    "/terms-of-use",
    "/llms.txt",
    "/llms-full.txt",
    "/.well-known/security.txt",
  ];

  const commonDisallow = [
    // Admin & internal application areas
    "/admin/",
    "/seller/",
    "/dashboard/",
    "/api/",

    // Cloudflare internal paths & scraper artifacts (Fix 3c)
    "/cdn-cgi/",

    // Authentication
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
    "/verify-otp",

    // User-specific pages
    "/profile",
    "/account",
    "/settings",
    "/order-history",
    "/my-inquiries",

    // Transaction / order utility pages
    "/cart",
    "/checkout",
    "/payment/",
    "/invoice/",
    "/track/",
    "/return/",

    // Non-SEO utility pages
    "/wishlist",
    "/compare",
    "/search",
    "/analytics",
    "/unauthorized",

    // Crawl efficiency: block parameter crawl waste (filters, sorts, faceted combinations)
    "/*?*sort=",
    "/*?*filter=",
    "/*?*minPrice=",
    "/*?*maxPrice=",
    "/*?*rating=",
    "/*?*inStock=",
    "/*?*view=",
  ];

  return {
    rules: [
      // Standard search engine crawlers & general bots
      {
        userAgent: "*",
        allow: commonPublicAllow,
        disallow: commonDisallow,
      },

      // AI Live Search & Answer Engines - Explicitly allowed to index and cite live content
      {
        userAgent: [
          "Google-Extended",   // Gemini / Google AI Overviews
          "OAI-SearchBot",     // ChatGPT Search live answers & citations
          "ChatGPT-User",      // ChatGPT live user browsing requests
          "PerplexityBot",     // Perplexity AI live search engine
          "Applebot-Extended", // Apple Intelligence web citations
          "ClaudeBot",         // Anthropic Claude search & citations
          "Claude-Web",        // Anthropic Claude live web retrieval
          "cohere-ai",         // Cohere enterprise search
        ],
        allow: commonPublicAllow,
        disallow: commonDisallow,
      },

      // Pure Training-Only & Aggressive Bulk Scrapers - Blocked from bulk model pre-training ingestion
      {
        userAgent: ["CCBot", "Bytespider"],
        disallow: ["/"],
      },
    ],

    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}