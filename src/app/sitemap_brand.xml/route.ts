import { SITE_URL, buildUrlsetXml, fetchBrands, formatLastmod, xmlResponse } from "@/app/lib/sitemapUtils";
import { getBrandImageTitle } from "@/lib/utils/seoImageHelper";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";
import { REDIRECT_MAP } from "@/lib/redirects/urlRedirects";

export const dynamic = "force-dynamic";

export async function GET() {
	const brands = await fetchBrands();

	const urls = brands
		.filter((brand) => brand.slug && !REDIRECT_MAP[`/brand/${brand.slug}`])
		.map((brand) => {
		const title = brand.name || brand.slug.replace(/-/g, " ");
		const images = brand.logo && (brand.logo.startsWith("http") || brand.logo.startsWith("/"))
			? [
					{
						loc: getOptimizedImageUrl(brand.logo) || brand.logo,
						title: getBrandImageTitle(brand, "sitemap"),
						caption: `Explore genuine ${title} industrial products and equipment on Optima Connect`,
					},
			  ]
			: [];

		return {
			loc: `${SITE_URL}/brand/${brand.slug}`,
			lastmod: formatLastmod(brand.updatedAt),
			changefreq: "daily" as const,
			priority: 0.8,
			images,
		};
	});

	return xmlResponse(buildUrlsetXml(urls));
}
