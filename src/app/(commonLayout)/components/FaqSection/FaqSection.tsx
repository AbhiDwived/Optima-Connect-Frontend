import FaqSchema, { FaqEntry } from "../../../components/seo/FaqSchema";
import HomepageFaqAccordion, { HomepageFaqEntry } from "./HomepageFaqAccordion";

const homepageFaqData: HomepageFaqEntry[] = [
  {
    question: "Can I buy products directly on Optima Connect?",
    directAnswer:
      "Optima Connect works on enquiries: send an enquiry for any product and our team replies with your best price and availability.",
    answer: [
      "Optima Connect is an enquiry-based catalog. Open any product and use \"Get Best Quote\" or WhatsApp, or submit a ",
      { text: "general request for quote", href: "/request-quote" },
      ". Our team replies with the best price, stock and delivery time for your quantity, and you confirm the order directly with us.",
    ],
  },
  {
    question: "How quickly will I get a quote?",
    directAnswer:
      "Most enquiries get a reply within one business day, often sooner on WhatsApp.",
    answer: [
      "Most enquiries get a reply within one business day, and WhatsApp enquiries are usually answered sooner. You can track every enquiry and quotation you have sent from ",
      { text: "My Inquiries", href: "/my-inquiries" },
      " after logging in.",
    ],
  },
  {
    question: "Are the prices on the website final?",
    directAnswer:
      "Listed prices are indicative. Your final price depends on quantity and is confirmed in the quotation.",
    answer: [
      "Listed prices are indicative prices before GST. The final price depends on quantity, delivery location and current stock, and is confirmed in the quotation we send you. Bulk quantities usually get a better rate.",
    ],
  },
  {
    question: "Will I get a GST invoice?",
    directAnswer:
      "Yes. Every confirmed order is invoiced by Optima Connect Pvt. Ltd. with GST and HSN details.",
    answer: [
      "Yes. Every confirmed order is invoiced by Optima Connect Pvt. Ltd. with the correct GST rate and HSN code, so it works for business purchases and input tax credit.",
    ],
  },
  {
    question: "What kind of products does Optima Connect supply?",
    directAnswer:
      "Industrial and electrical products: power tools, test and measuring instruments, wiring hardware and more.",
    answer: [
      "Optima Connect supplies industrial and electrical products: power tools, electrical connectors and wiring hardware, and precision measuring and testing instruments. Browse the ",
      { text: "category directory", href: "/category" },
      " or search for a specific ",
      { text: "product", href: "/products" },
      ".",
    ],
  },
  {
    question: "Who supplies the products?",
    directAnswer:
      "Every product is supplied directly by Optima Connect Pvt. Ltd., Ghaziabad.",
    answer: [
      "Every product is supplied directly by Optima Connect Pvt. Ltd. from Ghaziabad, sourced from brands and authorised distributors. See the ",
      { text: "brands we stock", href: "/brand" },
      ".",
    ],
  },
  {
    question: "How do I contact Optima Connect?",
    directAnswer:
      "Call or WhatsApp +91 98182 30418, or use the contact page.",
    answer: [
      "Call or WhatsApp +91 98182 30418, or write to us through the ",
      { text: "contact page", href: "/contact" },
      ".",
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
