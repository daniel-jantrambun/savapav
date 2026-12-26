import type { FormEvent, ReactNode } from "react";
import { Alert } from "../../shared/ui";

type Props = {
  title: string;
  intro: string;
  error: string | null;
  onSubmit: (event: FormEvent) => void;
  /** Bouton d'envoi, sous l'erreur éventuelle. */
  action: ReactNode;
  children: ReactNode;
};

/** Formulaire affiché hors de l'application : connexion et premier lancement. */
export function AuthForm({ title, intro, error, onSubmit, action, children }: Props) {
  return (
    <form
      onSubmit={onSubmit}
      className="w-full max-w-sm space-y-4 rounded-xl border border-border bg-surface p-6"
    >
      <div>
        <h1 className="text-xl font-semibold">🏃 {title}</h1>
        <p className="mt-1 text-sm text-ink-2">{intro}</p>
      </div>
      {children}
      {error && <Alert>{error}</Alert>}
      {action}
    </form>
  );
}
