export interface BrandFaqEntry {
  question: string;
  answer: string;
  detail?: string;
}

/**
 * Fallback AEO & GEO FAQs generated for brand pages without custom MongoDB PageContent FAQs.
 * Guarantees that every brand page renders both visible on-page FAQs and matching FaqSchema JSON-LD.
 */
export function getDefaultBrandFaqs(brandName: string): BrandFaqEntry[] {
  return [
    {
      question: `How do I pick the right ${brandName} model for my application?`,
      answer: `Use the category and price filters on this page to shortlist ${brandName} models, then compare their specifications on the product pages.`,
      detail: `Still unsure? Send us your application, working range and budget through "Get Best Quote" and our team will suggest the ${brandName} model that fits.`,
    },
    {
      question: `How do I know the ${brandName} product I receive is genuine?`,
      answer: `We source ${brandName} products from the brand and its authorised distributors and supply them in the original packaging with the manufacturer's documentation.`,
      detail: `Ask us for model and warranty details before ordering if you need them for internal approval.`,
    },
    {
      question: `What warranty applies to ${brandName} products?`,
      answer: `${brandName} products carry the manufacturer's warranty where the brand offers one, and the terms differ by product.`,
      detail: `Mention the model in your enquiry and we confirm the warranty that applies before you place the order.`,
    },
    {
      question: `Can I get a GST invoice and quantity pricing for ${brandName}?`,
      answer: `Yes. Click "Get Best Quote" on any ${brandName} product with your quantity, and every confirmed order is billed with a GST tax invoice by Optima Connect Pvt. Ltd.`,
      detail: `Share your GSTIN with the enquiry so it appears on the quotation and invoice.`,
    },
  ];
}
