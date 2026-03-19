"use client";

import { useState, useRef } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Task } from "@/types/taskboard";
import { useTaskBoardStore } from "@/store/taskboard";
import { GripVertical, Trash2, Plus, Check, X, CornerDownLeft } from "lucide-react";

interface TaskCardProps {
  task: Task;
}

export default function TaskCard({ task }: TaskCardProps) {
  const deleteTask     = useTaskBoardStore((s) => s.deleteTask);
  const addSubtask     = useTaskBoardStore((s) => s.addSubtask);
  const deleteSubtask  = useTaskBoardStore((s) => s.deleteSubtask);
  const toggleSubtask  = useTaskBoardStore((s) => s.toggleSubtask);
  const promoteSubtask    = useTaskBoardStore((s) => s.promoteSubtask);
  const reattachToParent  = useTaskBoardStore((s) => s.reattachToParent);
  const parentTask        = useTaskBoardStore((s) =>
    task.parentTaskId ? s.tasks.find((t) => t.id === task.parentTaskId) : undefined
  );

  const [addingSubtask, setAddingSubtask] = useState(false);
  const [subtaskInput, setSubtaskInput]   = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const {
    setNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: { type: "Task", task },
  });

  const style = { transition, transform: CSS.Transform.toString(transform) };

  const formattedDate = new Date(task.createdAt).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const subtasks       = task.subtasks ?? [];
  const completedCount = subtasks.filter((s) => s.completed).length;
  const totalSubtasks  = subtasks.length;

  const handleAddSubtask = () => {
    const trimmed = subtaskInput.trim();
    if (!trimmed) return;
    addSubtask(task.id, trimmed);
    setSubtaskInput("");
    // keep the field open for rapid entry
    inputRef.current?.focus();
  };

  if (isDragging) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="border border-dashed border-border bg-muted opacity-50 h-[76px]"
      />
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="group flex flex-col border border-border bg-card shadow-sm hover:border-ring hover:shadow-md transition-all duration-150"
    >
      {/* ── Task header row ── */}
      <div className="flex items-start gap-2 p-3">
        {/* drag handle — stop pointer events from leaking into subtask area */}
        <button
          {...attributes}
          {...listeners}
          className="mt-0.5 cursor-grab text-muted-foreground hover:text-foreground active:cursor-grabbing transition-colors shrink-0"
          aria-label="Drag card"
        >
          <GripVertical size={16} />
        </button>

        <div className="flex flex-1 flex-col gap-0.5 min-w-0">
          {parentTask && (
            <button
              onClick={() => reattachToParent(task.id)}
              onPointerDown={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 text-[9px] font-medium text-primary/80 bg-primary/10 border border-primary/20 rounded-sm px-1.5 py-0.5 w-fit max-w-full hover:bg-primary/20 transition-colors cursor-pointer"
              title="Send back into parent task"
            >
              <CornerDownLeft size={8} />
              <span className="truncate">subtask of: {parentTask.content}</span>
            </button>
          )}
          <p className="text-sm text-foreground leading-snug break-words">
            {task.content}
          </p>
          <span className="text-[10px] text-muted-foreground">
            {formattedDate} · pos {task.position}
            {totalSubtasks > 0 && (
              <span className="ml-1.5">
                · {completedCount}/{totalSubtasks} done
              </span>
            )}
          </span>
        </div>

        <button
          onClick={() => deleteTask(task.id)}
          className="mt-0.5 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-all duration-150 shrink-0"
          aria-label="Delete card"
        >
          <Trash2 size={14} />
        </button>
      </div>

      {/* ── Subtasks ── */}
      {(totalSubtasks > 0 || addingSubtask) && (
        <div
          className="flex flex-col gap-1 mx-3 mb-2 border-t border-border pt-2"
          onPointerDown={(e) => e.stopPropagation()} // prevent column drag hijacking
        >
          {subtasks.map((sub) => (
            <div
              key={String(sub.id)}
              className="group/sub flex items-center gap-2 px-2 py-1.5 border border-border bg-muted/40 hover:bg-muted transition-colors"
            >
              {/* checkbox */}
              <button
                onClick={() => toggleSubtask(task.id, sub.id)}
                className={`shrink-0 w-3.5 h-3.5 border flex items-center justify-center transition-colors ${
                  sub.completed
                    ? "bg-primary border-primary text-primary-foreground"
                    : "border-border hover:border-ring"
                }`}
                aria-label="Toggle subtask"
              >
                {sub.completed && <Check size={9} strokeWidth={3} />}
              </button>

              <span
                className={`flex-1 text-xs leading-snug break-words ${
                  sub.completed
                    ? "line-through text-muted-foreground"
                    : "text-foreground"
                }`}
              >
                {sub.content}
              </span>

              <button
                onClick={() => promoteSubtask(task.id, sub.id)}
                className="shrink-0 text-muted-foreground hover:text-primary opacity-0 group-hover/sub:opacity-100 transition-all"
                aria-label="Send back to previous column"
                title="Send back to previous column"
              >
                <CornerDownLeft size={11} />
              </button>

              <button
                onClick={() => deleteSubtask(task.id, sub.id)}
                className="shrink-0 text-muted-foreground hover:text-destructive opacity-0 group-hover/sub:opacity-100 transition-all"
                aria-label="Delete subtask"
              >
                <X size={11} />
              </button>
            </div>
          ))}

          {/* inline input */}
          {addingSubtask && (
            <div className="flex items-center gap-1 border border-border bg-card px-2 py-1">
              <input
                ref={inputRef}
                autoFocus
                value={subtaskInput}
                onChange={(e) => setSubtaskInput(e.target.value)}
                placeholder="Subtask title…"
                className="flex-1 text-xs bg-transparent outline-none text-foreground placeholder:text-muted-foreground"
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleAddSubtask();
                  if (e.key === "Escape") {
                    setAddingSubtask(false);
                    setSubtaskInput("");
                  }
                }}
              />
              <button
                onClick={handleAddSubtask}
                className="text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Confirm subtask"
              >
                <Check size={12} />
              </button>
              <button
                onClick={() => { setAddingSubtask(false); setSubtaskInput(""); }}
                className="text-muted-foreground hover:text-destructive transition-colors"
                aria-label="Cancel"
              >
                <X size={12} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── Add subtask trigger ── */}
      <div
        className="px-3 pb-2"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button
          onClick={() => {
            setAddingSubtask(true);
            setTimeout(() => inputRef.current?.focus(), 0);
          }}
          className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors"
        >
          <Plus size={10} />
          Add subtask
        </button>
      </div>
    </div>
  );
}
