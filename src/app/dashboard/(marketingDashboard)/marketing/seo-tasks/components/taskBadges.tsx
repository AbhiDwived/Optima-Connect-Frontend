import { AlertOctagon, ArrowUp, Minus, ArrowDown, Circle, Loader, Ban, CheckCircle2 } from "lucide-react";
import { TSeoTaskPriority, TSeoTaskStatus } from "@/app/types/marketing.types";

export const PRIORITY_CONFIG: Record<
  TSeoTaskPriority,
  { icon: React.ElementType; className: string; label: string }
> = {
  Critical: { icon: AlertOctagon, className: "bg-red-100 text-red-700", label: "Critical" },
  High: { icon: ArrowUp, className: "bg-orange-100 text-orange-700", label: "High" },
  Medium: { icon: Minus, className: "bg-blue-100 text-blue-700", label: "Medium" },
  Low: { icon: ArrowDown, className: "bg-gray-100 text-gray-600", label: "Low" },
};

export const STATUS_CONFIG: Record<
  TSeoTaskStatus,
  { icon: React.ElementType; className: string; label: string }
> = {
  NotStarted: { icon: Circle, className: "bg-gray-100 text-gray-600", label: "Not Started" },
  InProgress: { icon: Loader, className: "bg-blue-100 text-blue-700", label: "In Progress" },
  Blocked: { icon: Ban, className: "bg-red-100 text-red-700", label: "Blocked" },
  Done: { icon: CheckCircle2, className: "bg-green-100 text-green-700", label: "Done" },
};

export const PriorityBadge = ({ priority }: { priority: TSeoTaskPriority }) => {
  const { icon: Icon, className, label } = PRIORITY_CONFIG[priority];
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${className}`}
    >
      <Icon size={12} />
      {label}
    </span>
  );
};

export const StatusBadge = ({ status }: { status: TSeoTaskStatus }) => {
  const { icon: Icon, className, label } = STATUS_CONFIG[status];
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${className}`}
    >
      <Icon size={12} />
      {label}
    </span>
  );
};
