"use client";

import { useState } from "react";
import { toast } from "react-hot-toast";
import { X, Upload, Download } from "lucide-react";
import { marketingApi } from "../../lib/marketingApi";
import { ImportPreviewResult, ImportRow } from "@/app/types/marketing.types";

interface BulkImportModalProps {
  onClose: () => void;
  onImported: () => void;
}

const TEMPLATE_HEADERS = [
  "phaseNumber",
  "taskNumber",
  "title",
  "requirementToExecute",
  "toolNeeded",
  "ownerRole",
  "deliverable",
  "priority",
  "status",
];

const BulkImportModal = ({ onClose, onImported }: BulkImportModalProps) => {
  const [preview, setPreview] = useState<ImportPreviewResult | null>(null);
  const [includeDuplicates, setIncludeDuplicates] = useState<Record<number, boolean>>({});
  const [parsing, setParsing] = useState(false);
  const [committing, setCommitting] = useState(false);

  const downloadTemplate = async () => {
    const { default: Papa } = await import("papaparse");
    const csv = Papa.unparse({ fields: TEMPLATE_HEADERS, data: [] });
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "seo-task-import-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFile = async (file: File) => {
    setParsing(true);
    const { default: Papa } = await import("papaparse");
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          const rows: ImportRow[] = results.data.map((r) => ({
            phaseNumber: Number(r.phaseNumber),
            taskNumber: r.taskNumber ? Number(r.taskNumber) : undefined,
            title: r.title,
            requirementToExecute: r.requirementToExecute,
            toolNeeded: r.toolNeeded,
            ownerRole: r.ownerRole,
            deliverable: r.deliverable,
            priority: r.priority,
            status: r.status,
          }));
          const res = await marketingApi.post("/seo-tasks/import/preview", { rows });
          setPreview(res.data.data);
        } catch (err) {
          toast.error("Failed to preview import");
        } finally {
          setParsing(false);
        }
      },
      error: () => {
        toast.error("Failed to parse CSV file");
        setParsing(false);
      },
    });
  };

  const handleCommit = async () => {
    if (!preview) return;
    setCommitting(true);
    try {
      const rows = [
        ...preview.toCreate.map((row) => ({ row, action: "create" as const })),
        ...preview.toUpdate.map(({ row, existingId }) => ({
          row,
          action: "update" as const,
          existingId,
        })),
        ...preview.duplicates
          .filter((_, i) => includeDuplicates[i])
          .map(({ row }) => ({ row, action: "create" as const })),
      ];
      const res = await marketingApi.post("/seo-tasks/import/commit", { rows });
      toast.success(`Imported: ${res.data.data.created} created, ${res.data.data.updated} updated`);
      onImported();
      onClose();
    } catch (err) {
      toast.error("Failed to commit import");
    } finally {
      setCommitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-100 p-4 flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">Bulk Import Tasks (CSV)</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500">
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {!preview && (
            <>
              <button
                onClick={downloadTemplate}
                className="flex items-center gap-2 text-sm text-[#F6550C] font-medium"
              >
                <Download size={16} /> Download CSV template
              </button>
              <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-gray-300 rounded-xl p-8 cursor-pointer hover:border-[#F6550C]">
                <Upload size={24} className="text-gray-400" />
                <span className="text-sm text-gray-500">
                  {parsing ? "Parsing..." : "Click to choose a CSV file"}
                </span>
                <input
                  type="file"
                  accept=".csv"
                  hidden
                  onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
                />
              </label>
            </>
          )}

          {preview && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-green-50 rounded-lg p-3">
                  <p className="text-2xl font-bold text-green-600">{preview.toCreate.length}</p>
                  <p className="text-xs text-green-700">New tasks</p>
                </div>
                <div className="bg-blue-50 rounded-lg p-3">
                  <p className="text-2xl font-bold text-blue-600">{preview.toUpdate.length}</p>
                  <p className="text-xs text-blue-700">Will update</p>
                </div>
                <div className="bg-amber-50 rounded-lg p-3">
                  <p className="text-2xl font-bold text-amber-600">{preview.duplicates.length}</p>
                  <p className="text-xs text-amber-700">Possible duplicates</p>
                </div>
              </div>

              {preview.duplicates.length > 0 && (
                <div>
                  <p className="font-semibold text-gray-700 mb-2">
                    Possible duplicates (unchecked = skipped)
                  </p>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {preview.duplicates.map((d, i) => (
                      <label
                        key={i}
                        className="flex items-start gap-2 border border-gray-100 rounded-lg p-2"
                      >
                        <input
                          type="checkbox"
                          checked={!!includeDuplicates[i]}
                          onChange={(e) =>
                            setIncludeDuplicates({ ...includeDuplicates, [i]: e.target.checked })
                          }
                          className="mt-1"
                        />
                        <span>
                          <span className="font-medium text-gray-700">{d.row.title}</span>
                          <span className="block text-xs text-gray-400">{d.reason}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setPreview(null)}
                  className="px-4 py-2 rounded-lg text-gray-600 hover:bg-gray-100 text-sm"
                >
                  Back
                </button>
                <button
                  onClick={handleCommit}
                  disabled={committing}
                  className="px-4 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600 disabled:opacity-50"
                >
                  {committing ? "Importing..." : "Confirm Import"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BulkImportModal;
