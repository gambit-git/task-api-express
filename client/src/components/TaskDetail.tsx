import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { ApiHttpError } from "../api.js";
import { getTask } from "../task-api.js";
import type { Task } from "../types.js";

interface TaskDetailProps {
  token: string;
  onUnauthorized: () => void;
}

type DetailState =
  | { kind: "loading" }
  | { kind: "found"; task: Task }
  | { kind: "error"; status: number | null; message: string };

const formatDate = (value: string): string =>
  new Date(value).toLocaleString("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
  });

const describeError = (error: unknown): DetailState => {
  if (error instanceof ApiHttpError) {
    const reference = error.requestId ? ` Referencia: ${error.requestId}.` : "";

    if (error.status === 404) {
      return {
        kind: "error",
        status: 404,
        message: `La tarea no existe o ya fue eliminada.${reference}`,
      };
    }

    return {
      kind: "error",
      status: error.status,
      message: `${error.message}${reference}`,
    };
  }

  return {
    kind: "error",
    status: null,
    message: "No fue posible comunicarse con la API.",
  };
};

// La tarea se consulta con GET /api/tasks/:id; no se reutiliza la lista.
export function TaskDetail({ token, onUnauthorized }: TaskDetailProps) {
  const { id = "" } = useParams();
  const [state, setState] = useState<DetailState>({ kind: "loading" });

  useEffect(() => {
    let active = true;
    setState({ kind: "loading" });

    getTask(id, token).then(
      (response) => {
        if (active) setState({ kind: "found", task: response.data });
      },
      (error: unknown) => {
        if (!active) return;
        if (error instanceof ApiHttpError && error.status === 401) {
          onUnauthorized();
          return;
        }
        setState(describeError(error));
      },
    );

    return () => {
      active = false;
    };
  }, [id, token, onUnauthorized]);

  return (
    <article className="panel" aria-live="polite">
      <Link className="back-link" to="/">
        ← Volver a la lista
      </Link>
      {state.kind === "loading" && <p>Cargando la tarea...</p>}
      {state.kind === "error" && (
        <>
          <h2>{state.status === 404 ? "Tarea no encontrada" : "Error"}</h2>
          <p role="alert">{state.message}</p>
        </>
      )}
      {state.kind === "found" && (
        <>
          <h2>{state.task.title}</h2>
          <dl className="detail-list">
            <div>
              <dt>Estado</dt>
              <dd>
                <span className={`badge ${state.task.status}`}>
                  {state.task.status}
                </span>
              </dd>
            </div>
            <div>
              <dt>Prioridad</dt>
              <dd>{state.task.priority}</dd>
            </div>
            <div>
              <dt>Descripción</dt>
              <dd>{state.task.description ?? "Sin descripción"}</dd>
            </div>
            <div>
              <dt>Creada</dt>
              <dd>{formatDate(state.task.createdAt)}</dd>
            </div>
            <div>
              <dt>Actualizada</dt>
              <dd>{formatDate(state.task.updatedAt)}</dd>
            </div>
            <div>
              <dt>Identificador</dt>
              <dd>{state.task.id}</dd>
            </div>
          </dl>
        </>
      )}
    </article>
  );
}
