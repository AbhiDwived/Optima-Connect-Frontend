"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronDown, ExternalLink, HelpCircle } from "lucide-react";
import { PageContentData } from "./contentData";
import { sanitizeHtml } from "@/lib/utils/sanitizeHtml";

interface ContentLivePreviewProps {
  content: PageContentData;
}

export default function ContentLivePreview({ content }: ContentLivePreviewProps) {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const toggleFaq = (idx: number) => {
    setOpenFaqIndex(openFaqIndex === idx ? null : idx);
  };

  const isMainDirectory = content.targetSlug === "main-directory";
  const liveUrl = isMainDirectory ? "/category" : `/category/${content.targetSlug}`;

  const isHtml = (str?: string) => Boolean(str && /<[a-z][\s\S]*>/i.test(str));

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="bg-gray-100 border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <span className="text-xs text-gray-500 font-mono">https://optimaconnect.in{liveUrl}</span>
        <Link
          href={liveUrl}
          target="_blank"
          className="px-3 py-1 text-xs font-semibold rounded-md bg-gradient-to-r from-[#F6550C] to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white inline-flex items-center gap-1 transition shadow-xs"
        >
          Open Live <ExternalLink size={12} />
        </Link>
      </div>

      <div className="p-6 space-y-8 bg-[#fafafa]">
        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm space-y-4">
          <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-[#F6550C] text-xs font-bold uppercase">
            {content.heroBadge || "Content Preview"}
          </span>
          <h1 className="text-2xl font-bold text-gray-900">{content.heroTitle}</h1>
          {isHtml(content.heroDescription) ? (
            <div
              className="text-sm text-gray-700 leading-relaxed max-w-4xl dynamic-rich-text"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(content.heroDescription) }}
            />
          ) : (
            <p className="text-sm text-gray-700 leading-relaxed max-w-4xl">{content.heroDescription}</p>
          )}
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm space-y-6">
          <h2 className="text-lg font-bold text-gray-900">{content.overviewTitle}</h2>
          {isHtml(content.whatIsSectionText) ? (
            <div
              className="text-sm text-gray-700 leading-relaxed dynamic-rich-text"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(content.whatIsSectionText) }}
            />
          ) : (
            <p className="text-sm text-gray-700 leading-relaxed">{content.whatIsSectionText}</p>
          )}

          <div className="space-y-3 pt-4 border-t border-gray-100">
            <h3 className="text-base font-bold text-gray-900">Frequently Asked Questions</h3>
            <div className="space-y-2">
              {content.faqs.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={faq.id || idx} className="border border-gray-200 rounded-lg overflow-hidden">
                    <button
                      onClick={() => toggleFaq(idx)}
                      className="w-full text-left px-4 py-3 bg-white hover:bg-gray-50 flex items-center justify-between gap-3 text-sm font-semibold text-gray-900"
                    >
                      <div className="flex items-center gap-2">
                        <HelpCircle size={15} className="text-[#F6550C] shrink-0" />
                        <span>{faq.question}</span>
                      </div>
                      <ChevronDown
                        size={16}
                        className={`text-gray-400 transition-transform ${isOpen ? "rotate-180 text-[#F6550C]" : ""}`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4 pt-1 bg-gray-50 border-t border-gray-100 text-xs text-gray-700 category-faq-answer">
                        {isHtml(faq.directAnswer) ? (
                          <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(faq.directAnswer) }} />
                        ) : (
                          faq.directAnswer
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
