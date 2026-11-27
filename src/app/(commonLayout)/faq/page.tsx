import { Metadata } from "next";
import React from "react";
import FAQs, { faqData } from "../components/ui/FAQs/FAQs";
import FaqSchema from "../../components/seo/FaqSchema";
import SpeakableSchema from "../../components/seo/SpeakableSchema";

export const metadata: Metadata = {
  title: "Frequently Asked Questions & Buyer Help",
  description:
    "Find answers to common questions about shopping, orders, GST invoices, returns, bulk quotes, and selling on Optima Connect.",
  keywords: [
    "Optima Connect FAQ",
    "frequently asked questions industrial store",
    "how to buy on Optima Connect",
    "how to sell on Optima Connect",
    "order and payment help",
    "GST invoice FAQ",
    "bulk quote inquiry FAQ",
  ],
  alternates: {
    canonical: "/faq",
  },
};

const faq = () => {
  return (
    <div>
      <FaqSchema faqs={faqData} />
      <SpeakableSchema path="/faq" cssSelectors={[".faq-question", ".faq-answer"]} />
      <FAQs></FAQs>
    </div>
  );
};

export default faq;
