"use client";

import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
} from "@dnd-kit/core";
import {
  SortableContext,
  horizontalListSortingStrategy,
} from "@dnd-kit/sortable";
import { createPortal } from "react-dom";
import { useState, useMemo } from "react";
import { Column, Task } from "@/types/taskboard";
import { useTaskBoardStore } from "@/store/taskboard";
import TaskColumn from "./TaskColumn";
import TaskCard from "./TaskCard";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function TaskBoard() {
  const columns = useTaskBoardStore((s) => s.columns);
  const tasks = useTaskBoardStore((s) => s.tasks);
  const addColumn = useTaskBoardStore((s) => s.addColumn);
  const reorderColumns = useTaskBoardStore((s) => s.reorderColumns);
  const moveTask = useTaskBoardStore((s) => s.moveTask);

  const [activeColumn, setActiveColumn] = useState<Column | null>(null);
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  // Columns sorted by position
  const sortedColumns = useMemo(
    () => [...columns].sort((a, b) => a.position - b.position),
    [columns]
  );
  const columnIds = useMemo(() => sortedColumns.map((c) => c.id), [sortedColumns]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const onDragStart = (event: DragStartEvent) => {
    if (event.active.data.current?.type === "Column") {
      setActiveColumn(event.active.data.current.column);
    }
    if (event.active.data.current?.type === "Task") {
      setActiveTask(event.active.data.current.task);
    }
  };

  const onDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const isActiveTask = active.data.current?.type === "Task";
    const isOverTask = over.data.current?.type === "Task";
    const isOverColumn = over.data.current?.type === "Column";

    if (!isActiveTask) return;

    if (isOverTask) moveTask(active.id, over.id, "Task");
    if (isOverColumn) moveTask(active.id, over.id, "Column");
  };

  const onDragEnd = (event: DragEndEvent) => {
    setActiveColumn(null);
    setActiveTask(null);

    const { active, over } = event;
    if (!over || active.id === over.id) return;

    if (active.data.current?.type === "Column") {
      reorderColumns(active.id, over.id);
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
    >
      <div className="flex items-stretch gap-4 p-6 h-full overflow-x-auto">
        <SortableContext items={columnIds} strategy={horizontalListSortingStrategy}>
          {sortedColumns.map((col) => (
            <TaskColumn
              key={col.id}
              column={col}
              tasks={tasks
                .filter((t) => t.columnId === col.id)
                .sort((a, b) => a.position - b.position)}
            />
          ))}
        </SortableContext>

        <Button
          variant="outline"
          className="shrink-0 h-10 gap-2 border-dashed self-start"
          onClick={addColumn}
        >
          <Plus size={16} />
          Add Column
        </Button>
      </div>

      {typeof window !== "undefined" &&
        createPortal(
          <DragOverlay>
            {activeColumn && (
              <TaskColumn
                column={activeColumn}
                tasks={tasks
                  .filter((t) => t.columnId === activeColumn.id)
                  .sort((a, b) => a.position - b.position)}
              />
            )}
            {activeTask && <TaskCard task={activeTask} />}
          </DragOverlay>,
          document.body
        )}
    </DndContext>
  );
}
