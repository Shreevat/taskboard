export type Id = string | number;

export interface Subtask {
  id: Id;
  content: string;
  completed: boolean;
  createdAt: string;
}

export interface Task {
  id: Id;
  columnId: Id;
  content: string;
  position: number;   // order within the column (0-based)
  createdAt: string;  // ISO 8601 timestamp
  subtasks: Subtask[];
  parentTaskId?: Id;   // set when this task was promoted from a subtask
}

export interface Column {
  id: Id;
  title: string;
  position: number;   // order on the board (0-based)
}
