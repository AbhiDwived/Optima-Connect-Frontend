import { SITE_URL, buildUrlsetXml, fetchCategories, formatLastmod, xmlResponse } from "@/app/lib/sitemapUtils";
import { getCategoryImageTitle } from "@/lib/utils/seoImageHelper";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";
import { REDIRECT_MAP } from "@/lib/redirects/urlRedirects";

export const dynamic = "force-dynamic";

export async function GET() {
	const categories = await fetchCategories();

	const urls = categories
		.filter((category) => !REDIRECT_MAP[`/category/${category.slug}`])
		.map((category) => {
		const title = category.name || category.slug.replace(/-/g, " ");
		const rawImages = [category.bannerImage, category.image].filter(
			(img): img is string => !!img && typeof img === "string" && (img.startsWith("http") || img.startsWith("/"))
		);
		const images = rawImages.map((loc, idx) => ({
			loc: getOptimizedImageUrl(loc) || loc,
			title: getCategoryImageTitle(category, { context: "sitemap", index: idx }),
			caption: `Shop ${title} online with GST invoice on Optima Connect`,
		}));

		return {
			loc: `${SITE_URL}/category/${category.slug}`,
			lastmod: formatLastmod(category.updatedAt),
			changefreq: "daily" as const,
			priority: 0.8,
			images,
		};
	});

	return xmlResponse(buildUrlsetXml(urls));
}
