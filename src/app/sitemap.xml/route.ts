import { SITE_URL, buildSitemapIndexXml, getProductChunkCount, xmlResponse } from "@/app/lib/sitemapUtils";

export const dynamic = "force-dynamic";

export async function GET() {
	const productChunkCount = await getProductChunkCount();

	const sitemapLocs = [
		`${SITE_URL}/sitemap_static.xml`,
		`${SITE_URL}/sitemap_category.xml`,
		`${SITE_URL}/sitemap_brand.xml`,
		`${SITE_URL}/sitemap_blog.xml`,
		`${SITE_URL}/sitemap_image.xml`,
		...Array.from(
			{ length: productChunkCount },
			(_, i) => `${SITE_URL}/sitemap_product/${i + 1}.xml`
		),
	];

	return xmlResponse(buildSitemapIndexXml(sitemapLocs));
}
