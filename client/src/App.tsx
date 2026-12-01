import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ApiHttpError, apiRequest } from "./api.js";
import CreateTaskForm from "./CreateTaskForm.js";
import type {
  ApiEnvelope,
  LoginData,
  Task,
  TaskListResponse,
  User,
} from "./types.js";

const TOKEN_KEY = "task-api.access-token";
const PAGE_SIZE = 10;

const messageFrom = (error: unknown): string => {
  if (error instanceof ApiHttpError) {
    const reference = error.requestId ? ` Referencia: ${error.requestId}.` : "";
    return `${error.message}${reference}`;
  }

  return "No fue posible comunicarse con la API.";
};

// Evita aplicar una respuesta que llega después de cerrar la sesión.
const isCurrentSession = (accessToken: string): boolean =>
  sessionStorage.getItem(TOKEN_KEY) === accessToken;

export default function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState<string | null>(() =>
    sessionStorage.getItem(TOKEN_KEY),
  );
  const [user, setUser] = useState<User | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [message, setMessage] = useState(
    "Inicia sesión para consultar tus tareas.",
  );
  const [busy, setBusy] = useState(false);

  const clearSession = useCallback((): void => {
    sessionStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setTasks([]);
  }, []);

  const loadProtectedData = useCallback(
    async (accessToken: string): Promise<void> => {
      try {
        setBusy(true);

        const [meResponse, taskResponse] = await Promise.all([
          apiRequest<ApiEnvelope<{ user: User }>>(
            "/api/auth/me",
            {},
            accessToken,
          ),
          apiRequest<TaskListResponse>(
            `/api/tasks?limit=${PAGE_SIZE}&sortBy=createdAt&order=desc`,
            {},
            accessToken,
          ),
        ]);

        if (!isCurrentSession(accessToken)) return;

        setUser(meResponse.data.user);
        setTasks(taskResponse.data);
        setMessage(`Se recuperaron ${taskResponse.meta.total} tareas.`);
      } catch (error: unknown) {
        if (!isCurrentSession(accessToken)) return;
        if (error instanceof ApiHttpError && error.status === 401) {
          clearSession();
        }
        setMessage(messageFrom(error));
      } finally {
        setBusy(false);
      }
    },
    [clearSession],
  );

  useEffect(() => {
    if (token) void loadProtectedData(token);
  }, [loadProtectedData, token]);

  const handleLogin = async (
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    event.preventDefault();
    setBusy(true);
    setMessage("Comprobando credenciales...");

    try {
      const response = await apiRequest<ApiEnvelope<LoginData>>(
        "/api/auth/login",
        { method: "POST", body: JSON.stringify({ email, password }) },
      );
      sessionStorage.setItem(TOKEN_KEY, response.data.accessToken);
      setToken(response.data.accessToken);
      setPassword("");
    } catch (error: unknown) {
      setMessage(messageFrom(error));
      setBusy(false);
    }
  };

  const handleCreate = async (title: string): Promise<boolean> => {
    if (!token) return false;

    try {
      const response = await apiRequest<ApiEnvelope<Task>>(
        "/api/tasks",
        { method: "POST", body: JSON.stringify({ title }) },
        token,
      );

      if (!isCurrentSession(token)) return false;

      setTasks((current) => [response.data, ...current].slice(0, PAGE_SIZE));
      setMessage(`Tarea creada: ${response.data.title}`);
      return true;
    } catch (error: unknown) {
      if (!isCurrentSession(token)) return false;
      if (error instanceof ApiHttpError && error.status === 401) {
        clearSession();
      }
      setMessage(messageFrom(error));
      return false;
    }
  };

  const handleLogout = (): void => {
    clearSession();
    setMessage("La sesión local se eliminó.");
  };

  return (
    <main className="page-shell">
      <header className="page-header">
        <div>
          <p className="eyebrow">EC3 F2 A11</p>
          <h1>Task API Client</h1>
          <p>Integración inicial de React con una API protegida por JWT.</p>
        </div>
        {token && <button onClick={handleLogout}>Cerrar sesión</button>}
      </header>

      {!token ? (
        <section className="panel login-panel" aria-labelledby="login-title">
          <h2 id="login-title">Iniciar sesión</h2>
          <form onSubmit={(event) => void handleLogin(event)}>
            <label htmlFor="email">Correo electrónico</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="username"
              required
            />
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
            <button type="submit" disabled={busy}>
              {busy ? "Ingresando..." : "Ingresar"}
            </button>
          </form>
        </section>
      ) : (
        <section className="workspace" aria-busy={busy}>
          <article className="panel">
            <h2>Identidad autenticada</h2>
            {user ? (
              <dl>
                <div>
                  <dt>Nombre</dt>
                  <dd>{user.name}</dd>
                </div>
                <div>
                  <dt>Correo</dt>
                  <dd>{user.email}</dd>
                </div>
                <div>
                  <dt>Rol</dt>
                  <dd>{user.role}</dd>
                </div>
              </dl>
            ) : (
              <p>Validando el token...</p>
            )}
          </article>
          <article className="panel">
            <div className="section-heading">
              <h2>Tareas recuperadas</h2>
              <button
                onClick={() => void loadProtectedData(token)}
                disabled={busy}
              >
                Actualizar
              </button>
            </div>
            <CreateTaskForm
              disabled={busy}
              onCreate={handleCreate}
              onInvalid={setMessage}
            />
            {tasks.length === 0 ? (
              <p>No hay tareas para mostrar.</p>
            ) : (
              <ul className="task-list">
                {tasks.map((task) => (
                  <li key={task.id}>
                    <span>{task.title}</span>
                    <strong>{task.status}</strong>
                  </li>
                ))}
              </ul>
            )}
          </article>
        </section>
      )}

      <p className="status-message" role="status">
        {message}
      </p>
    </main>
  );
}
