"use client";

import React, { useState } from "react";
import { HiQuestionMarkCircle, HiReply } from "react-icons/hi";
import { buildWhatsAppUrl } from "@/lib/constants/contact";

interface QAItem {
  id: string;
  question: string;
  answer: string;
}

interface ProductQAProps {
  productId: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  product?: any;
}

/**
 * Common buyer questions for this product, answered for how Optima Connect works
 * (quote-based, single supplier, GST invoice). "Ask Question" sends the question to our
 * team on WhatsApp with the product link, so it actually reaches someone.
 */
const ProductQA: React.FC<ProductQAProps> = ({ product }) => {
  const [newQuestion, setNewQuestion] = useState("");
  const [showAskForm, setShowAskForm] = useState(false);

  const items: QAItem[] = React.useMemo(() => {
    if (!product) return [];
    const name: string = product.name || "this product";
    const brand: string = product.brand || "the brand";
    const stock = Number(product.stockQuantity || 0);
    const list: QAItem[] = [
      {
        id: "fit",
        question: `How do I know the ${name} is right for my work?`,
        answer: `Check the specifications on this page against what you need to measure, test or repair (range, accuracy, power or size). If you are unsure, tap "Get Best Quote" or WhatsApp and tell us your application; our team will confirm whether this model fits or suggest a better one.`,
      },
      {
        id: "price",
        question: "What will I pay for my quantity?",
        answer: `The price shown is per unit, before GST. For your final price, send your quantity with "Get Best Quote"; larger quantities usually get a better rate, and the quotation also confirms GST and freight to your location.`,
      },
      {
        id: "stock",
        question: "Is it in stock, and how soon can it be dispatched?",
        answer:
          stock > 0
            ? "It is currently listed as in stock. The exact dispatch time for your location is confirmed in your quotation."
            : "It is currently listed as out of stock. Send an enquiry and we will tell you the expected availability or suggest an equivalent model.",
      },
      {
        id: "genuine",
        question: `Is this a genuine ${brand} product with warranty?`,
        answer: `Yes. We source from ${brand} and its authorised distributors and supply it in the original packaging.${
          product.warranty && typeof product.warranty === "string" && !/n\/a/i.test(product.warranty)
            ? ` Listed warranty: ${product.warranty}.`
            : " Warranty is as per the manufacturer; ask us for the exact terms before ordering."
        }`,
      },
      {
        id: "docs",
        question: "Will I get a GST invoice, datasheet or test certificate?",
        answer:
          "Every confirmed order is billed by Optima Connect Pvt. Ltd. with a GST tax invoice. If you need the datasheet, a calibration or test certificate, or other documents for approval or audit, mention it in your enquiry and we confirm what is supplied with this model.",
      },
    ];
    return list;
  }, [product]);

  const askOnWhatsApp = () => {
    const q = newQuestion.trim();
    if (!q) return;
    const link = typeof window !== "undefined" ? window.location.href : "";
    const msg = `Hi Optima Connect, I have a question about ${product?.name || "a product"}:\n${q}\n${link}`;
    window.open(buildWhatsAppUrl(msg), "_blank", "noopener,noreferrer");
    setNewQuestion("");
    setShowAskForm(false);
  };

  return (
    <div className="mt-8 bg-white p-4 sm:p-6 border border-gray-200 rounded-lg shadow-md">
      <div className="flex items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2">
          <HiQuestionMarkCircle className="w-5 h-5 text-navy-600 shrink-0" />
          <h2 className="text-lg sm:text-xl font-bold text-gray-800">Questions & Answers</h2>
        </div>
        <button
          onClick={() => setShowAskForm(!showAskForm)}
          className="px-3 sm:px-4 py-2 bg-navy-600 text-white text-sm rounded-lg hover:bg-navy-700 transition-colors shrink-0"
        >
          Ask Question
        </button>
      </div>

      {showAskForm && (
        <div className="mb-6 p-4 bg-gray-50 rounded-lg">
          <textarea
            value={newQuestion}
            onChange={(e) => setNewQuestion(e.target.value)}
            placeholder="Ask your question about this product..."
            className="w-full p-3 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-navy-500 focus:border-navy-500"
            rows={3}
          />
          <p className="text-xs text-gray-500 mt-1">Your question opens in WhatsApp with this product link, and our team replies there.</p>
          <div className="flex gap-2 mt-3">
            <button onClick={askOnWhatsApp} className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700">
              Send on WhatsApp
            </button>
            <button onClick={() => setShowAskForm(false)} className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50">
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="space-y-5">
        {items.map((qa) => (
          <div key={qa.id} className="border-b border-gray-100 pb-4 last:border-0 last:pb-0">
            <p className="font-semibold text-gray-800 mb-2">Q: {qa.question}</p>
            <div className="ml-2 sm:ml-4 p-3 bg-green-50/50 border border-green-100 rounded">
              <div className="flex items-start gap-2">
                <HiReply className="w-4 h-4 text-green-600 mt-1 shrink-0" />
                <p className="text-gray-700 text-sm">{qa.answer}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProductQA;
