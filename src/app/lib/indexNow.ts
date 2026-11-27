import {
  SITE_URL,
  fetchCategories,
  fetchBrands,
  STATIC_PAGES,
  fetchProductsPage,
  fetchBlogPosts,
} from "./sitemapUtils";

export const INDEXNOW_KEY = "f83b1a29c4e74391abf4e7c102a83e09";
const DOMAIN = SITE_URL.includes("localhost") ? "https://www.optimaconnect.in" : SITE_URL;
export const INDEXNOW_HOST = new URL(DOMAIN).hostname;
export const INDEXNOW_KEY_LOCATION = `${DOMAIN}/${INDEXNOW_KEY}.txt`;

export interface IndexNowResponse {
  success: boolean;
  statusCode?: number;
  message?: string;
  count?: number;
  errors?: string[];
}

export async function submitToIndexNow(urls: string[]): Promise<IndexNowResponse> {
  if (process.env.ALLOW_INDEXING !== "true") {
    return { success: false, message: "Indexing disabled (ALLOW_INDEXING is not true)" };
  }
  if (!urls || urls.length === 0) {
    return { success: false, message: "No URLs provided" };
  }

  const cleanUrls = Array.from(
    new Set(
      urls
        .filter((u) => typeof u === "string" && u.trim().length > 0)
        .map((u) => (u.startsWith("http") ? u : `${SITE_URL}${u.startsWith("/") ? "" : "/"}${u}`))
    )
  );

  if (cleanUrls.length === 0) {
    return { success: false, message: "No valid URLs found after formatting" };
  }

  const batch = cleanUrls.slice(0, 10000);

  const payload = {
    host: INDEXNOW_HOST,
    key: INDEXNOW_KEY,
    keyLocation: INDEXNOW_KEY_LOCATION,
    urlList: batch,
  };

  const endpoints = [
    "https://api.indexnow.org/indexnow",
    "https://www.bing.com/indexnow",
  ];

  const results = await Promise.allSettled(
    endpoints.map(async (endpoint) => {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=utf-8",
        },
        body: JSON.stringify(payload),
      });

      if (res.status === 200 || res.status === 202 || res.status === 204) {
        return { endpoint, status: res.status, ok: true };
      }

      const text = await res.text().catch(() => "");
      throw new Error(`Endpoint ${endpoint} returned ${res.status}: ${text}`);
    })
  );

  const succeeded = results.filter((r) => r.status === "fulfilled");
  const failed = results.filter((r) => r.status === "rejected") as PromiseRejectedResult[];

  if (succeeded.length > 0) {
    return {
      success: true,
      count: batch.length,
      message: `Successfully submitted ${batch.length} URLs to IndexNow (${succeeded.length}/${endpoints.length} endpoints succeeded)`,
      errors: failed.map((f) => f.reason?.message || String(f.reason)),
    };
  }

  return {
    success: false,
    message: "Failed to submit URLs to IndexNow endpoints",
    errors: failed.map((f) => f.reason?.message || String(f.reason)),
  };
}

export async function submitAllSiteUrlsToIndexNow(): Promise<IndexNowResponse> {
  try {
    const urls: string[] = [];

    STATIC_PAGES.forEach((p) => urls.push(`${SITE_URL}${p.path}`));

    const categories = await fetchCategories();
    categories.forEach((c) => {
      if (c.slug) urls.push(`${SITE_URL}/category/${c.slug}`);
    });

    const brands = await fetchBrands();
    brands.forEach((b) => {
      if (b.slug) urls.push(`${SITE_URL}/brand/${b.slug}`);
    });

    const { products } = await fetchProductsPage(1, 5000);
    products.forEach((p) => {
      if (p.urlSlug || p._id) {
        urls.push(`${SITE_URL}/product/${p.urlSlug || p._id}`);
      }
    });

    const blogs = await fetchBlogPosts();
    blogs.forEach((b) => {
      if (b.slug) urls.push(`${SITE_URL}/blog/${b.slug}`);
    });

    return await submitToIndexNow(urls);
  } catch (err: any) {
    return {
      success: false,
      message: `Failed to compile site URLs: ${err?.message || err}`,
    };
  }
}
