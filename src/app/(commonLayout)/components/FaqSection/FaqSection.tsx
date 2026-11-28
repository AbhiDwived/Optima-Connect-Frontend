import FaqSchema, { FaqEntry } from "../../../components/seo/FaqSchema";
import HomepageFaqAccordion, { HomepageFaqEntry } from "./HomepageFaqAccordion";

const homepageFaqData: HomepageFaqEntry[] = [
  {
    question: "I don't know the exact model I need. Can you help me choose?",
    directAnswer:
      "Yes. Tell us what you want to measure, test or repair and your budget, and we suggest suitable models.",
    answer: [
      "Many buyers know the job but not the part number. Send us the application, the range you work in (for example voltage, current or measuring size) and your budget through \"Get Best Quote\" or WhatsApp. Our team shortlists suitable models, explains the difference between them and quotes the one that fits. You can also browse by ",
      { text: "category", href: "/category" },
      " to compare options yourself.",
    ],
  },
  {
    question: "How do I buy if there is no cart or checkout?",
    directAnswer:
      "Send an enquiry from the product page; we reply with a quotation and supply the order once you confirm.",
    answer: [
      "Optima Connect works on quotations so you always get the right price for your quantity. Click \"Get Best Quote\" or WhatsApp on any product, or send a full list through our ",
      { text: "request for quote", href: "/request-quote" },
      " form. We confirm price, stock and dispatch, you approve the quotation, and the order is supplied with a GST invoice.",
    ],
  },
  {
    question: "The prices are shown on the site. Why should I still ask for a quote?",
    directAnswer:
      "The listed price helps you plan; the quote gives your final price for the quantity you need.",
    answer: [
      "Every product shows its MRP, our price and the GST rate so you can compare models and set a budget before contacting anyone. Your final price depends on quantity, stock and delivery location, and is confirmed in the quotation. Larger quantities usually get a better rate.",
    ],
  },
  {
    question: "I need many different items. Do I have to enquire for each one separately?",
    directAnswer:
      "No. Send the whole list or BOQ once and get one consolidated quotation.",
    answer: [
      "For maintenance shutdowns, lab setups or project BOQs, share the full list through the ",
      { text: "request for quote", href: "/request-quote" },
      " form or on WhatsApp. We price it line by line, suggest alternatives where something is unavailable, and send one quotation that is easy to compare and approve.",
    ],
  },
  {
    question: "How can I be sure I'm getting a genuine product?",
    directAnswer:
      "We source from the brands and their authorised distributors and supply the manufacturer's packaging and documentation.",
    answer: [
      "Look-alike and grey-market instruments can give wrong readings and lose their warranty. Optima Connect sources from brands and authorised distributors, and we share model and warranty details before you order. See the ",
      { text: "brands we work with", href: "/brand" },
      ".",
    ],
  },
  {
    question: "Will I get a GST invoice that my accounts team can use?",
    directAnswer:
      "Yes. Every confirmed order is billed by Optima Connect Pvt. Ltd. with GST rate and HSN code.",
    answer: [
      "Share your GSTIN and billing details with your enquiry. The quotation and the GST tax invoice will carry them, along with the HSN code and tax rate for each item, so you can claim input tax credit and match the invoice with your purchase order.",
    ],
  },
  {
    question: "My instrument needs a calibration certificate for an audit. Can you confirm that before I order?",
    directAnswer:
      "Yes. Mention it in your enquiry and we confirm what documentation comes with the model.",
    answer: [
      "Some models ship with a factory test or calibration certificate and others do not. Tell us your requirement when you ask for a quote, and we confirm exactly what is supplied with the model you choose, so there are no surprises during an audit.",
    ],
  },
  {
    question: "How do I reach your team quickly?",
    directAnswer:
      "Call or WhatsApp +91 98182 30418, or use the contact page.",
    answer: [
      "Call or WhatsApp +91 98182 30418 for the fastest reply, or write to us through the ",
      { text: "contact page", href: "/contact" },
      ". Logged-in customers can also follow every enquiry and quotation under ",
      { text: "My Inquiries", href: "/my-inquiries" },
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
