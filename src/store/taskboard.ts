import { create } from "zustand";
import { persist } from "zustand/middleware";
import { arrayMove } from "@dnd-kit/sortable";
import { Column, Task, Subtask, Id } from "@/types/taskboard";

let idCounter = Date.now();
const genId = () => `id-${++idCounter}`;

function reindex(tasks: Task[]): Task[] {
  return tasks.map((t, i) => ({ ...t, position: i }));
}

function reindexCols(cols: Column[]): Column[] {
  return cols.map((c, i) => ({ ...c, position: i }));
}

const now = new Date().toISOString();

const INITIAL_COLUMNS: Column[] = reindexCols([
  { id: "todo",        title: "To do",       position: 0 },
  { id: "in-progress", title: "In Progress", position: 1 },
  { id: "done",        title: "Done",        position: 2 },
]);

const INITIAL_TASKS: Task[] = [
  { id: "t1", columnId: "todo",        content: "Research competitors",  position: 0, createdAt: now, subtasks: [] },
  { id: "t2", columnId: "todo",        content: "Write project brief",   position: 1, createdAt: now, subtasks: [
    { id: "s1", content: "Outline sections", completed: false, createdAt: now },
    { id: "s2", content: "Draft intro",      completed: true,  createdAt: now },
  ]},
  { id: "t3", columnId: "in-progress", content: "Design wireframes",     position: 0, createdAt: now, subtasks: [] },
  { id: "t4", columnId: "in-progress", content: "Set up CI/CD pipeline", position: 1, createdAt: now, subtasks: [] },
  { id: "t5", columnId: "done",        content: "Kickoff meeting",       position: 0, createdAt: now, subtasks: [] },
];

interface TaskBoardState {
  columns: Column[];
  tasks: Task[];

  // Column actions
  addColumn: () => void;
  deleteColumn: (id: Id) => void;
  reorderColumns: (activeId: Id, overId: Id) => void;

  // Task actions
  addTask: (columnId: Id, content: string) => void;
  deleteTask: (id: Id) => void;
  moveTask: (activeId: Id, overId: Id, overType: "Task" | "Column") => void;

  // Subtask actions
  addSubtask: (taskId: Id, content: string) => void;
  deleteSubtask: (taskId: Id, subtaskId: Id) => void;
  toggleSubtask: (taskId: Id, subtaskId: Id) => void;
  promoteSubtask: (taskId: Id, subtaskId: Id) => void;
  reattachToParent: (taskId: Id) => void;
}

