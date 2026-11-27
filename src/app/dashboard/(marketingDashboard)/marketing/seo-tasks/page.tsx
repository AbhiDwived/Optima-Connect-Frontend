"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { getUrlParam, updateUrlParams } from "@/lib/utils/urlParams";
import { toast } from "react-hot-toast";
import {
  LayoutGrid,
  List,
  Plus,
  Upload,
  Download,
  Trash2,
  Search,
} from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import { SeoTask, STARTER_LABELS, TSeoTaskStatus } from "@/app/types/marketing.types";
import TaskTable from "./components/TaskTable";
import TaskKanban from "./components/TaskKanban";
import TaskDetailDrawer from "./components/TaskDetailDrawer";
import TaskFormModal from "./components/TaskFormModal";
import BulkImportModal from "./components/BulkImportModal";

const TaskCharts = dynamic(() => import("./components/TaskCharts"), { ssr: false });

type TView = "table" | "kanban";

const emptyFilters = {
  phase: "",
  owner: "",
  status: "",
  priority: "",
  label: "",
  search: "",
};

const SeoTaskTrackerPage = () => {
  const [tasks, setTasks] = useState<SeoTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<TView>(() => {
    const val = getUrlParam("view", "table");
    return val === "kanban" ? "kanban" : "table";
  });
  const [filters, setFilters] = useState(() => ({
    phase: getUrlParam("phase", ""),
    owner: getUrlParam("owner", ""),
    status: getUrlParam("status", ""),
    priority: getUrlParam("priority", ""),
    label: getUrlParam("label", ""),
    search: getUrlParam("search", ""),
  }));

  // Sync state changes with URL query parameters so refresh keeps all filters
  useEffect(() => {
    updateUrlParams(
      {
        view,
        phase: filters.phase,
        owner: filters.owner,
        status: filters.status,
        priority: filters.priority,
        label: filters.label,
        search: filters.search,
      },
      {
        view: "table",
        phase: "",
        owner: "",
        status: "",
        priority: "",
        label: "",
        search: "",
      }
    );
  }, [view, filters]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);
  const [formTask, setFormTask] = useState<SeoTask | null | undefined>(undefined);
  const [showImport, setShowImport] = useState(false);

  const fetchTasks = async () => {
    try {
      const res = await marketingApi.get("/seo-tasks");
      setTasks(res.data.data);
    } catch (err) {
      toast.error("Failed to load tasks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const owners = useMemo(() => [...new Set(tasks.map((t) => t.ownerRole))].sort(), [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (filters.phase && String(t.phaseNumber) !== filters.phase) return false;
      if (filters.owner && t.ownerRole !== filters.owner) return false;
      if (filters.status && t.status !== filters.status) return false;
      if (filters.priority && t.priority !== filters.priority) return false;
      if (filters.label && !t.labels.includes(filters.label)) return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        const hay = `${t.title} ${t.deliverable} ${t.notes || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, filters]);

  const toggleSelect = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));

  const toggleSelectAll = () =>
    setSelectedIds((prev) =>
      prev.length === filteredTasks.length ? [] : filteredTasks.map((t) => t._id)
    );

  const handleKanbanStatusChange = async (taskId: string, newStatus: TSeoTaskStatus) => {
    let changeNote: string | undefined;
    if (newStatus === "Blocked") {
      const reason = window.prompt("Reason this task is blocked:");
      if (!reason) return;
      changeNote = reason;
    }
    try {
      const res = await marketingApi.put(`/seo-tasks/${taskId}`, {
        status: newStatus,
        ...(changeNote && { changeNote, notes: changeNote }),
      });
      if (res.data.data.warning) {
        toast(res.data.data.warning, { icon: "⚠️", duration: 6000 });
      }
      await fetchTasks();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to update status");
    }
  };

  const handleBulkAction = async (action: string, value?: string) => {
    if (selectedIds.length === 0) {
      toast.error("Select at least one task");
      return;
    }
    if (action === "delete" && !window.confirm(`Delete ${selectedIds.length} task(s)? This cannot be undone.`)) {
      return;
    }
    try {
      await marketingApi.post("/seo-tasks/bulk", { taskIds: selectedIds, action, value });
      toast.success("Bulk action applied");
      setSelectedIds([]);
      await fetchTasks();
    } catch (err) {
      toast.error("Bulk action failed");
    }
  };

  const handleExport = async () => {
    const rows = filteredTasks.map((t) => ({
      phaseNumber: t.phaseNumber,
      taskNumber: t.taskNumber,
      title: t.title,
      requirementToExecute: t.requirementToExecute,
      toolNeeded: t.toolNeeded,
      ownerRole: t.ownerRole,
      deliverable: t.deliverable,
      priority: t.priority,
      status: t.status,
    }));
    const { default: Papa } = await import("papaparse");
    const csv = Papa.unparse(rows);
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "seo-tasks-export.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        <div className="h-10 bg-gray-100 rounded-lg animate-pulse" />
        <div className="h-96 bg-gray-100 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-800">SEO Task Tracker</h1>
          <p className="text-sm text-gray-500">
            {filteredTasks.length} of {tasks.length} tasks
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowImport(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50"
          >
            <Upload size={14} /> Import
          </button>
          <button
            onClick={handleExport}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50"
          >
            <Download size={14} /> Export
          </button>
          <button
            onClick={() => setFormTask(null)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600"
          >
            <Plus size={14} /> New Task
          </button>
          <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden">
            <button
              onClick={() => setView("table")}
              className={`p-2 ${view === "table" ? "bg-[#F6550C] text-white" : "text-gray-500"}`}
            >
              <List size={16} />
            </button>
            <button
              onClick={() => setView("kanban")}
              className={`p-2 ${view === "kanban" ? "bg-[#F6550C] text-white" : "text-gray-500"}`}
            >
              <LayoutGrid size={16} />
            </button>
          </div>
        </div>
      </div>

      <TaskCharts tasks={tasks} />

      <div className="bg-white rounded-xl shadow-md border border-gray-200 p-3 flex flex-wrap gap-2 items-center">
        <div className="flex items-center gap-1.5 border border-gray-200 rounded-lg px-2 py-1.5 flex-1 min-w-[180px]">
          <Search size={14} className="text-gray-400" />
          <input
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            placeholder="Search title, deliverable, notes..."
            className="w-full text-sm outline-none"
          />
        </div>
        <select
          value={filters.phase}
          onChange={(e) => setFilters({ ...filters, phase: e.target.value })}
          className="text-sm border border-gray-200 rounded-lg px-2 py-1.5"
        >
          <option value="">All Phases</option>
          {Array.from({ length: 10 }).map((_, i) => (
            <option key={i} value={i}>
              Phase {i}
            </option>
          ))}
        </select>
        <select
          value={filters.owner}
          onChange={(e) => setFilters({ ...filters, owner: e.target.value })}
          className="text-sm border border-gray-200 rounded-lg px-2 py-1.5"
        >
          <option value="">All Owners</option>
          {owners.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          className="text-sm border border-gray-200 rounded-lg px-2 py-1.5"
        >
          <option value="">All Statuses</option>
          <option value="NotStarted">Not Started</option>
          <option value="InProgress">In Progress</option>
          <option value="Blocked">Blocked</option>
          <option value="Done">Done</option>
        </select>
        <select
          value={filters.priority}
          onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
          className="text-sm border border-gray-200 rounded-lg px-2 py-1.5"
        >
          <option value="">All Priorities</option>
          <option value="Critical">Critical</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
        <select
          value={filters.label}
          onChange={(e) => setFilters({ ...filters, label: e.target.value })}
          className="text-sm border border-gray-200 rounded-lg px-2 py-1.5"
        >
          <option value="">All Labels</option>
          {STARTER_LABELS.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
        {(filters.phase || filters.owner || filters.status || filters.priority || filters.label || filters.search) && (
          <button
            onClick={() => setFilters(emptyFilters)}
            className="text-xs text-[#F6550C] font-medium"
          >
            Clear filters
          </button>
        )}
      </div>

      {selectedIds.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 flex items-center gap-3 flex-wrap text-sm">
          <span className="font-medium text-orange-700">{selectedIds.length} selected</span>
          <select
            onChange={(e) => e.target.value && handleBulkAction("setStatus", e.target.value)}
            className="border border-orange-200 rounded-lg px-2 py-1 text-xs"
            defaultValue=""
          >
            <option value="" disabled>
              Set Status
            </option>
            <option value="NotStarted">Not Started</option>
            <option value="InProgress">In Progress</option>
            <option value="Done">Done</option>
          </select>
          <select
            onChange={(e) => e.target.value && handleBulkAction("setPriority", e.target.value)}
            className="border border-orange-200 rounded-lg px-2 py-1 text-xs"
            defaultValue=""
          >
            <option value="" disabled>
              Set Priority
            </option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
          <select
            onChange={(e) => e.target.value && handleBulkAction("addLabel", e.target.value)}
            className="border border-orange-200 rounded-lg px-2 py-1 text-xs"
            defaultValue=""
          >
            <option value="" disabled>
              Add Label
            </option>
            {STARTER_LABELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <button
            onClick={() => handleBulkAction("delete")}
            className="flex items-center gap-1 text-red-600 text-xs font-medium ml-auto"
          >
            <Trash2 size={12} /> Delete Selected
          </button>
        </div>
      )}

      {view === "table" ? (
        <TaskTable
          tasks={filteredTasks}
          selectedIds={selectedIds}
          onToggleSelect={toggleSelect}
          onToggleSelectAll={toggleSelectAll}
          onOpenDetail={setDetailTaskId}
        />
      ) : (
        <TaskKanban
          tasks={filteredTasks}
          onStatusChange={handleKanbanStatusChange}
          onOpenDetail={setDetailTaskId}
        />
      )}

      {detailTaskId && (
        <TaskDetailDrawer
          taskId={detailTaskId}
          allTasks={tasks}
          onClose={() => setDetailTaskId(null)}
          onChanged={fetchTasks}
          onEdit={(task) => {
            setFormTask(task);
            setDetailTaskId(null);
          }}
        />
      )}

      {formTask !== undefined && (
        <TaskFormModal task={formTask} onClose={() => setFormTask(undefined)} onSaved={fetchTasks} />
      )}

      {showImport && (
        <BulkImportModal onClose={() => setShowImport(false)} onImported={fetchTasks} />
      )}
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["marketing"]}>
      <SeoTaskTrackerPage />
    </WithAuth>
  );
}
