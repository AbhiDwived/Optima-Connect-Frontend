"use client";

import { useState } from "react";
import { toast } from "react-hot-toast";
import { X } from "lucide-react";
import { marketingApi } from "../../lib/marketingApi";
import { SeoTask } from "@/app/types/marketing.types";

interface TaskFormModalProps {
  task: SeoTask | null;
  onClose: () => void;
  onSaved: () => void;
}

const emptyForm = {
  phaseNumber: 0,
  taskNumber: 1,
  title: "",
  requirementToExecute: "",
  toolNeeded: "",
  ownerRole: "",
  deliverable: "",
  priority: "Medium" as const,
  status: "NotStarted" as const,
  dueDate: "",
  estimatedCost: "",
  actualCost: "",
  sprint: "",
  epic: "",
  milestone: "",
};

const TaskFormModal = ({ task, onClose, onSaved }: TaskFormModalProps) => {
  const [form, setForm] = useState(
    task
      ? {
          phaseNumber: task.phaseNumber,
          taskNumber: task.taskNumber,
          title: task.title,
          requirementToExecute: task.requirementToExecute,
          toolNeeded: task.toolNeeded,
          ownerRole: task.ownerRole,
          deliverable: task.deliverable,
          priority: task.priority,
          status: task.status,
          dueDate: task.dueDate ? task.dueDate.slice(0, 10) : "",
          estimatedCost: task.estimatedCost !== undefined ? String(task.estimatedCost) : "",
          actualCost: task.actualCost !== undefined ? String(task.actualCost) : "",
          sprint: task.sprint ?? "",
          epic: task.epic ?? "",
          milestone: task.milestone ?? "",
        }
      : emptyForm
  );
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!form.title || !form.requirementToExecute || !form.toolNeeded || !form.ownerRole || !form.deliverable) {
      toast.error("Please fill in all required fields");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        dueDate: form.dueDate || undefined,
        estimatedCost: form.estimatedCost ? Number(form.estimatedCost) : undefined,
        actualCost: form.actualCost ? Number(form.actualCost) : undefined,
        sprint: form.sprint || undefined,
        epic: form.epic || undefined,
        milestone: form.milestone || undefined,
      };
      if (task) {
        await marketingApi.put(`/seo-tasks/${task._id}`, payload);
        toast.success("Task updated");
      } else {
        await marketingApi.post("/seo-tasks", payload);
        toast.success("Task created");
      }
      onSaved();
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to save task");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-100 p-4 flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">{task ? "Edit Task" : "New Task"}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500">
            <X size={18} />
          </button>
        </div>
        <div className="p-4 space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-500">Phase Number (0–9)</label>
              <input
                type="number"
                min={0}
                max={9}
                value={form.phaseNumber}
                disabled={!!task}
                onChange={(e) => setForm({ ...form, phaseNumber: Number(e.target.value) })}
                className="w-full border border-gray-200 rounded-lg px-2 py-1.5 mt-1 disabled:bg-gray-50"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500">Task Number</label>
              <input
                type="number"
                min={1}
                value={form.taskNumber}
                disabled={!!task}
                onChange={(e) => setForm({ ...form, taskNumber: Number(e.target.value) })}
                className="w-full border border-gray-200 rounded-lg px-2 py-1.5 mt-1 disabled:bg-gray-50"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-500">Title *</label>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-2 py-1.5 mt-1"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-500">Requirement to Execute *</label>
            <textarea
              rows={2}
              value={form.requirementToExecute}
              onChange={(e) => setForm({ ...form, requirementToExecute: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-2 py-1.5 mt-1"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-500">Tool Needed *</label>
            <input
              value={form.toolNeeded}
              onChange={(e) => setForm({ ...form, toolNeeded: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-2 py-1.5 mt-1"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-500">Owner *</label>
              <input
                value={form.ownerRole}
                onChange={(e) => setForm({ ...form, ownerRole: e.target.value })}
                className="w-full border border-gray-200 rounded-lg px-2 py-1.5 mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500">Due Date</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="w-full border border-gray-200 rounded-lg px-2 py-1.5 mt-1"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-500">Deliverable *</label>
            <input
              value={form.deliverable}
              onChange={(e) => setForm({ ...form, deliverable: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-2 py-1.5 mt-1"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-500">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as any })}
                className="w-full border border-gray-200 rounded-lg px-2 py-1.5 mt-1"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                className="w-full border border-gray-200 rounded-lg px-2 py-1.5 mt-1"
              >
                <option value="NotStarted">Not Started</option>
                <option value="InProgress">In Progress</option>
                <option value="Blocked">Blocked</option>
                <option value="Done">Done</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-500">Sprint</label>
              <input
                value={form.sprint}
                onChange={(e) => setForm({ ...form, sprint: e.target.value })}
                className="w-full border border-gray-200 rounded-lg px-2 py-1.5 mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500">Epic</label>
              <input
                value={form.epic}
                onChange={(e) => setForm({ ...form, epic: e.target.value })}
                className="w-full border border-gray-200 rounded-lg px-2 py-1.5 mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500">Milestone</label>
              <input
                value={form.milestone}
                onChange={(e) => setForm({ ...form, milestone: e.target.value })}
                className="w-full border border-gray-200 rounded-lg px-2 py-1.5 mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-500">Estimated Cost</label>
              <input
                type="number"
                value={form.estimatedCost}
                onChange={(e) => setForm({ ...form, estimatedCost: e.target.value })}
                className="w-full border border-gray-200 rounded-lg px-2 py-1.5 mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500">Actual Cost</label>
              <input
                type="number"
                value={form.actualCost}
                onChange={(e) => setForm({ ...form, actualCost: e.target.value })}
                className="w-full border border-gray-200 rounded-lg px-2 py-1.5 mt-1"
              />
            </div>
          </div>
        </div>
        <div className="sticky bottom-0 bg-white border-t border-gray-100 p-4 flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 rounded-lg text-gray-600 hover:bg-gray-100 text-sm">
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="px-4 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600 disabled:opacity-50"
          >
            {submitting ? "Saving..." : task ? "Save Changes" : "Create Task"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TaskFormModal;
