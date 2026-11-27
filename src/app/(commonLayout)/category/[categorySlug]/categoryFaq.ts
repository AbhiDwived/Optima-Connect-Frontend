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
  const brandList = Array.isArray(brands) && brands.length > 0
    ? `Top brands in this catalog include ${brands.slice(0, 5).join(", ")}.`
    : `Listings are sourced from verified industrial manufacturers and authorized distributors.`;

  return [
    {
      question: `What is the price range of ${categoryName} on Optima Connect?`,
      directAnswer: `${categoryName} on Optima Connect typically ranges from entry-level workshop tools starting under ₹500–₹1,500 up to heavy-duty industrial models priced over ₹15,000–₹50,000 depending on specifications and ratings.`,
      detail: `All catalog prices are listed in Indian Rupees (INR / ₹) with real-time inventory and verified warranty support.`,
    },
    {
      question: `Which brands manufacture ${categoryName} available on Optima Connect?`,
      directAnswer: `${categoryName} products are supplied by verified manufacturers and authorized national distributors.`,
      detail: `${brandList} Every listing is backed by manufacturer warranty and verified product specifications.`,
    },
    {
      question: `Can businesses get a GST tax invoice for ${categoryName}?`,
      directAnswer: `Yes, 100% of ${categoryName} purchases on Optima Connect include an official B2B GST tax invoice with product HSN codes.`,
      detail: `Corporate buyers and contractors can share their GSTIN in the enquiry to claim full Input Tax Credit (ITC).`,
    },
    {
      question: `How are ${categoryName} orders shipped and delivered across India?`,
      directAnswer: `Orders ship through national courier logistics with 24–48 hour dispatch across Delhi NCR and 3–5 business days transit to other states.`,
      detail: `For bulk or institutional requirements, buyers can submit a Request for Quote (RFQ) directly from any listing.`,
    },
  ];
}

