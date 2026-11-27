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
      question: `Are ${brandName} products on Optima Connect 100% genuine and original?`,
      answer: `Yes, all ${brandName} tools and equipment listed on Optima Connect are sourced directly from verified manufacturers, authorized distributors, and genuine importers.`,
      detail: `Every shipment arrives in original manufacturer packaging with valid warranty support and verified product authenticity.`,
    },
    {
      question: `Can corporate buyers get a GST tax invoice for ${brandName} purchases?`,
      answer: `Yes, 100% of ${brandName} orders placed on Optima Connect include a compliant B2B GST tax invoice containing product HSN codes.`,
      detail: `Registered businesses and contractors can enter their GSTIN during checkout or RFQ submission to claim full Input Tax Credit (ITC).`,
    },
    {
      question: `Does ${brandName} equipment come with manufacturer warranty?`,
      answer: `Yes, ${brandName} products are covered by standard manufacturer warranty policies covering material defects and workmanship.`,
      detail: `Warranty terms vary by product category, and official warranty cards or purchase documentation are supplied with every order.`,
    },
    {
      question: `How does bulk procurement and RFQ pricing work for ${brandName}?`,
      answer: `Workshops, contractors, and factories requiring volume procurement of ${brandName} tools can click the 'Inquiry for Bulk Order' button on any product listing.`,
      detail: `Verified distributors respond directly with custom wholesale volume pricing and fast-track dispatch schedules.`,
    },
  ];
}

