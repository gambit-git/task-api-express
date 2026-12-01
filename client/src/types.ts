// Reflejan los esquemas de src/docs/openapi.ts. Las fechas llegan como texto.
export type UserRole = "user" | "admin";
export type TaskStatus = "pending" | "completed";
export type TaskPriority = "low" | "medium" | "high";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface LoginData {
  user: User;
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: string;
}

export interface RegisterData {
  user: User;
}

// El estado vacío solo existe en la interfaz: no se envía a la API.
export interface TaskListQuery {
  page: number;
  limit: number;
  status: "" | TaskStatus;
  search: string;
  sortBy: "title" | "status" | "createdAt" | "updatedAt";
  order: "asc" | "desc";
}

export interface CreateTaskInput {
  title: string;
}

export interface UpdateTaskInput {
  title?: string;
  status?: TaskStatus;
}

export interface ApiEnvelope<T> {
  data: T;
}

export interface TaskListResponse {
  data: Task[];
  meta: PaginationMeta;
}

export interface ApiErrorData {
  code: string;
  message: string;
  details?: unknown[];
  requestId?: string;
}
