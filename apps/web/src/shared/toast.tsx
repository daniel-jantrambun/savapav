import { useEffect, useState, useSyncExternalStore } from "react";

// Résultat d'une action de l'utilisateur, affiché par-dessus la page. L'état de la page reste dans une `Alert`.

type Toast = { id: number; kind: "error" | "success"; text: string };

const MAX_TOASTS = 3;
const MIN_DURATION_MS = 5000;
const READING_MS_PER_CHARACTER = 80;

let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

function update(next: Toast[]) {
  toasts = next;
  for (const listener of listeners) listener();
}

function add(kind: Toast["kind"], text: string) {
  // Le même message ne s'empile pas : il est remplacé.
  const others = toasts.filter((t) => t.text !== text);
  update([...others, { id: nextId++, kind, text }].slice(-MAX_TOASTS));
}

export const toast = {
  /** Disparaît seul, après le temps de le lire. */
  success: (text: string) => add("success", text),
  /** Reste affiché jusqu'à ce qu'on le ferme. */
  error: (text: string) => add("error", text),
  /** À appeler au début d'une action : les anciens messages ne la concernent pas. */
  clear: () => update([]),
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function ToastItem({ id, kind, text }: Toast) {
  const [paused, setPaused] = useState(false);
  const close = () => update(toasts.filter((t) => t.id !== id));

  useEffect(() => {
    if (kind === "error" || paused) return;
    const duration = Math.max(MIN_DURATION_MS, text.length * READING_MS_PER_CHARACTER);
    const timer = setTimeout(() => update(toasts.filter((t) => t.id !== id)), duration);
    return () => clearTimeout(timer);
  }, [id, kind, text, paused]);

  return (
    <li
      role={kind === "error" ? "alert" : undefined}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={`pointer-events-auto flex w-full max-w-md items-start gap-2 rounded-lg border bg-surface py-1 pr-1 pl-3 text-sm text-ink shadow-lg transition-opacity starting:opacity-0 ${
        kind === "error" ? "border-critical" : "border-good"
      }`}
    >
      <span aria-hidden className={`py-2 ${kind === "error" ? "text-critical" : "text-good"}`}>
        {kind === "error" ? "■" : "✓"}
      </span>
      <span className="min-w-0 flex-1 py-2 break-words">{text}</span>
      <button
        type="button"
        aria-label="Fermer"
        onClick={close}
        className="size-10 shrink-0 rounded-lg text-ink-3 hover:bg-surface-2 hover:text-ink"
      >
        <span aria-hidden>✕</span>
      </button>
    </li>
  );
}

/** Affiche les toasts. Une seule fois, à la racine de l'application, au-dessus de la barre d'onglets du téléphone. */
export function Toaster() {
  const shown = useSyncExternalStore(subscribe, () => toasts);
  return (
    <ol
      aria-label="Notifications"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 flex flex-col items-center gap-2 px-4 sm:bottom-6"
    >
      {shown.map((t) => (
        <ToastItem key={t.id} {...t} />
      ))}
    </ol>
  );
}
