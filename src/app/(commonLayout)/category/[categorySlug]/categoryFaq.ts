export interface CategoryFaqEntry {
  question: string;
  directAnswer: string;
  detail?: string;
}

/**
 * All category FAQs are now dynamically fetched from MongoDB PageContent via `/marketing/page-content/by-route`.
 * The static map is preserved as an empty dictionary for backwards compatibility.
 */
export const CATEGORY_STATIC_FAQS: Record<string, CategoryFaqEntry[]> = {};

/**
 * Fallback AEO & GEO FAQs generated for categories without bespoke MongoDB PageContent FAQs.
 * Guarantees that every category emits both visible on-page FAQs and matching FaqSchema JSON-LD.
 */
export function getDefaultCategoryFaqs(categoryName: string, brands?: string[]): CategoryFaqEntry[] {
  const brandLine =
    Array.isArray(brands) && brands.length > 0
      ? `Brands in this range include ${brands.slice(0, 5).join(", ")}.`
      : `Products are sourced from the brands and their authorised distributors.`;
  const lower = categoryName.toLowerCase();

  return [
    {
      question: `How do I choose the right ${lower} for my work?`,
      directAnswer: `Start with what you need it for: the working range, accuracy or capacity, how often it will be used and your budget, then use the brand and price filters on this page to shortlist models.`,
      detail: `If two models look similar, send both through "Get Best Quote" with a short note about your application and our team will tell you which one fits better.`,
    },
    {
      question: `Which brands of ${lower} do you supply?`,
      directAnswer: brandLine,
      detail: `Every product is supplied by Optima Connect Pvt. Ltd. in the manufacturer's packaging, and we share model and warranty details before you order.`,
    },
    {
      question: `Can I get a better price for ${lower} in quantity?`,
      directAnswer: `Yes. Click "Get Best Quote" on the product and enter your quantity; the final price for your order is confirmed in the quotation.`,
      detail: `If you need several items from different categories, send the full list through the Request a Quote page and get one consolidated quotation.`,
    },
    {
      question: `Will I get a GST invoice for ${lower}?`,
      directAnswer: `Yes. Every confirmed order is billed by Optima Connect Pvt. Ltd. with the GST rate and HSN code for each item.`,
      detail: `Share your GSTIN with the enquiry so it appears on the quotation and invoice, and your team can claim input tax credit.`,
    },
  ];
}
