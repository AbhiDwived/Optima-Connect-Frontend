export interface ProductsFaqEntry {
  question: string;
  directAnswer: string;
  detail?: string;
}

export const PRODUCTS_FAQ: ProductsFaqEntry[] = [
  {
    question: "There are thousands of products here. How do I narrow down to the right one?",
    directAnswer:
      "Use the sidebar: pick a category, then a sub-category, and filter by brand, price range or stock.",
    detail: "If you are still unsure between two models, send both through \"Get Best Quote\" and our team will tell you which one suits your application.",
  },
  {
    question: "Can I compare prices before I contact anyone?",
    directAnswer:
      "Yes. Every product shows its MRP, our price and the GST rate.",
    detail: "Use the price filter to stay within budget; the final price for your quantity is confirmed in the quotation.",
  },
  {
    question: "How do I get a better price for a larger quantity?",
    directAnswer:
      "Click \"Get Best Quote\" on the product and enter your quantity.",
    detail: "For many different items, send the full list through the Request a Quote page and get one consolidated quotation.",
  },
  {
    question: "Can you deliver to my city?",
    directAnswer:
      "Yes, we supply across India.",
    detail: "Dispatch time and freight for your location are confirmed in your quotation.",
  },
  {
    question: "Will I get a GST invoice?",
    directAnswer:
      "Yes. Every confirmed order is billed by Optima Connect Pvt. Ltd. with GST rate and HSN code.",
    detail: "Share your GSTIN with the enquiry so it appears on the quotation and invoice.",
  },
];

export function faqFullAnswer(entry: ProductsFaqEntry): string {
  return entry.detail ? `${entry.directAnswer} ${entry.detail}` : entry.directAnswer;
}
