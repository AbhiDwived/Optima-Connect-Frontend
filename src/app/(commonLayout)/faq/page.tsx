import { Metadata } from "next";
import React from "react";
import FAQs from "../components/ui/FAQs/FAQs";
import { faqData } from "../components/ui/FAQs/faqData";
import FaqSchema from "../../components/seo/FaqSchema";
import SpeakableSchema from "../../components/seo/SpeakableSchema";

export const metadata: Metadata = {
  title: "Frequently Asked Questions & Buyer Help",
  description:
    "Answers to common buyer questions: choosing the right model, getting a quote, BOQ pricing, GST invoices, genuine products and calibration certificates.",
  keywords: [
    "Optima Connect FAQ",
    "frequently asked questions industrial store",
    "how to get a quote on Optima Connect",
    "quotation and payment help",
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
