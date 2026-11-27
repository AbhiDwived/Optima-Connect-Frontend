export interface ContentUseRole {
  id: string;
  title: string;
  description: string;
  linkText?: string;
  linkUrl?: string;
}

export interface SourcingTableRow {
  id: string;
  categoryGroup: string;
  keyUseCase: string;
  targetIndustry: string;
  referenceStandards: string;
  linkUrl?: string;
}

export interface ContentFaqItem {
  id: string;
  question: string;
  directAnswer: string;
  detail?: string;
  categoryTag?: string;
  isBisIsoCertified?: boolean;
}

export interface PageContentData {
  targetSlug: string;
  targetName: string;

  heroTitle: string;
  heroBadge: string;
  heroDescription: string;
  bannerImage?: string;
  topHighlights: string[];

  overviewTitle: string;
  overviewUpdatedDate: string;
  whatIsSectionText: string;
  whoIsForList: ContentUseRole[];

  relatedGuideEnabled: boolean;
  relatedGuideTitle: string;
  relatedGuideDescription: string;
  relatedGuideSlug: string;
  howToChooseTitle: string;
  howToChoosePoints: string[];
  sourcingTable: SourcingTableRow[];
  procurementChecklist: string[];

  qualityStandardsTitle: string;
  qualityAssuranceText1: string;
  qualityAssuranceText2: string;
  verifiedPercentage: string;
  verifiedBadgeTitle: string;
  verifiedBadgeSubtext: string;
  rfqNoteText: string;

  faqs: ContentFaqItem[];
}