export const useTaskBoardStore = create<TaskBoardState>()(
  persist(
    (set) => ({
      columns: INITIAL_COLUMNS,
      tasks: INITIAL_TASKS,

      // ── Columns ──────────────────────────────────────────────────────────

      addColumn: () =>
        set((state) => ({
          columns: [
            ...state.columns,
            { id: genId(), title: `Column ${state.columns.length + 1}`, position: state.columns.length },
          ],
        })),

      deleteColumn: (id) =>
        set((state) => ({
          columns: reindexCols(state.columns.filter((c) => c.id !== id)),
          tasks: state.tasks.filter((t) => t.columnId !== id),
        })),

      reorderColumns: (activeId, overId) =>
        set((state) => {
          const from = state.columns.findIndex((c) => c.id === activeId);
          const to   = state.columns.findIndex((c) => c.id === overId);
          if (from === -1 || to === -1) return {};
          return { columns: reindexCols(arrayMove(state.columns, from, to)) };
        }),

      // ── Tasks ─────────────────────────────────────────────────────────────

      addTask: (columnId, content) =>
        set((state) => {
          const colTasks = state.tasks.filter((t) => t.columnId === columnId);
          return {
            tasks: [
              ...state.tasks,
              {
                id: genId(),
                columnId,
                content,
                position: colTasks.length,
                createdAt: new Date().toISOString(),
                subtasks: [],
              },
            ],
          };
        }),

      deleteTask: (id) =>
        set((state) => {
          const remaining = state.tasks.filter((t) => t.id !== id);
          const columnIds = [...new Set(remaining.map((t) => t.columnId))];
          return {
            tasks: columnIds.flatMap((cid) =>
              reindex(
                remaining
                  .filter((t) => t.columnId === cid)
                  .sort((a, b) => a.position - b.position)
              )
            ),
          };
        }),

      moveTask: (activeId, overId, overType) =>
        set((state) => {
          const activeIdx = state.tasks.findIndex((t) => t.id === activeId);
          if (activeIdx === -1) return {};
          let updated = [...state.tasks];

          if (overType === "Task") {
            const overIdx = updated.findIndex((t) => t.id === overId);
            if (overIdx === -1) return {};
            updated[activeIdx] = { ...updated[activeIdx], columnId: updated[overIdx].columnId };
            updated = arrayMove(updated, activeIdx, overIdx);
          } else {
            updated[activeIdx] = { ...updated[activeIdx], columnId: overId };
          }

          const columnIds = [...new Set(updated.map((t) => t.columnId))];
          return {
            tasks: columnIds.flatMap((cid) =>
              reindex(
                updated
                  .filter((t) => t.columnId === cid)
                  .sort((a, b) => a.position - b.position)
              )
            ),
          };
        }),

      // ── Subtasks ──────────────────────────────────────────────────────────

      addSubtask: (taskId, content) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id !== taskId
              ? t
              : {
                  ...t,
                  subtasks: [
                    ...(t.subtasks ?? []),
                    {
                      id: genId(),
                      content,
                      completed: false,
                      createdAt: new Date().toISOString(),
                    } satisfies Subtask,
                  ],
                }
          ),
        })),

      deleteSubtask: (taskId, subtaskId) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id !== taskId
              ? t
              : { ...t, subtasks: (t.subtasks ?? []).filter((s) => s.id !== subtaskId) }
          ),
        })),

      toggleSubtask: (taskId, subtaskId) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id !== taskId
              ? t
              : {
                  ...t,
                  subtasks: (t.subtasks ?? []).map((s) =>
                    s.id !== subtaskId ? s : { ...s, completed: !s.completed }
                  ),
                }
          ),
        })),

      promoteSubtask: (taskId, subtaskId) =>
        set((state) => {
          const parentTask = state.tasks.find((t) => t.id === taskId);
          if (!parentTask) return {};

          const subtask = (parentTask.subtasks ?? []).find((s) => s.id === subtaskId);
          if (!subtask) return {};

          // find the column that comes just before the parent's column
          const parentCol = state.columns.find((c) => c.id === parentTask.columnId);
          if (!parentCol) return {};

          const sortedCols = [...state.columns].sort((a, b) => a.position - b.position);
          const parentColIdx = sortedCols.findIndex((c) => c.id === parentTask.columnId);
          const targetCol = parentColIdx > 0 ? sortedCols[parentColIdx - 1] : sortedCols[0];

          // remove subtask from parent
          const tasksWithoutSub = state.tasks.map((t) =>
            t.id !== taskId
              ? t
              : { ...t, subtasks: (t.subtasks ?? []).filter((s) => s.id !== subtaskId) }
          );

          // new standalone task from the subtask
          const colTasks = tasksWithoutSub.filter((t) => t.columnId === targetCol.id);
          const newTask: Task = {
            id: genId(),
            columnId: targetCol.id,
            content: subtask.content,
            position: colTasks.length,
            createdAt: subtask.createdAt,
            subtasks: [],
            parentTaskId: taskId,
          };

          return { tasks: [...tasksWithoutSub, newTask] };
        }),

      reattachToParent: (taskId) =>
        set((state) => {
          const task = state.tasks.find((t) => t.id === taskId);
          if (!task || !task.parentTaskId) return {};

          const parent = state.tasks.find((t) => t.id === task.parentTaskId);
          if (!parent) return {};

          // remove the promoted card, add it back as a subtask on the parent
          const tasksWithoutPromoted = state.tasks.filter((t) => t.id !== taskId);
          const restoredSubtask: Subtask = {
            id: genId(),
            content: task.content,
            completed: false,
            createdAt: task.createdAt,
          };

          return {
            tasks: tasksWithoutPromoted.map((t) =>
              t.id !== task.parentTaskId
                ? t
                : { ...t, subtasks: [...(t.subtasks ?? []), restoredSubtask] }
            ),
          };
        }),
    }),
    { name: "taskboard-storage" }
  )
);
