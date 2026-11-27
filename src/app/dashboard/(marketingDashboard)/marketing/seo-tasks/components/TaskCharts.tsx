"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { SeoTask, TSeoTaskPriority, TSeoTaskStatus } from "@/app/types/marketing.types";

interface TaskChartsProps {
  tasks: SeoTask[];
}

const STATUS_COLORS: Record<TSeoTaskStatus, string> = {
  NotStarted: "#9CA3AF",
  InProgress: "#3B82F6",
  Blocked: "#EF4444",
  Done: "#22C55E",
};

const PRIORITY_ORDER: TSeoTaskPriority[] = ["Critical", "High", "Medium", "Low"];
const PRIORITY_COLORS: Record<TSeoTaskPriority, string> = {
  Critical: "#EF4444",
  High: "#F97316",
  Medium: "#3B82F6",
  Low: "#9CA3AF",
};

const PHASE_BAR_COLOR = "#2a78d6";

const TaskCharts = ({ tasks }: TaskChartsProps) => {
  const byPhase = useMemo(() => {
    const counts: Record<number, number> = {};
    tasks.forEach((t) => {
      counts[t.phaseNumber] = (counts[t.phaseNumber] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([phase, count]) => ({ phase: `P${phase}`, count }))
      .sort((a, b) => Number(a.phase.slice(1)) - Number(b.phase.slice(1)));
  }, [tasks]);

  const byOwner = useMemo(() => {
    const map = new Map<string, Record<TSeoTaskStatus, number>>();
    tasks.forEach((t) => {
      if (!map.has(t.ownerRole)) {
        map.set(t.ownerRole, { NotStarted: 0, InProgress: 0, Blocked: 0, Done: 0 });
      }
      map.get(t.ownerRole)![t.status] += 1;
    });
    return Array.from(map.entries())
      .map(([owner, counts]) => ({ owner, ...counts }))
      .sort((a, b) => b.NotStarted + b.InProgress + b.Blocked + b.Done - (a.NotStarted + a.InProgress + a.Blocked + a.Done));
  }, [tasks]);

  const byPriority = useMemo(() => {
    const counts: Record<TSeoTaskPriority, number> = { Critical: 0, High: 0, Medium: 0, Low: 0 };
    tasks.forEach((t) => {
      counts[t.priority] += 1;
    });
    return PRIORITY_ORDER.map((priority) => ({ priority, count: counts[priority] }));
  }, [tasks]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="bg-white rounded-xl shadow-md border border-gray-200 p-4">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Tasks per Phase</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={byPhase} layout="vertical" margin={{ left: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e1e0d9" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 11, fill: "#898781" }} allowDecimals={false} />
            <YAxis
              type="category"
              dataKey="phase"
              width={32}
              tick={{ fontSize: 11, fill: "#898781" }}
            />
            <Tooltip cursor={{ fill: "#f9f9f7" }} />
            <Bar dataKey="count" fill={PHASE_BAR_COLOR} radius={[0, 4, 4, 0]} barSize={12} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-xl shadow-md border border-gray-200 p-4">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Tasks per Owner</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={byOwner} margin={{ left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e1e0d9" vertical={false} />
            <XAxis
              dataKey="owner"
              tick={{ fontSize: 10, fill: "#898781" }}
              interval={0}
              angle={-25}
              textAnchor="end"
              height={50}
            />
            <YAxis tick={{ fontSize: 11, fill: "#898781" }} allowDecimals={false} />
            <Tooltip cursor={{ fill: "#f9f9f7" }} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="NotStarted" stackId="s" fill={STATUS_COLORS.NotStarted} name="Not Started" />
            <Bar dataKey="InProgress" stackId="s" fill={STATUS_COLORS.InProgress} name="In Progress" />
            <Bar dataKey="Blocked" stackId="s" fill={STATUS_COLORS.Blocked} name="Blocked" />
            <Bar dataKey="Done" stackId="s" fill={STATUS_COLORS.Done} radius={[4, 4, 0, 0]} name="Done" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-xl shadow-md border border-gray-200 p-4">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Tasks per Priority</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={byPriority} margin={{ left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e1e0d9" vertical={false} />
            <XAxis dataKey="priority" tick={{ fontSize: 11, fill: "#898781" }} />
            <YAxis tick={{ fontSize: 11, fill: "#898781" }} allowDecimals={false} />
            <Tooltip cursor={{ fill: "#f9f9f7" }} />
            <Bar dataKey="count" radius={[4, 4, 0, 0]} barSize={36}>
              {byPriority.map((entry) => (
                <Cell key={entry.priority} fill={PRIORITY_COLORS[entry.priority]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default TaskCharts;
