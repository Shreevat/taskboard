"use client";

import { useState, useMemo } from "react";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useDroppable } from "@dnd-kit/core";
import { Column, Task } from "@/types/taskboard";
import { useTaskBoardStore } from "@/store/taskboard";
import TaskCard from "./TaskCard";
import { Plus, MoreHorizontal, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface TaskColumnProps {
  column: Column;
  tasks: Task[];
}

export default function TaskColumn({ column, tasks }: TaskColumnProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [newContent, setNewContent] = useState("");
  const [showMenu, setShowMenu] = useState(false);

  const addTask = useTaskBoardStore((s) => s.addTask);
  const deleteColumn = useTaskBoardStore((s) => s.deleteColumn);

  const taskIds = useMemo(() => tasks.map((t) => t.id), [tasks]);

  const { setNodeRef: setDropRef } = useDroppable({ id: column.id });

  const {
    setNodeRef: setSortRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: column.id,
    data: { type: "Column", column },
  });

  const style = { transition, transform: CSS.Transform.toString(transform) };

  const handleAdd = () => {
    const trimmed = newContent.trim();
    if (!trimmed) return;
    addTask(column.id, trimmed);
    setNewContent("");
    setIsAdding(false);
  };

  if (isDragging) {
    return (
      <div
        ref={setSortRef}
        style={style}
        className="w-72 shrink-0 border border-dashed border-border bg-muted/30 h-full opacity-40"
      />
    );
  }

  return (
    <div
      ref={setSortRef}
      style={style}
      className="flex w-72 shrink-0 flex-col border border-border bg-card shadow-sm h-full"
    >
      {/* Header */}
      <div
        {...attributes}
        {...listeners}
        className="flex cursor-grab items-center justify-between gap-2 px-4 py-3 active:cursor-grabbing select-none border-b border-border"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="truncate font-semibold text-foreground text-sm">
            {column.title}
          </span>
          <Badge variant="secondary" className="shrink-0 text-xs px-1.5 py-0">
            {tasks.length}
          </Badge>
        </div>

        <div className="relative shrink-0">
          <button
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu((p) => !p);
            }}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <MoreHorizontal size={16} />
          </button>
          {showMenu && (
            <div className="absolute right-0 top-6 z-10 border border-border bg-popover py-1 shadow-xl">
              <button
                className="flex w-full items-center gap-2 px-3 py-1.5 text-xs text-destructive hover:bg-muted transition-colors"
                onClick={() => {
                  setShowMenu(false);
                  deleteColumn(column.id);
                }}
              >
                <Trash2 size={12} />
                Delete column
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Cards */}
      <div
        ref={setDropRef}
        className="flex flex-1 flex-col gap-2 p-3 min-h-[60px] overflow-y-auto"
      >
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} />
          ))}
        </SortableContext>
      </div>

      {/* Add card */}
      <div className="px-3 pb-3 border-t border-border pt-2">
        {isAdding ? (
          <div className="flex flex-col gap-2">
            <Input
              autoFocus
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="Card title…"
              className="text-sm"
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAdd();
                if (e.key === "Escape") setIsAdding(false);
              }}
            />
            <div className="flex gap-2">
              <Button size="sm" className="flex-1 text-xs" onClick={handleAdd}>
                Add card
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-xs"
                onClick={() => setIsAdding(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <button
            className="flex w-full items-center gap-1.5 px-2 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
            onClick={() => setIsAdding(true)}
          >
            <Plus size={14} />
            Add a card
          </button>
        )}
      </div>
    </div>
  );
}
