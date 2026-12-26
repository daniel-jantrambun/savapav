import type { FormEvent } from "react";
import { Button, Field } from "../../../shared/ui";

type Props = {
  name: string;
  busy: boolean;
  password: string;
  onChange: (password: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
};

export function ResetPassword({ name, busy, password, onChange, onSubmit, onCancel }: Props) {
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
  };
  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg bg-surface-2 p-3">
      <Field
        label={`Nouveau mot de passe pour ${name}`}
        type="text"
        autoComplete="off"
        minLength={10}
        value={password}
        onChange={(e) => onChange(e.target.value)}
        hint="10 caractères minimum. Affiché en clair pour pouvoir le transmettre."
        required
      />
      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>
          Enregistrer
        </Button>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Annuler
        </Button>
      </div>
    </form>
  );
}
