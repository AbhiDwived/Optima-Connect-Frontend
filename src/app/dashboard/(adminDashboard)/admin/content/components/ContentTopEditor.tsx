"use client";

import React from "react";
import dynamic from "next/dynamic";
import { Plus, Trash2, Sparkles } from "lucide-react";
import { PageContentData } from "./contentData";

const RichTextEditor = dynamic(() => import("./RichTextEditor"), {
  ssr: false,
  loading: () => (
    <div className="p-8 text-center text-xs text-gray-400 bg-gray-50 rounded-xl border border-gray-200 animate-pulse">
      Loading rich editor...
    </div>
  ),
});

interface ContentTopEditorProps {
  data: PageContentData;
  onChange: (updated: PageContentData) => void;
}

export default function ContentTopEditor({ data, onChange }: ContentTopEditorProps) {
  const handleHighlightChange = (index: number, val: string) => {
    const updated = [...data.topHighlights];
    updated[index] = val;
    onChange({ ...data, topHighlights: updated });
  };

  const addHighlight = () => {
    onChange({
      ...data,
      topHighlights: [...data.topHighlights, "New USP / Value Proposition"],
    });
  };

  const removeHighlight = (index: number) => {
    const updated = data.topHighlights.filter((_, i) => i !== index);
    onChange({ ...data, topHighlights: updated });
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
        <div>
          <h2 className="text-base font-bold text-gray-800 flex items-center gap-2">
            <span>🔝 Top Content (Hero, Header &amp; USPs)</span>
          </h2>
          <p className="text-xs text-gray-500">
            Displayed at the top of the page above products and listings.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-gray-700">
            Page / Hero Title (H1) <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={data.heroTitle}
            onChange={(e) => onChange({ ...data, heroTitle: e.target.value })}
            placeholder="e.g. Shop by Category"
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#F6550C]/20 focus:border-[#F6550C] outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-gray-700">Tagline / Badge</label>
          <input
            type="text"
            value={data.heroBadge}
            onChange={(e) => onChange({ ...data, heroBadge: e.target.value })}
            placeholder="e.g. India's Multi-Vendor Industrial Marketplace"
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#F6550C]/20 focus:border-[#F6550C] outline-none"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-gray-700">
          Top Introduction &amp; SEO Copy <span className="text-red-500">*</span>
        </label>
        <RichTextEditor
          value={data.heroDescription}
          onChange={(val) => onChange({ ...data, heroDescription: val })}
          minHeight={240}
          placeholder="Detailed introductory copy..."
        />
      </div>

      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
            <Sparkles size={14} className="text-[#F6550C]" />
            Key Value Highlights / Trust Badges ({data.topHighlights.length})
          </label>
          <button
            type="button"
            onClick={addHighlight}
            className="px-2.5 py-1 text-xs font-medium text-[#F6550C] hover:bg-orange-50 rounded-md border border-orange-200 inline-flex items-center gap-1 transition"
          >
            <Plus size={13} /> Add Highlight
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {data.topHighlights.map((hl, idx) => (
            <div key={idx} className="flex items-center gap-2 bg-gray-50 p-2 rounded-lg border border-gray-200">
              <span className="text-xs font-bold text-green-600">✓</span>
              <input
                type="text"
                value={hl}
                onChange={(e) => handleHighlightChange(idx, e.target.value)}
                className="flex-1 bg-transparent text-xs text-gray-800 outline-none border-b border-transparent focus:border-[#F6550C]"
              />
              <button
                type="button"
                onClick={() => removeHighlight(idx)}
                className="text-gray-400 hover:text-red-500 p-1 transition"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
