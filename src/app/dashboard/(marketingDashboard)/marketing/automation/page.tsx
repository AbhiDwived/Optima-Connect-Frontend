"use client";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Plus, Play, Trash2, X, Zap } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import { AutomationAction, AutomationRule, TAutomationActionType, TAutomationTriggerType } from "@/app/types/marketing.types";
import StatCard from "../components/StatCard";
import { formatDateTime } from "@/lib/utils/date";

const TRIGGER_LABELS: Record<TAutomationTriggerType, string> = {
  trafficDrop: "Traffic drops (%)",
  rankDrop: "Keyword rank drops (positions)",
  taskOverdue: "Task overdue (days)",
  sslExpiring: "SSL expiring within (days)",
};

const emptyForm = {
  name: "",
  triggerType: "trafficDrop" as TAutomationTriggerType,
  thresholdValue: "",
  notify: true,
  createTask: false,
  taskPriority: "Medium" as NonNullable<AutomationAction["priority"]>,
};

const AutomationPage = () => {
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const fetchAll = async () => {
    try {
      const res = await marketingApi.get("/automation");
      setRules(res.data.data);
    } catch {
      toast.error("Failed to load automation rules");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const runRules = async () => {
    setRunning(true);
    try {
      const res = await marketingApi.post("/automation/run");
      toast.success(`${res.data.data.triggered} rule(s) triggered`);
      fetchAll();
    } catch {
      toast.error("Failed to run rules");
    } finally {
      setRunning(false);
    }
  };

  const submitForm = async () => {
    if (!form.name || !form.thresholdValue) {
      toast.error("Name and threshold are required");
      return;
    }
    const actions: AutomationAction[] = [];
    if (form.notify) actions.push({ type: "notify" as TAutomationActionType });
    if (form.createTask) actions.push({ type: "createTask" as TAutomationActionType, priority: form.taskPriority });
    if (actions.length === 0) {
      toast.error("Select at least one action");
      return;
    }

    const thresholdKey =
      form.triggerType === "trafficDrop"
        ? "thresholdPercent"
        : form.triggerType === "rankDrop"
        ? "thresholdPositions"
        : "thresholdDays";

    try {
      await marketingApi.post("/automation", {
        name: form.name,
        triggerType: form.triggerType,
        [thresholdKey]: Number(form.thresholdValue),
        actions,
      });
      toast.success("Rule created");
      setShowForm(false);
      setForm(emptyForm);
      fetchAll();
    } catch {
      toast.error("Failed to create rule");
    }
  };

  const toggleActive = async (rule: AutomationRule) => {
    try {
      await marketingApi.put(`/automation/${rule._id}`, { isActive: !rule.isActive });
      fetchAll();
    } catch {
      toast.error("Failed to update rule");
    }
  };

  const remove = async (id: string) => {
    try {
      await marketingApi.delete(`/automation/${id}`);
      fetchAll();
    } catch {
      toast.error("Failed to delete rule");
    }
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Marketing Automation</h1>
          <p className="text-sm text-gray-500">Rule-based reactions: if a condition is met, notify and/or create a task.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={runRules}
            disabled={running}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <Play size={15} />
            {running ? "Running..." : "Run Rules Now"}
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600"
          >
            <Plus size={15} />
            New Rule
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard icon={<Zap />} title="Active Rules" value={rules.filter((r) => r.isActive).length} />
        <StatCard icon={<Zap />} title="Total Rules" value={rules.length} />
      </div>

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
        {loading ? (
          <p className="text-sm text-gray-400">Loading...</p>
        ) : rules.length === 0 ? (
          <p className="text-sm text-gray-400">No automation rules yet.</p>
        ) : (
          <div className="space-y-2">
            {rules.map((r) => (
              <div key={r._id} className="flex items-center justify-between border border-gray-100 rounded-lg px-3 py-2">
                <div>
                  <p className="text-sm font-medium text-gray-800">{r.name}</p>
                  <p className="text-xs text-gray-500">
                    {TRIGGER_LABELS[r.triggerType]} → {r.actions.map((a) => a.type).join(" + ")}
                  </p>
                  {r.lastTriggeredAt && (
                    <p className="text-xs text-gray-400">Last triggered {formatDateTime(r.lastTriggeredAt)}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleActive(r)}
                    className={`text-xs font-semibold px-2 py-1 rounded-full border ${
                      r.isActive ? "bg-green-50 text-green-700 border-green-200" : "bg-gray-100 text-gray-500 border-gray-200"
                    }`}
                  >
                    {r.isActive ? "Active" : "Disabled"}
                  </button>
                  <button onClick={() => remove(r._id)} className="text-gray-400 hover:text-red-600">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-800">New Automation Rule</h2>
              <button onClick={() => setShowForm(false)}>
                <X size={18} className="text-gray-400" />
              </button>
            </div>
            <input
              placeholder="Rule name *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <select
              value={form.triggerType}
              onChange={(e) => setForm({ ...form, triggerType: e.target.value as TAutomationTriggerType })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            >
              {(Object.keys(TRIGGER_LABELS) as TAutomationTriggerType[]).map((t) => (
                <option key={t} value={t}>
                  {TRIGGER_LABELS[t]}
                </option>
              ))}
            </select>
            <input
              type="number"
              placeholder={`Threshold (${TRIGGER_LABELS[form.triggerType]})`}
              value={form.thresholdValue}
              onChange={(e) => setForm({ ...form, thresholdValue: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={form.notify}
                onChange={(e) => setForm({ ...form, notify: e.target.checked })}
                className="accent-[#F6550C]"
              />
              Send a notification
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={form.createTask}
                onChange={(e) => setForm({ ...form, createTask: e.target.checked })}
                className="accent-[#F6550C]"
              />
              Create an SEO task
            </label>
            {form.createTask && (
              <select
                value={form.taskPriority}
                onChange={(e) => setForm({ ...form, taskPriority: e.target.value as typeof form.taskPriority })}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            )}
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600">
                Cancel
              </button>
              <button onClick={submitForm} className="px-4 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600">
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["marketing"]}>
      <AutomationPage />
    </WithAuth>
  );
}
