export interface CategoryContentEntry {
  about: string;
  howToChoose: string[];
  whoBuys?: string;
  relatedGuide?: {
    title: string;
    slug: string;
    description: string;
  };
}

/**
 * All category content (About, How to Choose, Who Buys, FAQs)
 * is now dynamically fetched from MongoDB PageContent via `/marketing/page-content/by-route`.
 * The static map is preserved as an empty dictionary for backwards compatibility.
 */
export const CATEGORY_CONTENT: Record<string, CategoryContentEntry> = {};
