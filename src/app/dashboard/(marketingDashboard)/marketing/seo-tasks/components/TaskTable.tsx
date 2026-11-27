"use client";

import { SeoTask } from "@/app/types/marketing.types";
import { PriorityBadge, StatusBadge } from "./taskBadges";
import { formatDate } from "@/lib/utils/date";

interface TaskTableProps {
  tasks: SeoTask[];
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  onOpenDetail: (id: string) => void;
}

const TaskTable = ({ tasks, selectedIds, onToggleSelect, onToggleSelectAll, onOpenDetail }: TaskTableProps) => {
  const allSelected = tasks.length > 0 && selectedIds.length === tasks.length;

  return (
    <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-x-auto">
      <table className="table-auto w-full text-left text-sm min-w-[1400px]">
        <thead className="bg-gray-100 text-gray-600 text-xs uppercase">
          <tr>
            <th className="p-3 w-10">
              <input type="checkbox" checked={allSelected} onChange={onToggleSelectAll} />
            </th>
            <th className="p-3">Phase</th>
            <th className="p-3">Task #</th>
            <th className="p-3 min-w-[220px]">Title</th>
            <th className="p-3 min-w-[260px]">Requirement</th>
            <th className="p-3 min-w-[180px]">Tool Needed</th>
            <th className="p-3">Owner</th>
            <th className="p-3">Priority</th>
            <th className="p-3">Status</th>
            <th className="p-3 w-28">% Complete</th>
            <th className="p-3 min-w-[180px]">Deliverable</th>
            <th className="p-3">Due Date</th>
            <th className="p-3 min-w-[150px]">Labels</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr
              key={task._id}
              className="border-t border-gray-100 hover:bg-gray-50 cursor-pointer"
              onClick={() => onOpenDetail(task._id)}
            >
              <td className="p-3" onClick={(e) => e.stopPropagation()}>
                <input
                  type="checkbox"
                  checked={selectedIds.includes(task._id)}
                  onChange={() => onToggleSelect(task._id)}
                />
              </td>
              <td className="p-3 text-gray-500">P{task.phaseNumber}</td>
              <td className="p-3 text-gray-500">#{task.taskNumber}</td>
              <td className="p-3 font-medium text-gray-800 max-w-xs truncate" title={task.title}>
                {task.title}
              </td>
              <td
                className="p-3 text-gray-500 max-w-sm truncate"
                title={task.requirementToExecute}
              >
                {task.requirementToExecute}
              </td>
              <td className="p-3 text-gray-500 max-w-xs truncate" title={task.toolNeeded}>
                {task.toolNeeded}
              </td>
              <td className="p-3 text-gray-600">{task.ownerRole}</td>
              <td className="p-3">
                <PriorityBadge priority={task.priority} />
              </td>
              <td className="p-3">
                <StatusBadge status={task.status} />
              </td>
              <td className="p-3">
                <div className="w-full bg-gray-100 rounded-full h-1.5">
                  <div
                    className="bg-[#F6550C] h-1.5 rounded-full"
                    style={{ width: `${task.completionPercentage}%` }}
                  />
                </div>
                <span className="text-xs text-gray-400">{task.completionPercentage}%</span>
              </td>
              <td className="p-3 text-gray-500 max-w-xs truncate" title={task.deliverable}>
                {task.deliverable}
              </td>
              <td className="p-3 text-gray-500 whitespace-nowrap">
                {task.dueDate ? formatDate(task.dueDate) : "—"}
              </td>
              <td className="p-3">
                <div className="flex flex-wrap gap-1">
                  {task.labels.map((label) => (
                    <span
                      key={label}
                      className="text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded"
                    >
                      {label}
                    </span>
                  ))}
                </div>
              </td>
            </tr>
          ))}
          {tasks.length === 0 && (
            <tr>
              <td colSpan={13} className="p-8 text-center text-gray-400">
                No tasks match this filter — try clearing filters.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default TaskTable;
