export interface ProductsFaqEntry {
  question: string;
  directAnswer: string;
  detail?: string;
}

export const PRODUCTS_FAQ: ProductsFaqEntry[] = [
  {
    question: "What products are available on this page?",
    directAnswer:
      "This page lists Optima Connect's catalog of industrial tools, hardware, safety equipment, and utility products from genuine brands, delivered across India.",
    detail: "Use the sidebar to filter the full catalog by category, brand, or price.",
  },
  {
    question: "How do I place a bulk order?",
    directAnswer:
      "Open any product and use the \"Inquiry for Bulk Order\" button to send a quote request directly to our team.",
    detail:
      "No markup is added by Optima Connect, and you can also submit a general request for quote from the homepage.",
  },
  {
    question: "Does Optima Connect deliver across India?",
    directAnswer: "Yes — Optima Connect ships nationwide.",
    detail: "Estimated delivery time and charges are shown on each product page before checkout.",
  },
  {
    question: "Are the tools and safety equipment certified?",
    directAnswer:
      "Many safety and hardware products listed here are manufactured to meet Bureau of Indian Standards (BIS) or ISO certification requirements.",
    detail: "Check each product's specification tab for the exact certification that applies to it.",
  },
  {
    question: "Can I filter products by brand or price?",
    directAnswer:
      "Yes — the sidebar filters (or the Filter button on mobile) narrow the catalog by category, brand, price range, stock status, or new arrivals.",
  },
];

export function faqFullAnswer(entry: ProductsFaqEntry): string {
  return entry.detail ? `${entry.directAnswer} ${entry.detail}` : entry.directAnswer;
}
