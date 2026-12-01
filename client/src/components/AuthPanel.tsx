import { useState, type FormEvent } from "react";

interface AuthPanelProps {
  busy: boolean;
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (
    name: string,
    email: string,
    password: string,
    confirmPassword: string,
  ) => Promise<void>;
}

export function AuthPanel({ busy, onLogin, onRegister }: AuthPanelProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [problem, setProblem] = useState("");

  const changeMode = (next: "login" | "register"): void => {
    setMode(next);
    setProblem("");
    setPassword("");
    setConfirmPassword("");
  };

  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setProblem("");

    if (mode === "register") {
      if (password !== confirmPassword) {
        setProblem("Las contraseñas no coinciden.");
        return;
      }
      await onRegister(name, email, password, confirmPassword);
    } else {
      await onLogin(email, password);
    }

    setPassword("");
    setConfirmPassword("");
  };

  return (
    <section className="panel auth-panel" aria-labelledby="auth-title">
      <div className="tab-list" aria-label="Opciones de acceso">
        <button
          type="button"
          className={mode === "login" ? "active" : "secondary"}
          onClick={() => changeMode("login")}
        >
          Iniciar sesión
        </button>
        <button
          type="button"
          className={mode === "register" ? "active" : "secondary"}
          onClick={() => changeMode("register")}
        >
          Crear cuenta
        </button>
      </div>
      <h2 id="auth-title">{mode === "login" ? "Acceso" : "Registro"}</h2>
      <form onSubmit={(event) => void submit(event)}>
        {mode === "register" && (
          <div>
            <label htmlFor="name">Nombre</label>
            <input
              id="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              minLength={2}
              maxLength={80}
              required
            />
          </div>
        )}
        <div>
          <label htmlFor="email">Correo electrónico</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="username"
            required
          />
        </div>
        <div>
          <label htmlFor="password">Contraseña</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete={
              mode === "register" ? "new-password" : "current-password"
            }
            minLength={mode === "register" ? 15 : undefined}
            required
          />
        </div>
        {mode === "register" && (
          <div>
            <label htmlFor="confirm-password">Confirmar contraseña</label>
            <input
              id="confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              autoComplete="new-password"
              required
            />
            <small>
              Usa al menos 15 caracteres. La contraseña nunca se guarda en
              React.
            </small>
          </div>
        )}
        {problem && (
          <small className="form-problem" role="alert">
            {problem}
          </small>
        )}
        <button type="submit" disabled={busy}>
          {busy
            ? "Procesando..."
            : mode === "login"
              ? "Ingresar"
              : "Registrarme"}
        </button>
      </form>
    </section>
  );
}
