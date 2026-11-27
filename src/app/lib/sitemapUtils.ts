import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";
import { INDEXED_CITY_SLUGS } from "@/app/(commonLayout)/locations/[citySlug]/hubData";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.optimaconnect.in").replace(/\/$/, "");
const API_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;

export const PRODUCTS_PER_SITEMAP = 5000;

export type ChangeFreq =
	| "always"
	| "hourly"
	| "daily"
	| "weekly"
	| "monthly"
	| "yearly"
	| "never";

export type SitemapImage = {
	loc: string;
	title?: string;
	caption?: string;
};

export type SitemapUrl = {
	loc: string;
	lastmod?: string;
	changefreq?: ChangeFreq;
	priority?: number;
	images?: SitemapImage[];
};

export const STATIC_PAGES: { path: string; changefreq: ChangeFreq; priority: number }[] = [
	{ path: "/", changefreq: "daily", priority: 1.0 },
	{ path: "/products", changefreq: "daily", priority: 0.9 },
	{ path: "/category", changefreq: "daily", priority: 0.8 },
	{ path: "/brand", changefreq: "daily", priority: 0.8 },
	{ path: "/bulk-order", changefreq: "daily", priority: 0.8 },
	{ path: "/industrial-tools-supplier-delhi-ncr-ghaziabad", changefreq: "weekly", priority: 0.8 },
	{ path: "/locations", changefreq: "weekly", priority: 0.8 },
	...INDEXED_CITY_SLUGS.map((slug) => ({
		path: `/locations/${slug}`,
		changefreq: "weekly" as const,
		priority: 0.8,
	})),
	{ path: "/blog", changefreq: "daily", priority: 0.7 },
	{ path: "/about", changefreq: "monthly", priority: 0.5 },
	{ path: "/contact", changefreq: "monthly", priority: 0.5 },
	{ path: "/faq", changefreq: "monthly", priority: 0.5 },
	{ path: "/privacy-policy", changefreq: "yearly", priority: 0.3 },
	{ path: "/terms-of-use", changefreq: "yearly", priority: 0.3 },
	{ path: "/return-policy", changefreq: "yearly", priority: 0.3 },
	{ path: "/shipping-policy", changefreq: "yearly", priority: 0.3 },
];

type Category = { name?: string; slug: string; image?: string; bannerImage?: string; status?: string; updatedAt?: string };
type Seller = { brand?: { name?: string; slug?: string; logo?: string; banner?: string; verified?: boolean }; updatedAt?: string };
type BrandItem = { name: string; slug: string; logo?: string; status?: string; updatedAt?: string };
type SitemapProduct = {
	urlSlug?: string;
	_id: string;
	name?: string;
	brand?: string;
	productImages?: string[];
	image?: string;
	updatedAt?: string;
};
type BlogPost = { title?: string; slug: string; featuredImage?: string; status?: string; updatedAt?: string };

export function formatLastmod(date?: string | Date): string | undefined {
	if (!date) return undefined;
	try {
		const d = new Date(date);
		if (isNaN(d.getTime())) return undefined;
		return d.toISOString().split("T")[0];
	} catch {
		return undefined;
	}
}

async function safeFetchJson(url: string) {
	try {
		const res = await fetch(url, { cache: "no-store" });
		if (!res.ok) return null;
		return await res.json();
	} catch (err) {
		console.error(`[sitemap] failed to fetch ${url}:`, err);
		return null;
	}
}

export async function fetchCategories(): Promise<Category[]> {
	const json = await safeFetchJson(`${API_URL}/category/with-products`);
	const categories: Category[] = json?.data || [];
	return categories.filter((c) => c.slug && c.status !== "inactive");
}

export async function fetchBrands(): Promise<BrandItem[]> {
	const json = await safeFetchJson(`${API_URL}/brand/with-products`);
	const brands: BrandItem[] = Array.isArray(json?.data) ? json.data : (Array.isArray(json) ? json : []);
	return brands.filter((b) => b.slug && b.status !== "inactive");
}

export async function fetchStores(): Promise<Seller[]> {
	const json = await safeFetchJson(`${API_URL}/seller/with-products`);
	const sellers: Seller[] = json?.data || [];
	return sellers.filter((s) => s.brand?.slug);
}

export async function fetchBlogPosts(): Promise<BlogPost[]> {
	const json = await safeFetchJson(`${API_URL}/blog/published`);
	const posts: BlogPost[] = json?.data || [];
	return posts.filter((p) => p.slug);
}

export async function fetchProductsPage(
	page: number,
	limit: number = PRODUCTS_PER_SITEMAP
): Promise<{ products: SitemapProduct[]; total: number }> {
	const json = await safeFetchJson(`${API_URL}/product/sitemap-list?page=${page}&limit=${limit}`);
	return {
		products: json?.data || [],
		total: json?.meta?.total || 0,
	};
}

export async function getProductChunkCount(): Promise<number> {
	const { total } = await fetchProductsPage(1, 1);
	return Math.max(1, Math.ceil(total / PRODUCTS_PER_SITEMAP));
}

function escapeXml(value: string): string {
	return value
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&apos;");
}

export function buildUrlsetXml(urls: SitemapUrl[]): string {
	const hasImages = urls.some((u) => u.images && u.images.length > 0);
	const body = urls
		.map((u) => {
			const lastmod = u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : "";
			const changefreq = u.changefreq ? `<changefreq>${u.changefreq}</changefreq>` : "";
			const priority = u.priority !== undefined ? `<priority>${u.priority}</priority>` : "";
			const imagesXml = (u.images || [])
				.filter((img) => img && typeof img.loc === "string" && (img.loc.startsWith("http") || img.loc.startsWith("/")))
				.slice(0, 500)
				.map((img) => {
					const rawLoc = img.loc.startsWith("http") ? img.loc : `${SITE_URL}${img.loc.startsWith("/") ? "" : "/"}${img.loc}`;
					const loc = getOptimizedImageUrl(rawLoc) || rawLoc;
					const title = img.title ? `<image:title>${escapeXml(img.title)}</image:title>` : "";
					const caption = img.caption ? `<image:caption>${escapeXml(img.caption)}</image:caption>` : "";
					return `<image:image><image:loc>${escapeXml(loc)}</image:loc>${title}${caption}</image:image>`;
				})
				.join("");
			return `<url><loc>${escapeXml(u.loc)}</loc>${lastmod}${changefreq}${priority}${imagesXml}</url>`;
		})
		.join("");

	const xmlns = hasImages
		? 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'
		: 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';

	return `<?xml version="1.0" encoding="UTF-8"?><urlset ${xmlns}>${body}</urlset>`;
}

export function buildSitemapIndexXml(sitemapLocs: string[]): string {
	const body = sitemapLocs
		.map((loc) => `<sitemap><loc>${escapeXml(loc)}</loc></sitemap>`)
		.join("");
	return `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</sitemapindex>`;
}

export function xmlResponse(xml: string): Response {
	return new Response(xml, {
		headers: {
			"Content-Type": "application/xml; charset=utf-8",
			"Cache-Control": "public, s-maxage=600, stale-while-revalidate=86400",
		},
	});
}
