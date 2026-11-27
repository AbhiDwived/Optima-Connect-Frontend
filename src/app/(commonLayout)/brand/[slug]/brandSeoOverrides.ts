import { clampTitle, clampDescription } from "@/lib/utils/seoClamp";

/**
 * All brand SEO data (H1, Meta Title, Description, Keywords)
 * is now dynamically fetched from MongoDB PageContent via `/marketing/page-content/by-route`.
 */
const BRAND_SEO_CUSTOM: Record<string, { title: string; h1: string; description: string; keywords?: string[] }> = {
  polymak: {
    title: "Polymak Tools and Abrasives Price List | Optima Connect",
    h1: "Polymak Power Tools & Abrasives Price List 2026",
    description:
      "Polymak price list 2026: angle grinders from ₹2,072, chop saws from ₹7,232, cutting wheels from ₹15. GST invoice, bulk quote on WhatsApp.",
    keywords: [
      "polymak price list",
      "polymak price list 2026",
      "polymak angle grinder",
      "polymak cutting wheel",
      "polymak concrete vibrator",
      "polymak chop saw",
      "polymak drill machine",
      "polymak tools",
    ],
  },
};

export function getBrandSeoData(
  slug: string,
  brandName: string,
  dynamicContent?: {
    metaTitle?: string;
    metaDescription?: string;
    metaKeywords?: string;
    h1?: string;
  } | null
) {
  const normalizedSlug = slug.toLowerCase().trim();
  const custom = BRAND_SEO_CUSTOM[normalizedSlug];

  // 1. H1: DB (dynamicContent.h1), then custom override, then high-intent default (not just bare name)
  let h1 =
    dynamicContent?.h1?.trim() ||
    custom?.h1 ||
    (brandName ? `Buy ${brandName} Products in India` : "Brand Directory");

  // Strip any accidental "| Optima Connect" from H1
  h1 = h1.replace(/\s*\|\s*Optima Connect/gi, "").trim();

  // 2. Title: DB (dynamicContent.metaTitle), then custom override, then high-intent generated default
  let title = dynamicContent?.metaTitle?.trim() || custom?.title;
  if (!title) {
    const candidateGst = `Buy ${brandName} in India – GST Invoice | Optima Connect`;
    const candidateTools = `Buy ${brandName} Instruments & Tools | Optima Connect`;
    const candidateProducts = `Buy ${brandName} in India | Optima Connect`;
    if (candidateGst.length <= 60) {
      title = candidateGst;
    } else if (candidateTools.length <= 60) {
      title = candidateTools;
    } else if (candidateProducts.length <= 60) {
      title = candidateProducts;
    } else {
      title = `Buy ${brandName} | Optima Connect`.slice(0, 60);
    }
  }

  // Normalize title spacing
  title = title
    .replace(/–(?=[^\s])/g, " – ")
    .replace(/([^\s])–/g, "$1 – ")
    .replace(/\|(?=[^\s])/g, " | ")
    .replace(/([^\s])\|/g, "$1 | ")
    .replace(/\s{2,}/g, " ")
    .trim();

  // 3. Description: DB (dynamicContent.metaDescription), then custom override, then generated default
  const description =
    dynamicContent?.metaDescription?.trim() ||
    custom?.description ||
    `Shop top-quality ${brandName} products online at wholesale rates on Optima Connect. ✔ 100% Genuine Brands ✔ Fast Pan-India Delivery ✔ Bulk Discounts & GST Invoice.`;

  // 4. Keywords: DB (dynamicContent.metaKeywords), then custom, then generated defaults
  let keywords: string[] = [];
  if (dynamicContent?.metaKeywords?.trim()) {
    keywords = dynamicContent.metaKeywords
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);
  } else if (custom?.keywords && custom.keywords.length > 0) {
    keywords = custom.keywords;
  } else {
    keywords = [
      brandName,
      `buy ${brandName} online`,
      `${brandName} price list India`,
      `${brandName} industrial tools`,
      `${brandName} dealer Delhi NCR`,
      `genuine ${brandName} distributor`,
    ];
  }

  // Clamp title and description
  const finalTitle = clampTitle(title, 60);
  const finalDescription = clampDescription(description, 155);

  return { h1, title: finalTitle, description: finalDescription, keywords };
}
