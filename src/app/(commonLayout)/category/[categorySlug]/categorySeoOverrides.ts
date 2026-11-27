import { clampTitle, clampDescription } from "@/lib/utils/seoClamp";

/**
 * All category SEO data (H1, Meta Title, Description, Keywords)
 * is now dynamically fetched from MongoDB PageContent via `/marketing/page-content/by-route`.
 * The static map is preserved as an empty dictionary for backwards compatibility.
 */
export const CATEGORY_SEO_CUSTOM: Record<string, { title?: string; h1?: string; description?: string; keywords?: string[] }> = {};

export function getCategorySeoData(
  categorySlug: string,
  categoryName: string,
  dynamicContent?: {
    metaTitle?: string;
    metaDescription?: string;
    metaKeywords?: string;
    h1?: string;
  } | null,
  productCount?: number,
  minPrice?: number
) {
  const custom = CATEGORY_SEO_CUSTOM[categorySlug] || {};

  // 1. H1: DB (dynamicContent.h1), then custom override, then categoryName
  let h1 =
    dynamicContent?.h1?.trim() ||
    custom.h1 ||
    (categoryName ? `${categoryName}` : "Industrial Equipment");

  // Strip any accidental "| Optima Connect" from H1
  h1 = h1.replace(/\s*\|\s*Optima Connect/gi, "").trim();

  // 2. Title: DB (dynamicContent.metaTitle), then custom override, then generated default with buying signals
  let title = dynamicContent?.metaTitle?.trim() || custom.title;

  if (!title) {
    const minFormatted = minPrice && minPrice > 0 ? minPrice.toLocaleString("en-IN") : "";
    const variants = minFormatted
      ? [
          `${categoryName} Price in India 2026 – from ₹${minFormatted} | Optima Connect`,
          `${categoryName} Price 2026 – from ₹${minFormatted} | Optima Connect`,
          `Buy ${categoryName} from ₹${minFormatted} (2026) | Optima Connect`,
          `Buy ${categoryName} from ₹${minFormatted} Online | Optima Connect`,
          `${categoryName} from ₹${minFormatted} – Price & Quote | Optima Connect`,
          `Buy ${categoryName} from ₹${minFormatted} | Optima Connect`,
          `${categoryName} Price in India 2026 – from ₹${minFormatted}`,
          `${categoryName} Price in India – Price & Quote | Optima Connect`,
          `Buy ${categoryName} Online | Optima Connect`,
        ]
      : [
          `${categoryName} Price in India 2026 – Price & Quote | Optima Connect`,
          `${categoryName} Price in India – Price & Quote | Optima Connect`,
          `${categoryName} Price in India | Optima Connect`,
          `Buy ${categoryName} Online | Optima Connect`,
        ];
    title = variants.find((v) => v.length <= 60) ?? variants[variants.length - 1];
  }

  // Normalize title spacing (fix unspaced dashes, unspaced pipes, and typos like "&true")
  title = title
    .replace(/&true/gi, "& True")
    .replace(/–(?=[^\s])/g, " – ")
    .replace(/([^\s])–/g, "$1 – ")
    .replace(/\|(?=[^\s])/g, " | ")
    .replace(/([^\s])\|/g, "$1 | ")
    .replace(/\s{2,}/g, " ")
    .trim();

  // Clamp title to <= 60 chars
  title = clampTitle(title, 60);

  // 3. Description: DB (dynamicContent.metaDescription), then custom override, then generated default
  const rawDescription = dynamicContent?.metaDescription?.trim() || custom.description;

  const minFormatted = minPrice && minPrice > 0 ? `from ₹${minPrice.toLocaleString("en-IN")}` : "best wholesale prices";
  const countPhrase = productCount && productCount >= 2 ? `Compare ${productCount}+ ${categoryName} models` : `Buy genuine ${categoryName}`;
  const defaultDesc = `${countPhrase} online in India ${minFormatted}. Official GST tax invoice, verified warranty & best quotes on Optima Connect.`;
  const description = clampDescription(rawDescription || defaultDesc, 155);

  // 4. Keywords: DB (dynamicContent.metaKeywords), then custom, then generated defaults
  let keywords: string[] = [];
  if (dynamicContent?.metaKeywords?.trim()) {
    keywords = dynamicContent.metaKeywords
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);
  } else if (custom.keywords && custom.keywords.length > 0) {
    keywords = custom.keywords;
  } else {
    const lowerName = categoryName.toLowerCase();
    keywords = [
      categoryName,
      `${lowerName} supplier Delhi NCR`,
      `${lowerName} dealer Delhi`,
      `digital ${lowerName}`,
      `${lowerName} price India`,
      `buy ${lowerName} online India`,
      `best ${lowerName} brand India`,
    ];
  }

  return { h1, title, description, keywords };
}