export const MAIN_PAGE_CONTENT_DEFAULT: PageContentData = {
  targetSlug: "main-directory",
  targetName: "Shop by Category (Main Directory)",
  
  heroTitle: "Shop by Category",
  heroBadge: "India's Multi-Vendor Industrial Marketplace",
  heroDescription:
    "Find the right tools, hardware, safety gear, and industrial equipment from India's trusted multi-vendor marketplace. Explore an expansive directory of active categories curated for procurement professionals, industrial engineers, contractors, and DIY experts. Sourced directly from verified manufacturers, distributors, and dealers on our registered stores, our platform guarantees standard-compliant products and supplies for commercial manufacturing, building construction, facility maintenance, and home utility projects with secure checkout and fast delivery across India.",
  bannerImage: "",
  topHighlights: [
    "100% Verified Suppliers & Dealers",
    "GST-Compliant B2B Invoicing",
    "Direct Factory & Bulk RFQ Pricing",
    "Fast Delivery Across All Indian Pin Codes",
  ],

  overviewTitle: "Directory Overview & Procurement Summary",
  overviewUpdatedDate: "July 2026",
  whatIsSectionText:
    "Optima Connect's Category Directory is a structured index of certified industrial products, tools, and hardware. We compile every taxonomy entry based on strict stock checks and verified availability from registered stores so that procurement managers, contractors, and DIY enthusiasts can locate exactly what they need without encountering dead listings.",
  whoIsForList: [
    {
      id: "role-1",
      title: "Procurement Officers",
      description: "Easily find suppliers for volume discounts and tender pricing. Check verified vendor credentials and bulk inquiry options.",
      linkText: "Seller Benefits",
      linkUrl: "/seller-benefits",
    },
    {
      id: "role-2",
      title: "Contractors & SMEs",
      description: "Locate standard-compliant machinery, safety wear, and assembly components on our main products catalog.",
      linkText: "Products Page",
      linkUrl: "/products",
    },
    {
      id: "role-3",
      title: "DIY Professionals & Technicians",
      description: "Shop premium hand tools and domestic hardware with manufacturer warranties. Check our blog for handy guides.",
      linkText: "Optima Connect Blog",
      linkUrl: "/blog",
    },
  ],

  relatedGuideEnabled: true,
  relatedGuideTitle: "Complete Industrial Sourcing & Procurement Guide 2026",
  relatedGuideDescription: "Learn how to choose OEM vs certified alternatives, verify BIS/ISO standards, and negotiate bulk order discounts.",
  relatedGuideSlug: "industrial-tools-buying-guide",
  howToChooseTitle: "How to Choose the Right Category & Supplier",
  howToChoosePoints: [
    "Match the technical specifications strictly against your machinery operating parameters or engineering design.",
    "Verify manufacturer standard certifications (BIS/ISI, ISO 9001, CE, RoHS, NABL).",
    "Review seller ratings, verified warehouse tags, and lead time before placing commercial orders.",
    "Utilize the Request for Quote (RFQ) tool for orders exceeding 50 units to unlock wholesale contract pricing.",
  ],
  sourcingTable: [
    {
      id: "st-1",
      categoryGroup: "Heavy Machinery & Power Tools",
      keyUseCase: "High-torque operations, concrete mixing, structural assembly.",
      targetIndustry: "Construction & Infrastructure",
      referenceStandards: "ISO 9001, BIS certified",
      linkUrl: "/products?category=power-tools",
    },
    {
      id: "st-2",
      categoryGroup: "Safety & Personal Protective Equipment",
      keyUseCase: "Workplace safety, fall arrest protection, heat shielding.",
      targetIndustry: "Mining, Manufacturing & Logistics",
      referenceStandards: "CE, EN397 standard compliant",
      linkUrl: "/products?category=safety-equipment",
    },
    {
      id: "st-3",
      categoryGroup: "Electrical & Wiring Accessories",
      keyUseCase: "Precision calibrations, network wiring, circuit protection.",
      targetIndustry: "Electrical Contracting & IT Installations",
      referenceStandards: "NABL, IEEE standards",
      linkUrl: "/products?category=electrical",
    },
    {
      id: "st-4",
      categoryGroup: "Hand Tools & Daily Hardware",
      keyUseCase: "General maintenance, fasteners, domestic utilities.",
      targetIndustry: "Facility Maintenance & DIY",
      referenceStandards: "ANSI, DIN specifications",
      linkUrl: "/products?category=hand-tools",
    },
    {
      id: "st-5",
      categoryGroup: "Testing & Diagnostic Instruments",
      keyUseCase: "Calibration check, pressure measurements, temperature gauging.",
      targetIndustry: "Lab Auditing & Industrial R&D",
      referenceStandards: "NABL, ISO/IEC 17025",
      linkUrl: "/products?category=testing-instruments",
    },
    {
      id: "st-6",
      categoryGroup: "Industrial Lubricants & Adhesives",
      keyUseCase: "Machine wear reduction, heat cooling, joint sealing.",
      targetIndustry: "Heavy Assembly & Production Lines",
      referenceStandards: "ASTM, REACH compliant",
      linkUrl: "/products?category=lubricants",
    },
  ],
  procurementChecklist: [
    "Define Project Scale: Establish if the tools are for commercial heavy-duty use or domestic DIY.",
    "Check Standard Marks: Verify if the category requires national or international safety stamps.",
    "Validate Seller Badge: Purchase from manufacturers showing the 'Verified Supplier' tag.",
    "Submit a RFQ: Request direct factory pricing on order volumes exceeding 50 units.",
  ],

  qualityStandardsTitle: "Verified Quality & Testing Standards on Optima Connect",
  qualityAssuranceText1:
    "Our in-house procurement experts regularly inspect seller warehouses, perform sample testing on load capacity, and verify standard certifications to prevent counterfeit tools from entering the marketplace. Every purchase on Optima Connect is backed by our authentic product guarantee.",
  qualityAssuranceText2:
    "All electrical, testing, and safety components are cross-referenced with national and international quality bodies (BIS and ISO). Each listing carries explicit GST rates and HSN codes for hassle-free corporate tax claiming.",
  verifiedPercentage: "100%",
  verifiedBadgeTitle: "Verified Listings",
  verifiedBadgeSubtext: "Each active category displays only products that are in stock with active, verified suppliers.",
  rfqNoteText: "Need a different quantity, custom spec or multi-category quote? Submit a Request for Quote and verified suppliers will respond directly with factory rates.",

  faqs: [
    {
      id: "faq-1",
      question: "What is the best way to buy industrial tools in bulk?",
      directAnswer: "The best way to buy industrial tools in bulk is to navigate to the specific category on Optima Connect, filter by verified sellers, and use the 'Request Quote' form to negotiate direct contract pricing with manufacturers.",
      detail: "For more detail, check out our Seller Guide (/seller-guide) and contact sellers directly for custom batches.",
      categoryTag: "Bulk Procurement",
      isBisIsoCertified: false,
    },
    {
      id: "faq-2",
      question: "How do I verify if a product meets Indian safety standards?",
      directAnswer: "You can verify safety standards by checking the product details for the ISI/BIS certification number.",
      detail: "Authentic products will display their license number, which can be verified on the official Bureau of Indian Standards (BIS) portal.",
      categoryTag: "Compliance",
      isBisIsoCertified: true,
    },
    {
      id: "faq-3",
      question: "Should I choose OEM brands or local alternatives for commercial projects?",
      directAnswer: "For commercial projects, you should choose OEM brands or certified sellers on Optima Connect.",
      detail: "OEM products offer manufacturer warranties, official compliance documentation (ISO/CE), and long-term durability, whereas uncertified local alternatives may lack safety compliance.",
      categoryTag: "Brand Selection",
      isBisIsoCertified: true,
    },
    {
      id: "faq-4",
      question: "How does Optima Connect ensure product authenticity?",
      directAnswer: "Optima Connect ensures product authenticity through a multi-step seller verification process, including tax registration validation, on-site warehouse inspections, and mandatory upload of quality certification documents before listing.",
      detail: "Find out more about vendor terms in our Terms of Use (/terms-of-use).",
      categoryTag: "Trust & Quality",
      isBisIsoCertified: false,
    },
  ],
};

const STORAGE_KEY_PREFIX = "optima_page_content_";

export function loadPageContent(slug: string): PageContentData {
  if (typeof window !== "undefined") {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}${slug}`);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {}
  }

  return MAIN_PAGE_CONTENT_DEFAULT;
}

export function savePageContent(data: PageContentData): void {
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(`${STORAGE_KEY_PREFIX}${data.targetSlug}`, JSON.stringify(data));
    } catch (e) {
      console.error("Failed to save page content", e);
    }
  }
}
