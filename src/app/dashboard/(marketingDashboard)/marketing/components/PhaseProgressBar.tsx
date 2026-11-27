"use client";

import { PhaseProgress } from "@/app/types/marketing.types";

interface PhaseProgressBarProps {
  phases: PhaseProgress[];
}

const segmentColor: Record<string, string> = {
  done: "bg-green-500",
  inProgress: "bg-[#F6550C]",
  blocked: "bg-red-500",
  notStarted: "bg-gray-200",
};

const PhaseProgressBar = ({ phases }: PhaseProgressBarProps) => {
  return (
    <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6 hover:shadow-lg transition duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 pb-3 border-b border-gray-100">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold text-gray-700">
            📊 SEO Plan Execution by Phase
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            Tracking execution progress across roadmap phases
          </p>
        </div>
        <div className="flex items-center gap-4 mt-3 sm:mt-0 text-xs text-gray-600">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-green-500" /> Done
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F6550C]" /> In Progress
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Blocked
          </span>
        </div>
      </div>

      <div className="space-y-4">
        {phases.map((phase) => {
          const pct = (n: number) => (phase.total ? (n / phase.total) * 100 : 0);
          const percentDone = phase.total ? Math.round((phase.done / phase.total) * 100) : 0;
          return (
            <div key={phase.phaseNumber} className="bg-gray-50/70 p-3.5 rounded-lg border border-gray-100">
              <div className="flex justify-between items-center text-sm text-gray-700 mb-2">
                <span className="font-semibold text-gray-800">
                  Phase {phase.phaseNumber} — {phase.name}
                </span>
                <span className="text-xs font-medium text-gray-500 bg-white px-2.5 py-0.5 rounded-full border border-gray-200 shadow-2xs">
                  {phase.done}/{phase.total} done ({percentDone}%)
                </span>
              </div>
              <div className="flex w-full h-3 rounded-full overflow-hidden bg-gray-200">
                <div className={segmentColor.done} style={{ width: `${pct(phase.done)}%` }} />
                <div
                  className={segmentColor.inProgress}
                  style={{ width: `${pct(phase.inProgress)}%` }}
                />
                <div className={segmentColor.blocked} style={{ width: `${pct(phase.blocked)}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PhaseProgressBar;

