"use client";

import { useState } from "react";
import Link from "next/link";

export type AnswerSegment = string | { text: string; href: string };

export interface HomepageFaqEntry {
  question: string;
  answer: AnswerSegment[];
  directAnswer: string;
}

export default function HomepageFaqAccordion({ faqs }: { faqs: HomepageFaqEntry[] }) {
  const [open, setOpen] = useState<number | null>(0);

  const toggleOpen = (index: number) => {
    setOpen(open === index ? null : index);
  };

  return (
    <div className="space-y-2 sm:space-y-2.5">
      {faqs.map((faq, index) => (
        <div key={index} className="w-full bg-white border border-gray-200 shadow-sm rounded-lg px-3.5 py-2.5 sm:px-4 sm:py-3">
          <button
            onClick={() => toggleOpen(index)}
            className="w-full py-1 text-left text-sm sm:text-base font-semibold tracking-tight text-gray-900 flex justify-between items-center gap-3 cursor-pointer"
            aria-expanded={open === index}
          >
            <h3 className="font-semibold text-sm sm:text-base tracking-tight text-gray-900 m-0 p-0">{faq.question}</h3>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className={`h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-gray-500 transition-transform duration-200 ${
                open === index ? "rotate-180" : ""
              }`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          <div
            className={`text-xs sm:text-sm text-gray-700 leading-relaxed ${
              open === index ? "mt-2 pt-2 border-t border-gray-100 block" : "hidden"
            }`}
          >
            <p className="mb-1 text-gray-900 font-medium">
              <strong className="font-semibold text-gray-900">Answer:</strong> {faq.directAnswer}
            </p>
            <p className="text-gray-700">
              {faq.answer.map((segment, segIndex) =>
                typeof segment === "string" ? (
                  <span key={segIndex}>{segment}</span>
                ) : (
                  <Link
                    key={segIndex}
                    href={segment.href}
                    style={{ textDecoration: "underline" }}
                    className="font-bold text-[#0A3D62] underline underline-offset-4 decoration-[#0A3D62] hover:text-[#002040] transition-colors"
                  >
                    {segment.text}
                  </Link>
                )
              )}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
