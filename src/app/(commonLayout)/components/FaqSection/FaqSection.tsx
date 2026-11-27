import FaqSchema, { FaqEntry } from "../../../components/seo/FaqSchema";
import HomepageFaqAccordion, { HomepageFaqEntry } from "./HomepageFaqAccordion";

const homepageFaqData: HomepageFaqEntry[] = [
  {
    question: "How do I request a bulk quote (RFQ) on Optima Connect?",
    directAnswer:
      "Use the \"Inquiry for Bulk Order\" option on any product page, or submit a general request for quote from the homepage.",
    answer: [
      'Open any product page and use its "Inquiry for Bulk Order" option, or if your requirement doesn\'t map to a single listing, submit a ',
      { text: "general request for quote", href: "/request-quote" },
      " directly from the homepage. Either way, you'll specify the quantity you need and any requirements, and our team responds with pricing. Every request you submit - product-specific or general - can be tracked from ",
      { text: "My Inquiries", href: "/my-inquiries" },
      " in your account.",
    ],
  },
  {
    question: "Who sells and ships the products on Optima Connect?",
    directAnswer:
      "Optima Connect sells every product itself, so there is one company behind your order, invoice and support.",
    answer: [
      "Every product on Optima Connect is sold and shipped by Optima Connect Pvt. Ltd. itself. That means one GST invoice, one point of contact and one return process for the whole order. You can browse the full catalog from the ",
      { text: "products page", href: "/products" },
      ".",
    ],
  },
  {
    question: "Can I get a GST invoice for my order?",
    directAnswer:
      "Yes — every order includes GST rate and HSN code details, so it's invoiced correctly for business purchases.",
    answer: [
      "Yes - every category on Optima Connect carries GST rate and HSN code information, so orders are invoiced correctly for business purchases without you having to chase anyone for paperwork afterward. This applies whether you buy a single unit or place a bulk order through an RFQ.",
    ],
  },
  {
    question: "What kind of products does Optima Connect sell?",
    directAnswer:
      "Optima Connect focuses on industrial and electrical products — power tools, wiring hardware, and precision measuring instruments.",
    answer: [
      "Optima Connect focuses on industrial and electrical buying: power tools, electrical connectors and wiring hardware, and precision measuring and testing instruments - the kind of catalog general consumer marketplaces don't carry in depth. You can browse the full breakdown from the ",
      { text: "category directory", href: "/category" },
      " or search for a specific ",
      { text: "product", href: "/products" },
      " directly.",
    ],
  },
  {
    question: "Is checkout on Optima Connect secure?",
    directAnswer:
      "Yes — checkout runs on a secured payment gateway, so your card and payment details are never stored by us.",
    answer: [
      "Yes - checkout runs on a secured payment gateway, so your card and online payment details are processed by the gateway, not stored on our servers.",
    ],
  },
  {
    question: "Is Optima Connect a marketplace?",
    directAnswer:
      "No. Optima Connect is a single company store: we stock, sell and ship every product ourselves.",
    answer: [
      "No. Optima Connect is a single company store, not a marketplace. We source, stock, invoice and ship every product ourselves, so pricing, delivery and support stay consistent across your whole order. Browse the ",
      { text: "category directory", href: "/category" },
      " to see the range.",
    ],
  },
  {
    question: "What is Optima Connect's return and refund policy?",
    directAnswer:
      "Returns are handled per Optima Connect's return policy, which covers eligible return windows and non-returnable items.",
    answer: [
      "Returns are handled per the platform's ",
      { text: "return policy", href: "/return-policy" },
      ", which covers eligible return windows and non-returnable items. If your order qualifies, you can start the process from the ",
      { text: "return page", href: "/return" },
      " directly.",
    ],
  },
  {
    question: "How long does shipping and delivery take on Optima Connect?",
    directAnswer:
      "Orders usually ship within 2-3 business days and arrive in 5-7 business days.",
    answer: [
      "Orders usually ship within 2-3 business days from our warehouse and arrive in 5-7 business days. Full shipping terms are laid out in the ",
      { text: "shipping policy", href: "/shipping-policy" },
      ", and order-specific tracking is available once your order is marked as shipped.",
    ],
  },
  {
    question: "How do I contact Optima Connect support?",
    directAnswer:
      "Reach the support team through the contact page, or check My Inquiries for order-specific responses.",
    answer: [
      "You can reach the support team through the ",
      { text: "contact page", href: "/contact" },
      ". For questions about a specific order or bulk quote, it's usually faster to check ",
      { text: "My Inquiries", href: "/my-inquiries" },
      " first, since that's where our responses are tracked.",
    ],
  },
];

const schemaFaqData: FaqEntry[] = homepageFaqData.map((faq) => ({
  question: faq.question,
  answer: faq.answer.map((segment) => (typeof segment === "string" ? segment : segment.text)).join(""),
}));

export default function FaqSection() {
  return (
    <section className="w-full py-2 sm:py-3 px-2 sm:px-4">
      <FaqSchema faqs={schemaFaqData} />
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-center mb-3 sm:mb-4 text-gray-900">
        Frequently Asked Questions
      </h2>
      <HomepageFaqAccordion faqs={homepageFaqData} />
    </section>
  );
}
