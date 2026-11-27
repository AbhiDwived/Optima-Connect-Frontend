import { SITE_URL } from "@/app/lib/sitemapUtils";
import { HANDLING_DAYS, TRANSIT_DAYS, shippingFeeForOrder } from "@/lib/constants/shipping";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";
import { calculateFinalPrice, resolveProductMpn, resolveProductGtin } from "@/lib/utils/productUtils";

export const dynamic = "force-dynamic";

function escapeXml(value: string): string {
	return (value || "")
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&apos;");
}

function getGoogleProductCategory(cat?: string): string {
	const c = (cat || "").toLowerCase();

	// Power Tools, Hand Tools, Cutting & Woodworking Tools
	if (/tool|drill|wrench|screwdriver|saw|cutter|caliper|grinder|blower|plier|stripper|hammer|allen key|planer|router|trimmer|sander|polisher|tweezer|hot air gun|heat gun|vacuum cleaner|rotary/i.test(c)) {
		return "Hardware > Tools";
	}
	// Electrical Measurement, Testing, Lab & Precision Instruments
	if (/multimeter|clamp|tester|oscilloscope|meter|sensor|therm|analyzer|generator|gauge|gage|indicator|micrometer|calibrat|borescope|microscope|magnifier|protractor|ruler|level|probe|lead|panel meter|counter|optical|test|mirror|stand/i.test(c)) {
		return "Business & Industrial > Science & Laboratory > Lab Equipment";
	}
	// Soldering & Welding
	if (/solder|iron|station|desoldering|flux|brazing/i.test(c)) {
		return "Hardware > Tools > Soldering Irons";
	}
	// Tool Accessories, Blades, Bits & Abrasives
	if (/abrasive|grinding|wheel|sandpaper|disc|blade|holesaw|bit|knife|knives/i.test(c)) {
		return "Hardware > Tool Accessories > Grinding Wheels & Drill Bits";
	}
	// Safety, PPE & ESD Protection
	if (/safety|glove|mask|helmet|shoe|vest|esd|eyewear|earplug/i.test(c)) {
		return "Business & Industrial > Work Safety Protective Gear";
	}
	// Electrical Supplies, Wiring, Connectors, Power
	if (/cable|wire|gland|conduit|connector|terminal|switch|electrical|power extension|socket|heat shrink|sleeve|battery|power supply|fan|axial fan|lead|electronic/i.test(c)) {
		return "Hardware > Electrical Supplies";
	}
	// Adhesives, Tapes, Sealants & Lubricants
	if (/lubricat|glue|adhesive|tape|grease|sealant|dispenser/i.test(c)) {
		return "Hardware > Hardware Accessories > Adhesives & Tape";
	}
	// Pressure Washers & Cleaning Equipment
	if (/pressure washer/i.test(c)) {
		return "Home & Garden > Lawn & Garden > Outdoor Power Equipment > Pressure Washers";
	}
	// Automotive Care & Diagnostics
	if (/car & bike|automotive/i.test(c)) {
		return "Vehicles & Parts > Vehicle Parts & Accessories";
	}
	// Industrial Machinery, Hydraulics, Pneumatics & Spare Parts
	if (/hydraulic|pneumatic|fume extractor|ionizer|spare parts|machinery|industrial/i.test(c)) {
		return "Business & Industrial > Industrial Equipment";
	}
	// Robotics, DIY & Drones
	if (/robot|drone|kit|diy/i.test(c)) {
		return "Toys & Games > Toys > Electronic Toys";
	}
	return "Business & Industrial";
}

/** The fields of the backend's /product/merchant-feed-list response that the feed uses. */
type FeedProduct = {
	_id: string;
	name?: string;
	description?: string;
	urlSlug?: string;
	price?: number;
	mrp?: number;
	finalPrice?: number;
	discountPrice?: number;
	discountPercentage?: number;
	isPriceOnRequest?: boolean;
	priceNeedsReview?: boolean;
	stockQuantity?: number;
	productImages?: string[];
	brand?: string;
	sku?: string;
	mpn?: string;
	gtin?: string;
	category?: string;
	modelNumber?: string;
	barcode?: string;
	ean?: string;
	upc?: string;
	specifications?: Array<{ key: string; value: string }>;
};

const MAX_TITLE_LENGTH = 150; // Merchant Center truncates/warns above 150 characters
const MIN_DESCRIPTION_LENGTH = 30;
const PAGE_SIZE = 5000; // the API's maximum; the whole catalog fits in one request
const MAX_PAGES = 20; // safety cap: 100,000 products

