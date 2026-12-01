import { useState, type FormEvent } from "react";

interface CreateTaskFormProps {
  disabled: boolean;
  // Devuelve true cuando la API respondió 201. El token no llega como prop.
  onCreate: (title: string) => Promise<boolean>;
  onInvalid: (message: string) => void;
}

export default function CreateTaskForm({
  disabled,
  onCreate,
  onInvalid,
}: CreateTaskFormProps) {
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    event.preventDefault();
    const trimmed = title.trim();

    if (!trimmed) {
      onInvalid("Escribe un título para la tarea.");
      return;
    }

    setSaving(true);
    const created = await onCreate(trimmed);
    if (created) setTitle("");
    setSaving(false);
  };

  return (
    <form
      className="create-form"
      onSubmit={(event) => void handleSubmit(event)}
      noValidate
    >
      <label htmlFor="title">Nueva tarea</label>
      <div className="create-row">
        <input
          id="title"
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={120}
          placeholder="Título de la tarea"
        />
        <button type="submit" disabled={disabled || saving}>
          {saving ? "Creando..." : "Crear tarea"}
        </button>
      </div>
    </form>
  );
}
