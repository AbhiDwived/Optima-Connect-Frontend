"use client";

import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { Link2 } from "lucide-react";
import { SeoTask, TSeoTaskStatus } from "@/app/types/marketing.types";
import { PriorityBadge, STATUS_CONFIG } from "./taskBadges";

const COLUMNS: TSeoTaskStatus[] = ["NotStarted", "InProgress", "Blocked", "Done"];

interface TaskKanbanProps {
  tasks: SeoTask[];
  onStatusChange: (taskId: string, newStatus: TSeoTaskStatus) => void;
  onOpenDetail: (id: string) => void;
}

const TaskCard = ({
  task,
  hasOpenDependency,
  onOpenDetail,
}: {
  task: SeoTask;
  hasOpenDependency: boolean;
  onOpenDetail: (id: string) => void;
}) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task._id,
  });

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: 20 }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={() => !isDragging && onOpenDetail(task._id)}
      className={`bg-white border border-gray-200 rounded-lg p-3 mb-2 shadow-sm hover:shadow-md transition cursor-grab active:cursor-grabbing ${
        isDragging ? "opacity-50" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-1">
        <p className="text-sm font-medium text-gray-800 line-clamp-2">{task.title}</p>
        {hasOpenDependency && (
          <Link2 size={14} className="text-amber-500 shrink-0" aria-label="Has open dependency" />
        )}
      </div>
      <p className="text-xs text-gray-400 mb-2">
        Phase {task.phaseNumber} · Task {task.taskNumber} · {task.ownerRole}
      </p>
      <PriorityBadge priority={task.priority} />
    </div>
  );
};

const KanbanColumn = ({
  status,
  tasks,
  onOpenDetail,
  dependencyMap,
}: {
  status: TSeoTaskStatus;
  tasks: SeoTask[];
  onOpenDetail: (id: string) => void;
  dependencyMap: Map<string, boolean>;
}) => {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const { icon: Icon, label } = STATUS_CONFIG[status];

  return (
    <div
      ref={setNodeRef}
      className={`flex-1 min-w-[260px] bg-gray-50 rounded-xl border ${
        isOver ? "border-[#F6550C] bg-orange-50" : "border-gray-200"
      } p-3`}
    >
      <div className="flex items-center gap-2 mb-3 text-sm font-semibold text-gray-700">
        <Icon size={14} />
        {label}
        <span className="ml-auto text-xs text-gray-400">{tasks.length}</span>
      </div>
      <div className="max-h-[65vh] overflow-y-auto">
        {tasks.map((task) => (
          <TaskCard
            key={task._id}
            task={task}
            hasOpenDependency={dependencyMap.get(task._id) ?? false}
            onOpenDetail={onOpenDetail}
          />
        ))}
        {tasks.length === 0 && (
          <p className="text-xs text-gray-400 text-center py-6">No tasks</p>
        )}
      </div>
    </div>
  );
};

const TaskKanban = ({ tasks, onStatusChange, onOpenDetail }: TaskKanbanProps) => {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const tasksById = new Map(tasks.map((t) => [t._id, t]));

  const dependencyMap = new Map<string, boolean>(
    tasks.map((t) => [
      t._id,
      t.dependsOnTaskIds.some((depId) => {
        const dep = tasksById.get(depId);
        return dep ? dep.status !== "Done" : false;
      }),
    ])
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const newStatus = over.id as TSeoTaskStatus;
    const task = tasksById.get(String(active.id));
    if (task && task.status !== newStatus) {
      onStatusChange(task._id, newStatus);
    }
  };

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="flex gap-4 overflow-x-auto pb-2">
        {COLUMNS.map((status) => (
          <KanbanColumn
            key={status}
            status={status}
            tasks={tasks.filter((t) => t.status === status)}
            onOpenDetail={onOpenDetail}
            dependencyMap={dependencyMap}
          />
        ))}
      </div>
    </DndContext>
  );
};

export default TaskKanban;
