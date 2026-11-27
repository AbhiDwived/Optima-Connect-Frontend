import { SITE_URL, STATIC_PAGES, buildUrlsetXml, xmlResponse } from "@/app/lib/sitemapUtils";

export const dynamic = "force-dynamic";

export async function GET() {
	const CATALOG_LASTMOD = "2026-11-12";
	const STATIC_DOC_LASTMOD = "2026-11-05";
	const urls = STATIC_PAGES.map((page) => {
		const isCatalogOrDynamic = ["/", "/products", "/category", "/brand", "/bulk-order", "/blog"].includes(page.path);
		const lastmod = isCatalogOrDynamic ? CATALOG_LASTMOD : STATIC_DOC_LASTMOD;
		const images = [];
		if (page.path === "/") {
			images.push({
				loc: `${SITE_URL}/logo1.webp`,
				title: "Optima Connect - India's Leading B2B & Industrial Store",
				caption: "Buy testing instruments, tools, and industrial supplies on Optima Connect",
			});
		} else if (page.path === "/about") {
			images.push({
				loc: `${SITE_URL}/images/about/tooling.png`,
				title: "Optima Connect - Industrial Tooling, Machinery and Hardware",
				caption: "Empowering Indian industries with reliable procurement solutions",
			});
		}

		return {
			loc: page.path === "/" ? SITE_URL : `${SITE_URL}${page.path}`,
			lastmod,
			changefreq: page.changefreq,
			priority: page.priority,
			images,
		};
	});

	return xmlResponse(buildUrlsetXml(urls));
}
