import { NextResponse } from "next/server";
import {
	PRODUCTS_PER_SITEMAP,
	SITE_URL,
	buildUrlsetXml,
	fetchProductsPage,
	formatLastmod,
	xmlResponse,
} from "@/app/lib/sitemapUtils";
import { getProductImageTitle } from "@/lib/utils/seoImageHelper";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";
import { resolveSitemapProductSlug } from "@/lib/redirects/urlRedirects";

export const dynamic = "force-dynamic";

export async function GET(
	_request: Request,
	{ params }: { params: Promise<{ chunk: string }> }
) {
	const { chunk } = await params;
	const page = parseInt(chunk.replace(/\.xml$/, ""), 10);

	if (!Number.isInteger(page) || page < 1) {
		return new NextResponse("Not Found", { status: 404 });
	}

	const { products, total } = await fetchProductsPage(page, PRODUCTS_PER_SITEMAP);

	const totalPages = Math.max(1, Math.ceil(total / PRODUCTS_PER_SITEMAP));
	if (page > totalPages) {
		return new NextResponse("Not Found", { status: 404 });
	}

	const seen = new Set<string>();
	const urls = products
		.filter((p) => typeof p.urlSlug === "string" && p.urlSlug.trim() !== "")
		.map((p) => {
			const rawSlug = (p.urlSlug as string).trim();
			const resolution = resolveSitemapProductSlug(rawSlug);
			if (resolution.action === "drop") return null;
			const finalSlug = resolution.action === "replace" && resolution.targetSlug ? resolution.targetSlug : rawSlug;
			const loc = `${SITE_URL}/product/${finalSlug}`;

			const rawImages: string[] = [];
			if (Array.isArray(p.productImages) && p.productImages.length > 0) {
				rawImages.push(...p.productImages);
			} else if (typeof p.image === "string" && p.image) {
				rawImages.push(p.image);
			}

			const images = rawImages
				.filter((img) => img && typeof img === "string" && (img.startsWith("http") || img.startsWith("/")))
				.slice(0, 5)
				.map((imgLoc, idx) => ({
					loc: getOptimizedImageUrl(imgLoc) || imgLoc,
					title: getProductImageTitle(p, { context: "sitemap", index: idx }),
					caption: `Buy ${p.brand ? `${p.brand} ` : ""}${p.name || "Industrial Product"} online with GST invoice at Optima Connect`,
				}));

			return {
				loc,
				lastmod: formatLastmod(p.updatedAt),
				changefreq: "daily" as const,
				priority: 0.8,
				images: images.length > 0 ? images : undefined,
			};
		})
		.filter((urlObj): urlObj is NonNullable<typeof urlObj> => {
			if (!urlObj) return false;
			if (seen.has(urlObj.loc)) {
				return false;
			}
			seen.add(urlObj.loc);
			return true;
		});

	return xmlResponse(buildUrlsetXml(urls));
}