function cleanTitle(name: string): string {
	const text = (name || "").replace(/\s+/g, " ").trim() || "Industrial Product";
	if (text.length <= MAX_TITLE_LENGTH) return text;
	// Cut at a word boundary so the title does not end mid-word.
	const cut = text.slice(0, MAX_TITLE_LENGTH - 1);
	const lastSpace = cut.lastIndexOf(" ");
	return (lastSpace > MAX_TITLE_LENGTH * 0.6 ? cut.slice(0, lastSpace) : cut).trim() + "…";
}

function composeFeedTitle(name?: string, brand?: string): string {
	const cleanName = (name || "").replace(/\s+/g, " ").trim() || "Industrial Product";
	const cleanBrand = (brand || "").trim();
	let composed = cleanName;
	if (cleanBrand && !/^(generic|optimaconnect|n\/a|na|none)$/i.test(cleanBrand)) {
		if (!cleanName.toLowerCase().includes(cleanBrand.toLowerCase())) {
			composed = `${cleanBrand} ${cleanName}`;
		}
	}
	return cleanTitle(composed);
}

function cleanDescription(desc: string, title: string): string {
	const text = (desc || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
	// Some products only carry a stub such as "Application N/A"; a generated sentence is better than that.
	if (text.length < MIN_DESCRIPTION_LENGTH) {
		return `Buy ${title} online in India from genuine brands on Optima Connect. GST invoice and delivery across India.`;
	}
	return text.length > 5000 ? text.slice(0, 4997) + "..." : text;
}

// Merchant Center rejects placeholder/logo images, so an item without a real product image is left out
// instead of being sent with the site logo.
function isRealImage(url: unknown): url is string {
	return typeof url === "string" && /^https?:\/\//i.test(url.trim());
}

/** Reads every page of the feed list. Returns null if any page fails so the caller never serves a partial feed. */
async function fetchAllFeedProducts(apiUrl: string): Promise<FeedProduct[] | null> {
	const byId = new Map<string, FeedProduct>(); // de-duplicated by product id in case pages overlap
	let totalPages = 1;
	for (let page = 1; page <= totalPages && page <= MAX_PAGES; page++) {
		const res = await fetch(`${apiUrl}/product/merchant-feed-list?page=${page}&limit=${PAGE_SIZE}`, {
			headers: { "Content-Type": "application/json" },
			next: { revalidate: 14400 },
		});
		if (!res.ok) return null;
		const json = await res.json();
		if (!Array.isArray(json?.data)) return null;
		for (const p of json.data) if (p?._id) byId.set(String(p._id), p);
		totalPages = Number(json?.meta?.totalPage) || 1;
	}
	return [...byId.values()];
}

export async function GET() {
	const apiUrl = process.env.NEXT_PUBLIC_API_URL || "https://api.optimaconnect.in/api";
	let products: FeedProduct[] | null = null;

	try {
		products = await fetchAllFeedProducts(apiUrl);
	} catch (err) {
		console.error("[merchant-feed] Failed to fetch products for merchant feed:", err);
	}

	// Never publish an empty or partial feed: Merchant Center would delist every product, and the CDN would
	// cache it for hours. A 503 makes Google keep the last good feed and retry.
	if (!products || products.length === 0) {
		return new Response("Product feed temporarily unavailable", {
			status: 503,
			headers: { "Retry-After": "600", "Cache-Control": "no-store" },
		});
	}

	const validProducts = products.filter(
		(p) =>
			(p.urlSlug || p._id) &&
			!p.isPriceOnRequest &&
			!p.priceNeedsReview &&
			Number(p.finalPrice || p.discountPrice || p.price) > 0 &&
			Array.isArray(p.productImages) &&
			isRealImage(p.productImages[0])
	);

	const itemsXml = validProducts
		.map((p) => {
			const id = escapeXml(p.sku || p._id);
			const rawBrand = (p.brand || "").trim();
			const isGeneric = !rawBrand || /^(generic|optimaconnect|n\/a|na|none)$/i.test(rawBrand);
			const brand = !isGeneric ? escapeXml(rawBrand) : "";
			const brandXml = brand ? `\n      <g:brand>${brand}</g:brand>` : "";

			const composedTitle = composeFeedTitle(p.name, rawBrand);
			const title = escapeXml(composedTitle);
			const description = escapeXml(cleanDescription(p.description ?? "", composedTitle));
			const link = `${SITE_URL}/product/${escapeXml(p.urlSlug || p._id)}`;
			const rawImageLink = (p.productImages ?? [])[0] ?? "";
			const imageLink = escapeXml(getOptimizedImageUrl(rawImageLink, "1000") || rawImageLink);

			// EXACT SAME calculation & rounding as ProductSchema offers.price and on-page headline price
			// (Prevents "Mismatched value (price) [price]" disapprovals)
			const priceNum = calculateFinalPrice(Number(p.price) || 0, p.discountPrice, p.discountPercentage, p.finalPrice) || 0;
			const numericSellingPrice = (priceNum < 1 || (priceNum < 100 && Math.abs(priceNum - Math.round(priceNum)) > 0.001))
				? Number(priceNum.toFixed(2))
				: Math.round(priceNum);

			const rawMrp = Number(p.mrp || p.price) || 0;
			const numericOriginalPrice = (rawMrp < 1 || (rawMrp < 100 && Math.abs(rawMrp - Math.round(rawMrp)) > 0.001))
				? Number(rawMrp.toFixed(2))
				: Math.round(rawMrp);

			const sellingPriceStr = `${numericSellingPrice.toFixed(2)} INR`;
			const originalPriceStr = `${numericOriginalPrice.toFixed(2)} INR`;
			const isDiscounted = numericOriginalPrice > numericSellingPrice && numericSellingPrice > 0;
			const priceXml = isDiscounted
				? `<g:price>${originalPriceStr}</g:price>\n      <g:sale_price>${sellingPriceStr}</g:sale_price>`
				: `<g:price>${sellingPriceStr}</g:price>`;

			const availability = (p.stockQuantity ?? 0) > 0 ? "in_stock" : "out_of_stock";

			// Resolve real manufacturer identifiers (model number from specs/name or barcode/EAN/UPC)
			const resolvedMpn = resolveProductMpn(p);
			const resolvedGtin = resolveProductGtin(p);
			const mpnXml = resolvedMpn ? `\n      <g:mpn>${escapeXml(resolvedMpn)}</g:mpn>` : "";
			const gtinXml = resolvedGtin ? `\n      <g:gtin>${escapeXml(resolvedGtin)}</g:gtin>` : "";
			const identifierExists = resolvedGtin || resolvedMpn || !isGeneric ? "yes" : "no";

			const productType = escapeXml(p.category || "Industrial Supplies");
			const googleCategory = escapeXml(getGoogleProductCategory(p.category));

			const additionalImages = (p.productImages ?? [])
				.slice(1, 6)
				.filter(isRealImage)
				.map((img) => `\n      <g:additional_image_link>${escapeXml(getOptimizedImageUrl(img, "1000") || img)}</g:additional_image_link>`)
				.join("");

			return `
    <item>
      <g:id>${id}</g:id>
      <g:title>${title}</g:title>
      <g:description>${description}</g:description>
      <g:link>${link}</g:link>
      <g:image_link>${imageLink}</g:image_link>${additionalImages}
      <g:condition>new</g:condition>
      <g:availability>${availability}</g:availability>
      ${priceXml}${brandXml}${mpnXml}${gtinXml}
      <g:identifier_exists>${identifierExists}</g:identifier_exists>
      <g:google_product_category>${googleCategory}</g:google_product_category>
      <g:product_type>${productType}</g:product_type>
      <g:shipping>
        <g:country>IN</g:country>
        <g:service>Standard</g:service>
        <g:price>${shippingFeeForOrder(numericSellingPrice).toFixed(2)} INR</g:price>
        <g:min_handling_time>${HANDLING_DAYS.min}</g:min_handling_time>
        <g:max_handling_time>${HANDLING_DAYS.max}</g:max_handling_time>
        <g:min_transit_time>${TRANSIT_DAYS.min}</g:min_transit_time>
        <g:max_transit_time>${TRANSIT_DAYS.max}</g:max_transit_time>
      </g:shipping>
    </item>`;
		})
		.join("");

	const feedXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>Optima Connect Google Merchant Center Product Feed</title>
    <link>${SITE_URL}</link>
    <description>Verified industrial supplies, power tools, safety equipment, and machinery on Optima Connect</description>
    <!-- items: ${validProducts.length}, skipped (no real image or price): ${products.length - validProducts.length} -->${itemsXml}
  </channel>
</rss>`;

	return new Response(feedXml, {
		headers: {
			"Content-Type": "application/xml; charset=utf-8",
			"Cache-Control": "public, s-maxage=14400, stale-while-revalidate=86400",
		},
	});
}
