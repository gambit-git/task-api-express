import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiHttpError, apiRequest } from "../src/api.js";
import { deleteTask, getTask, listTasks, register } from "../src/task-api.js";
import type { Task, TaskListQuery, TaskListResponse } from "../src/types.js";

const query: TaskListQuery = {
  page: 2,
  limit: 5,
  status: "pending",
  search: "documentar",
  sortBy: "createdAt",
  order: "desc",
};

const listResponse: TaskListResponse = {
  data: [],
  meta: {
    page: 2,
    limit: 5,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  },
};

const task: Task = {
  id: "67112bfe47963b2be12c43b1",
  title: "Revisar el detalle",
  status: "pending",
  priority: "medium",
  createdAt: "2026-10-02T12:00:00.000Z",
  updatedAt: "2026-10-02T12:00:00.000Z",
};

type FetchMock = ReturnType<
  typeof vi.fn<
    (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>
  >
>;

const stubFetch = (response: Response): FetchMock => {
  const fetchMock =
    vi.fn<
      (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>
    >();
  fetchMock.mockResolvedValueOnce(response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("cliente HTTP de tareas", () => {
  it("construye la consulta y envía el token Bearer", async () => {
    const fetchMock = stubFetch(json(listResponse));

    await expect(listTasks(query, "token-de-prueba")).resolves.toEqual(
      listResponse,
    );
    expect(fetchMock).toHaveBeenCalledOnce();

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(String(url)).toContain("/api/tasks?page=2&limit=5");
    expect(String(url)).toContain("status=pending");
    expect(String(url)).toContain("search=documentar");
    expect(new Headers(init?.headers).get("Authorization")).toBe(
      "Bearer token-de-prueba",
    );
  });

  it("acepta una eliminación 204 sin intentar analizar JSON", async () => {
    stubFetch(new Response(null, { status: 204 }));

    await expect(
      deleteTask("67112bfe47963b2be12c43b1", "token"),
    ).resolves.toBeUndefined();
  });

  it("convierte el contrato de error de la API en ApiHttpError", async () => {
    stubFetch(
      json(
        {
          error: {
            code: "FORBIDDEN",
            message: "No tienes permisos.",
            requestId: "req-123",
          },
        },
        403,
      ),
    );

    await expect(
      apiRequest("/api/tasks/id", { method: "DELETE" }, "token"),
    ).rejects.toMatchObject<Partial<ApiHttpError>>({
      status: 403,
      code: "FORBIDDEN",
      requestId: "req-123",
    });
  });
});

describe("registro y detalle de tarea", () => {
  it("envía confirmPassword al registrar, como exige la API", async () => {
    const fetchMock = stubFetch(json({ data: { user: {} } }, 201));

    await register(
      "Ana",
      "ana@example.com",
      "frase segura de prueba",
      "frase segura de prueba",
    );

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(String(url)).toContain("/api/auth/register");
    expect(JSON.parse(String(init?.body))).toEqual({
      name: "Ana",
      email: "ana@example.com",
      password: "frase segura de prueba",
      confirmPassword: "frase segura de prueba",
    });
  });

  it("consulta una tarea por id con el token Bearer", async () => {
    const fetchMock = stubFetch(json({ data: task }));

    await expect(getTask(task.id, "token-de-prueba")).resolves.toEqual({
      data: task,
    });

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(String(url)).toMatch(new RegExp(`/api/tasks/${task.id}$`));
    expect(init?.method).toBeUndefined();
    expect(new Headers(init?.headers).get("Authorization")).toBe(
      "Bearer token-de-prueba",
    );
  });

  it("distingue 404 y 401 al consultar el detalle", async () => {
    stubFetch(
      json(
        {
          error: {
            code: "TASK_NOT_FOUND",
            message: "No existe.",
            requestId: "r-404",
          },
        },
        404,
      ),
    );
    await expect(getTask(task.id, "token")).rejects.toMatchObject({
      status: 404,
      code: "TASK_NOT_FOUND",
    });

    stubFetch(
      json(
        { error: { code: "INVALID_TOKEN", message: "El token no es válido." } },
        401,
      ),
    );
    await expect(getTask(task.id, "token")).rejects.toMatchObject({
      status: 401,
      code: "INVALID_TOKEN",
    });
  });
});
