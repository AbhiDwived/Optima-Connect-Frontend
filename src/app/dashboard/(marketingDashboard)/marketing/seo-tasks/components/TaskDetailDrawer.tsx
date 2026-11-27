"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import { X, Trash2, Plus, Pencil } from "lucide-react";
import { marketingApi } from "../../lib/marketingApi";
import {
  SeoTask,
  SeoTaskDetail,
  TSeoTaskPriority,
  TSeoTaskStatus,
  STARTER_LABELS,
} from "@/app/types/marketing.types";
import { PriorityBadge, StatusBadge } from "./taskBadges";
import { formatDate, formatDateTime } from "@/lib/utils/date";

interface TaskDetailDrawerProps {
  taskId: string;
  allTasks: SeoTask[];
  onClose: () => void;
  onChanged: () => void;
  onEdit: (task: SeoTask) => void;
}

type TTab = "details" | "subtasks" | "comments" | "history" | "time";

const taskLabel = (t: Pick<SeoTask, "phaseNumber" | "taskNumber" | "title">) =>
  `Phase ${t.phaseNumber} · Task ${t.taskNumber} — ${t.title}`;

const TaskDetailDrawer = ({ taskId, allTasks, onClose, onChanged, onEdit }: TaskDetailDrawerProps) => {
  const [detail, setDetail] = useState<SeoTaskDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TTab>("details");
  const [newComment, setNewComment] = useState("");
  const [newSubtask, setNewSubtask] = useState("");
  const [blockReasonPrompt, setBlockReasonPrompt] = useState(false);
  const [blockReason, setBlockReason] = useState("");
  const [notesDraft, setNotesDraft] = useState("");
  const [logHours, setLogHours] = useState("");
  const [logNote, setLogNote] = useState("");

  const fetchDetail = async () => {
    try {
      const res = await marketingApi.get(`/seo-tasks/${taskId}`);
      setDetail(res.data.data);
      setNotesDraft(res.data.data.task.notes || "");
    } catch (err) {
      toast.error("Failed to load task detail");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    fetchDetail();
    setTab("details");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId]);

  const otherTasks = useMemo(() => allTasks.filter((t) => t._id !== taskId), [allTasks, taskId]);
  const dependsOnTasks = useMemo(
    () => otherTasks.filter((t) => detail?.task.dependsOnTaskIds.includes(t._id)),
    [otherTasks, detail]
  );

  const applyUpdate = async (payload: Record<string, unknown>) => {
    try {
      const res = await marketingApi.put(`/seo-tasks/${taskId}`, payload);
      if (res.data.data.warning) {
        toast(res.data.data.warning, { icon: "⚠️", duration: 6000 });
      }
      await fetchDetail();
      onChanged();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to update task");
    }
  };

  const handleStatusChange = (newStatus: TSeoTaskStatus) => {
    if (newStatus === "Blocked") {
      setBlockReasonPrompt(true);
      return;
    }
    applyUpdate({ status: newStatus });
  };

  const confirmBlock = () => {
    if (!blockReason.trim()) {
      toast.error("A reason is required to mark a task Blocked");
      return;
    }
    applyUpdate({ status: "Blocked", changeNote: blockReason, notes: blockReason });
    setBlockReasonPrompt(false);
    setBlockReason("");
  };

  const handlePriorityChange = (priority: TSeoTaskPriority) => applyUpdate({ priority });

  const toggleDependency = (depId: string) => {
    if (!detail) return;
    const current = detail.task.dependsOnTaskIds;
    const next = current.includes(depId)
      ? current.filter((id) => id !== depId)
      : [...current, depId];
    applyUpdate({ dependsOnTaskIds: next });
  };

  const toggleLabel = (label: string) => {
    if (!detail) return;
    const current = detail.task.labels;
    const next = current.includes(label)
      ? current.filter((l) => l !== label)
      : [...current, label];
    applyUpdate({ labels: next });
  };

  const saveNotes = () => applyUpdate({ notes: notesDraft });

  const addComment = async () => {
    if (!newComment.trim()) return;
    try {
      await marketingApi.post(`/seo-tasks/${taskId}/comments`, { body: newComment });
      setNewComment("");
      await fetchDetail();
    } catch {
      toast.error("Failed to add comment");
    }
  };

  const deleteComment = async (commentId: string) => {
    try {
      await marketingApi.delete(`/seo-tasks/${taskId}/comments/${commentId}`);
      await fetchDetail();
    } catch {
      toast.error("Failed to delete comment");
    }
  };

  const addSubtask = async () => {
    if (!newSubtask.trim()) return;
    try {
      await marketingApi.post(`/seo-tasks/${taskId}/subtasks`, {
        title: newSubtask,
        order: detail?.subtasks.length ?? 0,
      });
      setNewSubtask("");
      await fetchDetail();
      onChanged();
    } catch {
      toast.error("Failed to add subtask");
    }
  };

  const toggleSubtask = async (subtaskId: string, isDone: boolean) => {
    try {
      await marketingApi.put(`/seo-tasks/${taskId}/subtasks/${subtaskId}`, { isDone: !isDone });
      await fetchDetail();
      onChanged();
    } catch {
      toast.error("Failed to update subtask");
    }
  };

  const deleteSubtask = async (subtaskId: string) => {
    try {
      await marketingApi.delete(`/seo-tasks/${taskId}/subtasks/${subtaskId}`);
      await fetchDetail();
      onChanged();
    } catch {
      toast.error("Failed to delete subtask");
    }
  };

  const submitTimeLog = async () => {
    if (!logHours || Number(logHours) <= 0) {
      toast.error("Enter hours greater than 0");
      return;
    }
    try {
      await marketingApi.post(`/seo-tasks/${taskId}/time-log`, { hours: Number(logHours), note: logNote || undefined });
      setLogHours("");
      setLogNote("");
      await fetchDetail();
    } catch {
      toast.error("Failed to log time");
    }
  };

  const dependencyTimeline = useMemo(() => {
    if (!detail) return [];
    const related = otherTasks.filter(
      (t) => detail.task.dependsOnTaskIds.includes(t._id) || detail.task.blockedByTaskIds.includes(t._id)
    );
    return [...related, detail.task]
      .filter((t) => t.dueDate)
      .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime());
  }, [detail, otherTasks]);

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-white h-full shadow-xl overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-100 p-4 flex items-center justify-between z-10">
          <h2 className="font-semibold text-gray-800">Task Detail</h2>
          <div className="flex items-center gap-2">
            {detail && (
              <button
                onClick={() => onEdit(detail.task)}
                className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"
                title="Edit task"
              >
                <Pencil size={16} />
              </button>
            )}
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500">
              <X size={18} />
            </button>
          </div>
        </div>

        {loading || !detail ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-6 bg-gray-100 rounded animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            <div className="p-4 border-b border-gray-100">
              <p className="text-xs text-gray-400 mb-1">
                Phase {detail.task.phaseNumber} · Task {detail.task.taskNumber}
              </p>
              <h3 className="font-semibold text-gray-800 mb-2">{detail.task.title}</h3>
              <div className="flex items-center gap-2 flex-wrap">
                <StatusBadge status={detail.task.status} />
                <PriorityBadge priority={detail.task.priority} />
              </div>
            </div>

            <div className="flex border-b border-gray-100 text-sm">
              {(["details", "subtasks", "comments", "time", "history"] as TTab[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`flex-1 py-2.5 capitalize font-medium ${
                    tab === t
                      ? "text-[#F6550C] border-b-2 border-[#F6550C]"
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  {t}
                  {t === "subtasks" && detail.subtasks.length > 0 && ` (${detail.subtasks.length})`}
                  {t === "comments" && detail.comments.length > 0 && ` (${detail.comments.length})`}
                </button>
              ))}
            </div>

            <div className="p-4">
              {tab === "details" && (
                <div className="space-y-4 text-sm">
                  <div>
                    <p className="text-xs font-semibold text-gray-500 mb-1">Requirement to Execute</p>
                    <p className="text-gray-700">{detail.task.requirementToExecute}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-500 mb-1">Tool Needed</p>
                    <p className="text-gray-700">{detail.task.toolNeeded}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-500 mb-1">Deliverable</p>
                    <p className="text-gray-700">{detail.task.deliverable}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-500 mb-1">Owner</p>
                    <p className="text-gray-700">{detail.task.ownerRole}</p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-gray-500 mb-1">Status</p>
                    <select
                      value={detail.task.status}
                      onChange={(e) => handleStatusChange(e.target.value as TSeoTaskStatus)}
                      className="w-full border border-gray-200 rounded-lg px-2 py-1.5"
                    >
                      <option value="NotStarted">Not Started</option>
                      <option value="InProgress">In Progress</option>
                      <option value="Blocked">Blocked</option>
                      <option value="Done">Done</option>
                    </select>
                    {blockReasonPrompt && (
                      <div className="mt-2 space-y-2">
                        <input
                          value={blockReason}
                          onChange={(e) => setBlockReason(e.target.value)}
                          placeholder="Reason this task is blocked..."
                          className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-sm"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={confirmBlock}
                            className="px-3 py-1 rounded-lg bg-red-500 text-white text-xs"
                          >
                            Confirm Blocked
                          </button>
                          <button
                            onClick={() => setBlockReasonPrompt(false)}
                            className="px-3 py-1 rounded-lg bg-gray-100 text-gray-600 text-xs"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-gray-500 mb-1">Priority</p>
                    <select
                      value={detail.task.priority}
                      onChange={(e) => handlePriorityChange(e.target.value as TSeoTaskPriority)}
                      className="w-full border border-gray-200 rounded-lg px-2 py-1.5"
                    >
                      <option value="Critical">Critical</option>
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-gray-500 mb-1">Labels</p>
                    <div className="flex flex-wrap gap-1.5">
                      {STARTER_LABELS.map((label) => {
                        const active = detail.task.labels.includes(label);
                        return (
                          <button
                            key={label}
                            onClick={() => toggleLabel(label)}
                            className={`text-xs px-2 py-1 rounded-full border ${
                              active
                                ? "bg-[#F6550C]/10 border-[#F6550C] text-[#F6550C]"
                                : "border-gray-200 text-gray-500"
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-gray-500 mb-1">
                      Depends On ({dependsOnTasks.length})
                    </p>
                    <div className="max-h-40 overflow-y-auto border border-gray-100 rounded-lg p-2 space-y-1">
                      {otherTasks.map((t) => (
                        <label key={t._id} className="flex items-center gap-2 text-xs text-gray-600">
                          <input
                            type="checkbox"
                            checked={detail.task.dependsOnTaskIds.includes(t._id)}
                            onChange={() => toggleDependency(t._id)}
                          />
                          {taskLabel(t)}
                        </label>
                      ))}
                    </div>
                  </div>

                  {dependencyTimeline.length > 1 && (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 mb-1">
                        Dependency Timeline (read-only)
                      </p>
                      <div className="border border-gray-100 rounded-lg p-2 space-y-1.5">
                        {dependencyTimeline.map((t) => (
                          <div key={t._id} className="flex items-center gap-2 text-xs">
                            <span className="text-gray-400 w-20 shrink-0">
                              {formatDate(t.dueDate)}
                            </span>
                            <span
                              className={`flex-1 ${
                                t._id === detail.task._id ? "font-semibold text-[#F6550C]" : "text-gray-600"
                              }`}
                            >
                              {taskLabel(t)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {(detail.task.sprint || detail.task.epic || detail.task.milestone) && (
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      {detail.task.sprint && (
                        <div>
                          <p className="font-semibold text-gray-500">Sprint</p>
                          <p className="text-gray-700">{detail.task.sprint}</p>
                        </div>
                      )}
                      {detail.task.epic && (
                        <div>
                          <p className="font-semibold text-gray-500">Epic</p>
                          <p className="text-gray-700">{detail.task.epic}</p>
                        </div>
                      )}
                      {detail.task.milestone && (
                        <div>
                          <p className="font-semibold text-gray-500">Milestone</p>
                          <p className="text-gray-700">{detail.task.milestone}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {(detail.task.estimatedCost !== undefined || detail.task.actualCost !== undefined) && (
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <p className="font-semibold text-gray-500">Estimated Cost</p>
                        <p className="text-gray-700">{detail.task.estimatedCost ?? "—"}</p>
                      </div>
                      <div>
                        <p className="font-semibold text-gray-500">Actual Cost</p>
                        <p className="text-gray-700">{detail.task.actualCost ?? "—"}</p>
                      </div>
                    </div>
                  )}

                  <div>
                    <p className="text-xs font-semibold text-gray-500 mb-1">Notes</p>
                    <textarea
                      value={notesDraft}
                      onChange={(e) => setNotesDraft(e.target.value)}
                      onBlur={saveNotes}
                      rows={3}
                      className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-sm"
                    />
                  </div>
                </div>
              )}

              {tab === "subtasks" && (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <input
                      value={newSubtask}
                      onChange={(e) => setNewSubtask(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && addSubtask()}
                      placeholder="Add a subtask..."
                      className="flex-1 border border-gray-200 rounded-lg px-2 py-1.5 text-sm"
                    />
                    <button
                      onClick={addSubtask}
                      className="p-2 rounded-lg bg-[#F6550C] text-white"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {detail.subtasks.map((s) => (
                      <div
                        key={s._id}
                        className="flex items-center gap-2 text-sm border border-gray-100 rounded-lg px-2 py-1.5"
                      >
                        <input
                          type="checkbox"
                          checked={s.isDone}
                          onChange={() => toggleSubtask(s._id, s.isDone)}
                        />
                        <span className={`flex-1 ${s.isDone ? "line-through text-gray-400" : "text-gray-700"}`}>
                          {s.title}
                        </span>
                        <button onClick={() => deleteSubtask(s._id)} className="text-gray-400 hover:text-red-500">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                    {detail.subtasks.length === 0 && (
                      <p className="text-sm text-gray-400">No subtasks yet.</p>
                    )}
                  </div>
                </div>
              )}

              {tab === "comments" && (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <input
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && addComment()}
                      placeholder="Write a comment..."
                      className="flex-1 border border-gray-200 rounded-lg px-2 py-1.5 text-sm"
                    />
                    <button onClick={addComment} className="p-2 rounded-lg bg-[#F6550C] text-white">
                      <Plus size={16} />
                    </button>
                  </div>
                  <div className="space-y-2">
                    {detail.comments.map((c) => (
                      <div key={c._id} className="border border-gray-100 rounded-lg p-2.5 text-sm">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-gray-700">{c.authorName}</span>
                          <button onClick={() => deleteComment(c._id)} className="text-gray-400 hover:text-red-500">
                            <Trash2 size={12} />
                          </button>
                        </div>
                        <p className="text-gray-600">{c.body}</p>
                        <p className="text-xs text-gray-400 mt-1">
                          {formatDateTime(c.createdAt)}
                        </p>
                      </div>
                    ))}
                    {detail.comments.length === 0 && (
                      <p className="text-sm text-gray-400">No comments yet.</p>
                    )}
                  </div>
                </div>
              )}

              {tab === "time" && (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={logHours}
                      onChange={(e) => setLogHours(e.target.value)}
                      placeholder="Hours"
                      className="w-24 border border-gray-200 rounded-lg px-2 py-1.5 text-sm"
                    />
                    <input
                      value={logNote}
                      onChange={(e) => setLogNote(e.target.value)}
                      placeholder="Note (optional)"
                      className="flex-1 border border-gray-200 rounded-lg px-2 py-1.5 text-sm"
                    />
                    <button onClick={submitTimeLog} className="p-2 rounded-lg bg-[#F6550C] text-white">
                      <Plus size={16} />
                    </button>
                  </div>
                  <p className="text-xs text-gray-500">
                    Total logged: <span className="font-semibold">{detail.task.actualHours ?? 0}h</span>
                    {detail.task.estimatedHours !== undefined ? ` of ${detail.task.estimatedHours}h estimated` : ""}
                  </p>
                  <div className="space-y-1.5">
                    {(detail.task.timeLog ?? []).slice().reverse().map((entry, i) => (
                      <div key={i} className="text-sm border border-gray-100 rounded-lg px-2 py-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-gray-700">{entry.hours}h</span>
                          <span className="text-xs text-gray-400">{formatDate(entry.date)}</span>
                        </div>
                        {entry.note && <p className="text-xs text-gray-500">{entry.note}</p>}
                        {entry.loggedByName && <p className="text-xs text-gray-400">by {entry.loggedByName}</p>}
                      </div>
                    ))}
                    {(!detail.task.timeLog || detail.task.timeLog.length === 0) && (
                      <p className="text-sm text-gray-400">No time logged yet.</p>
                    )}
                  </div>
                </div>
              )}

              {tab === "history" && (
                <div className="space-y-2">
                  {detail.changeLog.map((entry) => (
                    <div key={entry._id} className="text-sm border-b border-gray-100 pb-2">
                      <p className="text-gray-700">
                        <span className="font-medium">{entry.field}</span> changed from{" "}
                        <span className="text-gray-500">{String(entry.previousValue ?? "—")}</span> to{" "}
                        <span className="text-gray-500">{String(entry.newValue ?? "—")}</span>
                      </p>
                      {entry.note && <p className="text-xs text-gray-500 italic">"{entry.note}"</p>}
                      <p className="text-xs text-gray-400">
                        {entry.changedByName || "Admin"} · {formatDateTime(entry.createdAt)}
                      </p>
                    </div>
                  ))}
                  {detail.changeLog.length === 0 && (
                    <p className="text-sm text-gray-400">No changes logged yet.</p>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default TaskDetailDrawer;
