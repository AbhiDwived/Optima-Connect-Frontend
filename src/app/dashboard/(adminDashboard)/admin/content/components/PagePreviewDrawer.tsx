"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  X,
  ExternalLink,
  HelpCircle,
  ChevronDown,
  Globe,
  Search,
  Code,
  FileText,
  Copy,
  Check,
  Edit3,
  Smartphone,
  Monitor,
  CheckCircle2,
  AlertTriangle,
  Folder,
  Tag,
  Store,
  Package,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { PageContentFormData, formatDateTimeDisplay } from "./AddPageContentModal";
import { sanitizeHtml } from "@/lib/utils/sanitizeHtml";

interface PagePreviewDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  item: PageContentFormData | null;
  onEdit: (item: PageContentFormData) => void;
}

type TPreviewTab = "serp" | "top" | "bottom" | "faqs" | "schema";

export default function PagePreviewDrawer({
  isOpen,
  onClose,
  item,
  onEdit,
}: PagePreviewDrawerProps) {
  const [activeTab, setActiveTab] = useState<TPreviewTab>("serp");
  const [serpDevice, setSerpDevice] = useState<"desktop" | "mobile">("desktop");
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [hasCopiedSchema, setHasCopiedSchema] = useState(false);

  if (!isOpen || !item) return null;

  const route = item.route.startsWith("/") ? item.route : `/${item.route}`;
  const fullUrl = `https://www.optimaconnect.in${route}`;
  const cleanRouteSegments = route.replace(/^\//, "").split("/").filter(Boolean);

  const getRouteIcon = (r: string) => {
    if (r.startsWith("/category")) return <Folder size={14} className="text-orange-600" />;
    if (r.startsWith("/brand")) return <Tag size={14} className="text-blue-600" />;
    if (r.startsWith("/stores")) return <Store size={14} className="text-purple-600" />;
    if (r.startsWith("/product")) return <Package size={14} className="text-emerald-600" />;
    return <Globe size={14} className="text-gray-500" />;
  };

  const getWordCount = (htmlText?: string) => {
    if (!htmlText) return 0;
    const plain = htmlText.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (!plain) return 0;
    return plain.split(/\s+/).length;
  };

  const topWordCount = getWordCount(item.topContent);
  const bottomWordCount = getWordCount(item.bottomContent);

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: (item.faqs || []).map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer.replace(/<[^>]+>/g, " ").trim(),
      },
    })),
  };

  const handleCopySchema = () => {
    navigator.clipboard.writeText(JSON.stringify(faqSchema, null, 2));
    setHasCopiedSchema(true);
    toast.success("FAQ Schema copied to clipboard!");
    setTimeout(() => setHasCopiedSchema(false), 2000);
  };

  const isHtml = (str?: string) => Boolean(str && /<[a-z][\s\S]*>/i.test(str));

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/50 backdrop-blur-xs flex justify-end transition-opacity animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col border-l border-gray-200 animate-in slide-in-from-right duration-200">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-gray-200 bg-white sticky top-0 z-10 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 bg-gray-100 rounded-lg shrink-0">
              {getRouteIcon(item.route)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-gray-900 bg-gray-100 px-2.5 py-0.5 rounded-md border border-gray-200 truncate">
                  {item.route}
                </span>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                    item.status === "Published"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : item.status === "Review"
                      ? "bg-blue-50 text-blue-700 border-blue-200"
                      : item.status === "Archived"
                      ? "bg-amber-50 text-amber-700 border-amber-200"
                      : "bg-gray-100 text-gray-700 border-gray-200"
                  }`}
                >
                  {item.status}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5 truncate">
                {item.metaTitle || "No Meta Title set"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href={route}
              target="_blank"
              className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1.5 transition shadow-2xs"
            >
              <ExternalLink size={13} /> Open Live
            </Link>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition"
              title="Close drawer"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 px-6 bg-gray-50/80 border-b border-gray-200 overflow-x-auto shrink-0">
          <button
            onClick={() => setActiveTab("serp")}
            className={`px-3.5 py-2.5 text-xs font-bold border-b-2 flex items-center gap-1.5 transition whitespace-nowrap ${
              activeTab === "serp"
                ? "border-[#F6550C] text-[#F6550C]"
                : "border-transparent text-gray-500 hover:text-gray-900"
            }`}
          >
            <Search size={14} /> Google SERP
          </button>
          <button
            onClick={() => setActiveTab("top")}
            className={`px-3.5 py-2.5 text-xs font-bold border-b-2 flex items-center gap-1.5 transition whitespace-nowrap ${
              activeTab === "top"
                ? "border-[#F6550C] text-[#F6550C]"
                : "border-transparent text-gray-500 hover:text-gray-900"
            }`}
          >
            <FileText size={14} /> Top Intro ({topWordCount}w)
          </button>
          <button
            onClick={() => setActiveTab("bottom")}
            className={`px-3.5 py-2.5 text-xs font-bold border-b-2 flex items-center gap-1.5 transition whitespace-nowrap ${
              activeTab === "bottom"
                ? "border-[#F6550C] text-[#F6550C]"
                : "border-transparent text-gray-500 hover:text-gray-900"
            }`}
          >
            <FileText size={14} /> Procurement Guide ({bottomWordCount}w)
          </button>
          <button
            onClick={() => setActiveTab("faqs")}
            className={`px-3.5 py-2.5 text-xs font-bold border-b-2 flex items-center gap-1.5 transition whitespace-nowrap ${
              activeTab === "faqs"
                ? "border-[#F6550C] text-[#F6550C]"
                : "border-transparent text-gray-500 hover:text-gray-900"
            }`}
          >
            <HelpCircle size={14} /> FAQs ({item.faqs?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab("schema")}
            className={`px-3.5 py-2.5 text-xs font-bold border-b-2 flex items-center gap-1.5 transition whitespace-nowrap ${
              activeTab === "schema"
                ? "border-[#F6550C] text-[#F6550C]"
                : "border-transparent text-gray-500 hover:text-gray-900"
            }`}
          >
            <Code size={14} /> JSON-LD Schema
          </button>
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-gray-50/50">
          {/* 1. Google SERP Preview */}
          {activeTab === "serp" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-gray-900">Google Search Snippet Simulation</h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    How this page will appear in Google organic search results.
                  </p>
                </div>
                <div className="flex items-center bg-gray-200/80 p-0.5 rounded-lg text-xs">
                  <button
                    onClick={() => setSerpDevice("desktop")}
                    className={`px-2.5 py-1 rounded-md flex items-center gap-1 font-semibold transition ${
                      serpDevice === "desktop"
                        ? "bg-white text-gray-900 shadow-2xs"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    <Monitor size={12} /> Desktop
                  </button>
                  <button
                    onClick={() => setSerpDevice("mobile")}
                    className={`px-2.5 py-1 rounded-md flex items-center gap-1 font-semibold transition ${
                      serpDevice === "mobile"
                        ? "bg-white text-gray-900 shadow-2xs"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    <Smartphone size={12} /> Mobile
                  </button>
                </div>
              </div>

              {/* SERP Card Box */}
              <div
                className={`bg-white rounded-xl border border-gray-200 p-5 shadow-xs transition-all ${
                  serpDevice === "mobile" ? "max-w-sm mx-auto" : "w-full"
                }`}
              >
                {/* Search Result URL & Breadcrumb */}
                <div className="flex items-center gap-2 mb-1.5">
                  <div className="w-6 h-6 rounded-full bg-orange-600 text-white flex items-center justify-center text-[10px] font-black shrink-0">
                    IG
                  </div>
                  <div className="text-xs leading-none">
                    <span className="text-gray-900 font-semibold block">Optima Connect India</span>
                    <span className="text-gray-500 text-[11px] block truncate font-mono">
                      https://www.optimaconnect.in › {cleanRouteSegments.join(" › ")}
                    </span>
                  </div>
                </div>

                {/* Search Result Title */}
                <h4 className="text-[#1a0dab] hover:underline cursor-pointer text-base sm:text-lg font-medium leading-snug line-clamp-2">
                  {item.metaTitle || `${route} | Optima Connect India`}
                </h4>

                {/* Search Result Description */}
                <p className="text-[#4d5156] text-xs sm:text-sm mt-1.5 leading-relaxed line-clamp-3">
                  {item.metaDescription ||
                    "Browse verified industrial tools, equipment, and commercial supplies on Optima Connect India. Find genuine sellers, wholesale rates, and fast shipping."}
                </p>

                {/* Sitelinks / FAQ rich snippet snippet */}
                {item.faqs && item.faqs.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-100 space-y-1.5">
                    <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                      Rich Snippet FAQ Accordions:
                    </span>
                    {item.faqs.slice(0, 2).map((faq, i) => (
                      <div key={i} className="text-xs text-gray-700 flex items-center gap-1.5">
                        <span className="text-orange-600 font-bold">›</span>
                        <span className="font-semibold truncate">{faq.question}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* SERP Diagnostics Checklist */}
              <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-800">
                  SEO Health &amp; Length Audit
                </h4>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between py-1.5 border-b border-gray-100">
                    <span className="text-gray-600 flex items-center gap-1.5">
                      {item.metaTitle && item.metaTitle.length <= 60 ? (
                        <CheckCircle2 size={14} className="text-emerald-600" />
                      ) : (
                        <AlertTriangle size={14} className="text-amber-500" />
                      )}
                      Meta Title Length
                    </span>
                    <span
                      className={`font-mono font-semibold ${
                        item.metaTitle?.length > 60
                          ? "text-red-600"
                          : item.metaTitle?.length >= 30
                          ? "text-emerald-700"
                          : "text-amber-600"
                      }`}
                    >
                      {item.metaTitle?.length || 0} / 60 characters
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-1.5 border-b border-gray-100">
                    <span className="text-gray-600 flex items-center gap-1.5">
                      {item.metaDescription && item.metaDescription.length <= 160 ? (
                        <CheckCircle2 size={14} className="text-emerald-600" />
                      ) : (
                        <AlertTriangle size={14} className="text-amber-500" />
                      )}
                      Meta Description Length
                    </span>
                    <span
                      className={`font-mono font-semibold ${
                        item.metaDescription?.length > 160
                          ? "text-red-600"
                          : item.metaDescription?.length >= 70
                          ? "text-emerald-700"
                          : "text-amber-600"
                      }`}
                    >
                      {item.metaDescription?.length || 0} / 160 characters
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-1.5 border-b border-gray-100">
                    <span className="text-gray-600 flex items-center gap-1.5">
                      {item.metaKeywords ? (
                        <CheckCircle2 size={14} className="text-emerald-600" />
                      ) : (
                        <AlertTriangle size={14} className="text-gray-400" />
                      )}
                      Meta Keywords
                    </span>
                    <span className="text-gray-700 truncate max-w-xs text-right">
                      {item.metaKeywords || "None specified"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-1.5">
                    <span className="text-gray-600 flex items-center gap-1.5">
                      <CheckCircle2 size={14} className="text-emerald-600" /> Canonical URL
                    </span>
                    <span className="font-mono text-gray-700 truncate max-w-xs">{fullUrl}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. Top Content Preview */}
          {activeTab === "top" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-gray-900">Hero &amp; Top Introduction</h3>
                  <p className="text-xs text-gray-500">Rendered above product grid / listing.</p>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-orange-50 text-[#F6550C] text-xs font-bold border border-orange-200">
                  {topWordCount} words
                </span>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs space-y-3">
                <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-[#F6550C] text-[10px] font-bold uppercase tracking-wider">
                  Top Introduction
                </span>
                <h2 className="text-xl font-bold text-gray-900">
                  {item.metaTitle?.split("–")[0]?.trim() || item.metaTitle || route}
                </h2>
                {item.topContent ? (
                  isHtml(item.topContent) ? (
                    <div
                      className="text-xs sm:text-sm text-gray-700 leading-relaxed dynamic-rich-text prose max-w-none"
                      dangerouslySetInnerHTML={{ __html: sanitizeHtml(item.topContent) }}
                    />
                  ) : (
                    <p className="text-xs sm:text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                      {item.topContent}
                    </p>
                  )
                ) : (
                  <p className="text-xs text-gray-400 italic">No top content configured for this route.</p>
                )}
              </div>
            </div>
          )}

          {/* 3. Bottom Guide Preview */}
          {activeTab === "bottom" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-gray-900">
                    {item.bottomTitle || "Procurement Overview & Buyer Guide"}
                  </h3>
                  <p className="text-xs text-gray-500">Rendered below catalog / listings.</p>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200">
                  {bottomWordCount} words
                </span>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs space-y-4">
                <h3 className="text-lg font-bold text-gray-900">
                  {item.bottomTitle || "Procurement Overview & Buyer Guide"}
                </h3>
                {item.bottomContent ? (
                  isHtml(item.bottomContent) ? (
                    <div
                      className="text-xs sm:text-sm text-gray-700 leading-relaxed dynamic-rich-text prose max-w-none"
                      dangerouslySetInnerHTML={{ __html: sanitizeHtml(item.bottomContent) }}
                    />
                  ) : (
                    <p className="text-xs sm:text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                      {item.bottomContent}
                    </p>
                  )
                ) : (
                  <p className="text-xs text-gray-400 italic">No bottom guide configured for this route.</p>
                )}
              </div>
            </div>
          )}

          {/* 4. FAQs Preview */}
          {activeTab === "faqs" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-gray-900">
                    Frequently Asked Questions ({item.faqs?.length || 0})
                  </h3>
                  <p className="text-xs text-gray-500">Live preview of accordion answers.</p>
                </div>
              </div>

              {item.faqs && item.faqs.length > 0 ? (
                <div className="space-y-2.5">
                  {item.faqs.map((faq, idx) => {
                    const isOpen = openFaqIndex === idx;
                    return (
                      <div
                        key={faq.id || idx}
                        className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-2xs"
                      >
                        <button
                          type="button"
                          onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                          className="w-full text-left px-4 py-3 bg-white hover:bg-gray-50 flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold text-gray-900 transition"
                        >
                          <div className="flex items-center gap-2.5">
                            <HelpCircle size={15} className="text-[#F6550C] shrink-0" />
                            <span>{faq.question}</span>
                          </div>
                          <ChevronDown
                            size={16}
                            className={`text-gray-400 transition-transform ${
                              isOpen ? "rotate-180 text-[#F6550C]" : ""
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="px-4 pb-4 pt-1 bg-gray-50/70 border-t border-gray-100 text-xs text-gray-700 leading-relaxed">
                            {isHtml(faq.answer) ? (
                              <div
                                dangerouslySetInnerHTML={{ __html: sanitizeHtml(faq.answer) }}
                              />
                            ) : (
                              <p className="whitespace-pre-wrap">{faq.answer}</p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-xs text-gray-400">
                  No FAQs added for this page route yet.
                </div>
              )}
            </div>
          )}

          {/* 5. Schema JSON-LD */}
          {activeTab === "schema" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-gray-900">Schema.org FAQPage JSON-LD</h3>
                  <p className="text-xs text-gray-500">
                    Ready to copy or inject into your page &lt;head&gt; for Google Rich Results.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopySchema}
                  className="px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 transition shadow-2xs"
                >
                  {hasCopiedSchema ? (
                    <>
                      <Check size={13} className="text-emerald-400" /> Copied!
                    </>
                  ) : (
                    <>
                      <Copy size={13} /> Copy JSON-LD
                    </>
                  )}
                </button>
              </div>

              <div className="bg-gray-950 text-gray-100 rounded-xl p-4 font-mono text-[11px] overflow-x-auto shadow-inner border border-gray-800 leading-relaxed">
                <pre>{JSON.stringify(faqSchema, null, 2)}</pre>
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="px-6 py-4 border-t border-gray-200 bg-white sticky bottom-0 z-10 flex items-center justify-between">
          <div className="text-[11px] text-gray-400">
            Updated: {formatDateTimeDisplay(item.updatedAt || item.createdAt)}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-100 transition"
            >
              Close
            </button>
            <button
              onClick={() => {
                onClose();
                onEdit(item);
              }}
              className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#F6550C] to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm shadow-orange-500/20 transition"
            >
              <Edit3 size={14} /> Edit This Content
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
