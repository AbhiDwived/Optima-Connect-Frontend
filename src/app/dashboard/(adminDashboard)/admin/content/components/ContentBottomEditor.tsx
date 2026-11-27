"use client";

import React from "react";
import dynamic from "next/dynamic";
import { Plus, Trash2, Users } from "lucide-react";
import { PageContentData, ContentUseRole } from "./contentData";

const RichTextEditor = dynamic(() => import("./RichTextEditor"), {
  ssr: false,
  loading: () => (
    <div className="p-8 text-center text-xs text-gray-400 bg-gray-50 rounded-xl border border-gray-200 animate-pulse">
      Loading rich editor...
    </div>
  ),
});

interface ContentBottomEditorProps {
  data: PageContentData;
  onChange: (updated: PageContentData) => void;
}

export default function ContentBottomEditor({ data, onChange }: ContentBottomEditorProps) {
  const handleRoleChange = (index: number, field: keyof ContentUseRole, val: string) => {
    const updated = [...data.whoIsForList];
    updated[index] = { ...updated[index], [field]: val };
    onChange({ ...data, whoIsForList: updated });
  };

  const addRole = () => {
    const newRole: ContentUseRole = {
      id: `role-${Date.now()}`,
      title: "New Target Role",
      description: "Describe how this group benefits.",
    };
    onChange({ ...data, whoIsForList: [...data.whoIsForList, newRole] });
  };

  const removeRole = (index: number) => {
    const updated = data.whoIsForList.filter((_, i) => i !== index);
    onChange({ ...data, whoIsForList: updated });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-5">
        <div className="border-b border-gray-100 pb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users size={18} className="text-[#0A3D62]" />
            <h2 className="text-base font-bold text-gray-800">
              1. Directory Overview &amp; Procurement Summary
            </h2>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-gray-700">Overview Section Heading (H2)</label>
          <input
            type="text"
            value={data.overviewTitle}
            onChange={(e) => onChange({ ...data, overviewTitle: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#F6550C]/20 focus:border-[#F6550C] outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-gray-700">
            &quot;What is this directory / category?&quot; Core Answer
          </label>
          <RichTextEditor
            value={data.whatIsSectionText}
            onChange={(val) => onChange({ ...data, whatIsSectionText: val })}
            minHeight={260}
            placeholder="Overview description and details..."
          />
        </div>

        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-gray-700">
              Target Audience Cards ({data.whoIsForList.length})
            </label>
            <button
              type="button"
              onClick={addRole}
              className="px-2.5 py-1 text-xs font-medium text-[#0A3D62] hover:bg-blue-50 rounded-md border border-blue-200 inline-flex items-center gap-1 transition"
            >
              <Plus size={13} /> Add Role
            </button>
          </div>

          <div className="space-y-3">
            {data.whoIsForList.map((role, idx) => (
              <div key={role.id || idx} className="p-3 bg-gray-50 border border-gray-200 rounded-lg space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={role.title}
                    onChange={(e) => handleRoleChange(idx, "title", e.target.value)}
                    className="font-bold text-xs text-gray-900 bg-white border border-gray-300 rounded px-2.5 py-1 w-full max-w-xs outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => removeRole(idx)}
                    className="text-gray-400 hover:text-red-500 p-1 transition"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={role.description}
                  onChange={(e) => handleRoleChange(idx, "description", e.target.value)}
                  className="w-full p-2 text-xs bg-white border border-gray-300 rounded outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
