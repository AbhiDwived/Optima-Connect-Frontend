"use client";

import { useState } from "react";
import Link from "next/link";

export const faqData = [
    {
      question: "What is Optima Connect?",
      answer:
        "Optima Connect Pvt. Ltd. is an industrial supplier from Ghaziabad. This website is our product catalog: browse tools, test instruments, hardware and safety equipment, then send us an enquiry for the best price.",
    },
    {
      question: "How do I order a product?",
      answer:
        "Open the product and click \"Get Best Quote\" or send a WhatsApp enquiry with the quantity you need. Our team replies with the final price, stock and delivery time, and confirms the order with you directly.",
    },
    {
      question: "How do I pay?",
      answer:
        "Once you accept our quotation, we share a proforma invoice. Payment is made by bank transfer (NEFT/RTGS/IMPS) or UPI to Optima Connect Pvt. Ltd. Every order comes with a GST tax invoice.",
    },
    {
      question: "How quickly will I get a quote?",
      answer:
        "Most enquiries are answered within one business day, and WhatsApp enquiries are usually faster. Logged-in customers can see all their enquiries and quotations under My Inquiries.",
    },
    {
      question: "Are the prices on the website final?",
      answer:
        "Listed prices are indicative and exclude GST. The final price depends on quantity, location and stock, and is confirmed in your quotation.",
    },
    {
      question: "How can I contact customer support?",
      answer:
        "You can reach our team by email at info@optimaconnect.in or by calling or WhatsApp on +91 9818230418."
    },
  ];

const FAQs = () => {
  const [open, setOpen] = useState<number | null>(null);

  const toggleOpen = (index: number) => {
    setOpen(open === index ? null : index);
  };

  const faqs = faqData;

  return (
    <section className="bg-white min-h-screen py-6 sm:py-10">
      <div className="max-w-5xl mx-auto px-4 md:px-8">
        {/* Visual Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="text-xs sm:text-sm text-gray-500 mb-6 flex items-center gap-1.5"
        >
          <Link href="/" className="hover:text-orange-600 transition-colors">
            Home
          </Link>
          <span className="text-gray-400">/</span>
          <span className="text-gray-900 font-medium">FAQs</span>
        </nav>

        <h1 className="text-3xl sm:text-4xl font-bold text-center text-[#0A3D62] mb-8 sm:mb-10">
          Frequently Asked Questions
        </h1>

        <div className="space-y-4">
          {faqs.map((faq, index) => (
            <div key={index} className="bg-white shadow-lg rounded-2xl p-6">
              <button
                onClick={() => toggleOpen(index)}
                className="faq-question w-full text-left text-2xl font-semibold text-[#0A3D62] flex justify-between items-center"
              >
                {faq.question}
                <span>
                  {open === index ? (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-6 w-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M6 9l6 6 6-6"
                      />
                    </svg>
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-6 w-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  )}
                </span>
              </button>
              <p
                className={`faq-answer text-[#4B4B4B] leading-relaxed mt-4 ${
                  open === index ? "" : "hidden"
                }`}
              >
                {faq.answer}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FAQs;
