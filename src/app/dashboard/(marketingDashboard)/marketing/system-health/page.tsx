"use client";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { AlertTriangle, CheckCircle2, Clock, Cpu, Database } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import { SystemHealth } from "@/app/types/marketing.types";
import StatCard from "../components/StatCard";

const formatUptime = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${hours}h ${minutes}m`;
};

const SystemHealthPage = () => {
  const [data, setData] = useState<SystemHealth | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    marketingApi
      .get("/system-health")
      .then((res) => setData(res.data.data))
      .catch(() => toast.error("Failed to load system health"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-6 text-sm text-gray-400">Loading...</div>;
  }
  if (!data) {
    return <div className="p-6 text-sm text-gray-400">Could not load system health.</div>;
  }

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-800">System Health Dashboard</h1>
        <p className="text-sm text-gray-500">
          Read-only infrastructure visibility — no restart/scale controls live here.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          icon={data.database.isHealthy ? <CheckCircle2 /> : <AlertTriangle />}
          title="Database"
          value={data.database.status}
          color={data.database.isHealthy ? "text-green-600" : "text-red-600"}
        />
        <StatCard icon={<Clock />} title="Server Uptime" value={formatUptime(data.server.uptimeSeconds)} />
        <StatCard icon={<Cpu />} title="Memory Used" value={`${data.server.memoryUsedMb} / ${data.server.memoryTotalMb} MB`} />
        <StatCard icon={<Database />} title="Node Version" value={data.server.nodeVersion} />
      </div>

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
        <h2 className="font-semibold text-gray-800 mb-3">Cron Jobs</h2>
        <div className="flex flex-wrap gap-2 mb-2">
          {data.cronJobs.configured.map((job) => (
            <span key={job} className="text-xs font-medium text-gray-700 bg-gray-100 px-2 py-1 rounded-full">
              {job}
            </span>
          ))}
        </div>
        <p className="text-xs text-gray-400">{data.cronJobs.note}</p>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
        <h2 className="font-semibold text-amber-800 mb-2 flex items-center gap-2">
          <AlertTriangle size={16} />
          Not Yet Instrumented
        </h2>
        <ul className="text-sm text-amber-700 space-y-1 list-disc list-inside">
          {data.notInstrumented.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="text-xs text-amber-600 mt-2">{data.notInstrumentedNote}</p>
      </div>
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["marketing"]}>
      <SystemHealthPage />
    </WithAuth>
  );
}
