"use client";

import React from "react";
import { Plus, Trash2, HelpCircle } from "lucide-react";
import { ContentFaqItem, PageContentData } from "./contentData";

interface ContentFaqEditorProps {
  data: PageContentData;
  onChange: (updated: PageContentData) => void;
}

export default function ContentFaqEditor({ data, onChange }: ContentFaqEditorProps) {
  const handleFaqChange = (index: number, field: keyof ContentFaqItem, val: any) => {
    const updated = [...data.faqs];
    updated[index] = { ...updated[index], [field]: val };
    onChange({ ...data, faqs: updated });
  };

  const addFaq = () => {
    const newFaq: ContentFaqItem = {
      id: `faq-${Date.now()}`,
      question: "How do I choose the right specifications on this page?",
      directAnswer: "Compare the technical specifications, certifications, and seller warranties across listed items.",
      detail: "Check stock availability and lead times for bulk delivery before placing an order.",
    };
    onChange({ ...data, faqs: [newFaq, ...data.faqs] });
  };

  const removeFaq = (index: number) => {
    const updated = data.faqs.filter((_, i) => i !== index);
    onChange({ ...data, faqs: updated });
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
        <div>
          <h2 className="text-base font-bold text-gray-800 flex items-center gap-2">
            <HelpCircle size={18} className="text-[#F6550C]" />
            <span>Frequently Asked Questions (FAQ) Manager</span>
          </h2>
        </div>

        <button
          type="button"
          onClick={addFaq}
          className="px-3 py-1.5 text-xs font-semibold bg-gradient-to-r from-[#F6550C] to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-lg inline-flex items-center gap-1.5 shadow-sm shadow-orange-500/20 transition"
        >
          <Plus size={14} /> Add New FAQ
        </button>
      </div>

      <div className="space-y-4">
        {data.faqs.map((faq, idx) => (
          <div
            key={faq.id || idx}
            className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={faq.question}
                onChange={(e) => handleFaqChange(idx, "question", e.target.value)}
                placeholder="Question"
                className="w-full text-xs font-bold text-gray-900 bg-white border border-gray-300 rounded px-3 py-1.5 outline-none"
              />
              <button
                type="button"
                onClick={() => removeFaq(idx)}
                className="p-1 text-gray-400 hover:text-red-500"
              >
                <Trash2 size={15} />
              </button>
            </div>
            <textarea
              rows={2}
              value={faq.directAnswer}
              onChange={(e) => handleFaqChange(idx, "directAnswer", e.target.value)}
              placeholder="Answer"
              className="w-full text-xs text-gray-800 bg-white border border-gray-300 rounded p-2 outline-none"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
