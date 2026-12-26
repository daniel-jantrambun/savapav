import { type FormEvent, useState } from "react";
import { toast } from "../../../shared/toast";
import { Button, Card, Field, StableLabel } from "../../../shared/ui";
import { useAction } from "../../../shared/useAction";
import { type Bind, useFields } from "../../../shared/useFields";
import { accountsApi } from "../api";

const EMPTY = { displayName: "", username: "", password: "" };

export function NewAccountCard({ onCreated }: { onCreated: () => void }) {
  const { values, set, bind } = useFields(EMPTY);
  const [isAdmin, setIsAdmin] = useState(false);
  const { busy, run } = useAction();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    run(async () => {
      const user = await accountsApi.createAccount({
        username: values.username.trim(),
        password: values.password,
        display_name: values.displayName.trim() || undefined,
        is_admin: isAdmin,
      });
      toast.success(
        `Compte de ${user.display_name} créé. Transmettez-lui son nom d'utilisateur (${user.username}) et son mot de passe.`,
      );
      set(EMPTY);
      setIsAdmin(false);
      onCreated();
    });
  };

  return (
    <Card title="Nouveau compte">
      <form onSubmit={submit} className="space-y-4">
        <NewAccountFields bind={bind} />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-[var(--accent)]"
            checked={isAdmin}
            onChange={(e) => setIsAdmin(e.target.checked)}
          />
          Administrateur (peut gérer les comptes)
        </label>
        <Button type="submit" disabled={busy}>
          <StableLabel labels={["Créer le compte", "Création…"]} shown={busy ? 1 : 0} />
        </Button>
      </form>
    </Card>
  );
}

function NewAccountFields({ bind }: { bind: Bind<typeof EMPTY> }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Prénom" {...bind("displayName")} />
        <Field
          label="Nom d'utilisateur"
          autoComplete="off"
          autoCapitalize="none"
          {...bind("username")}
          hint="Lettres, chiffres, . _ -"
          required
        />
      </div>
      <Field
        label="Mot de passe"
        type="text"
        autoComplete="off"
        minLength={10}
        {...bind("password")}
        hint="10 caractères minimum. Affiché en clair pour pouvoir le transmettre ; la personne pourra le changer."
        required
      />
    </>
  );
}
