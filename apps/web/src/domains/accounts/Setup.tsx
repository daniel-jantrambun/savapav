import { type FormEvent, useState } from "react";
import { Button, errorMessage, Field } from "../../shared/ui";
import { type Bind, useFields } from "../../shared/useFields";
import { AuthForm } from "./AuthForm";
import { useAuth } from "./auth";

const EMPTY = { displayName: "", username: "", password: "", confirm: "" };
const INTRO =
  "Créez le compte administrateur. Il pourra ensuite créer les comptes des autres membres de la famille.";

/** Premier lancement : aucun compte n'existe, on crée le compte administrateur. */
export function SetupPage() {
  const { setup } = useAuth();
  const { values, bind } = useFields(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const { displayName, username, password, confirm } = values;
    if (password !== confirm) {
      setError("Les deux mots de passe ne correspondent pas");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await setup({ username: username.trim(), password, display_name: displayName.trim() || undefined });
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  const action = (
    <Button type="submit" className="w-full" disabled={busy}>
      {busy ? "Création…" : "Créer le compte administrateur"}
    </Button>
  );
  return (
    <div className="grid min-h-dvh place-items-center px-4 py-8">
      <AuthForm title="Bienvenue sur Savapav" intro={INTRO} error={error} onSubmit={submit} action={action}>
        <SetupFields bind={bind} />
      </AuthForm>
    </div>
  );
}

function SetupFields({ bind }: { bind: Bind<typeof EMPTY> }) {
  return (
    <>
      <Field label="Prénom" {...bind("displayName")} />
      <Field
        label="Nom d'utilisateur"
        autoComplete="username"
        autoCapitalize="none"
        {...bind("username")}
        hint="Lettres, chiffres, . _ -"
        required
      />
      <Field
        label="Mot de passe"
        type="password"
        autoComplete="new-password"
        minLength={10}
        {...bind("password")}
        hint="10 caractères minimum"
        required
      />
      <Field label="Confirmation" type="password" autoComplete="new-password" {...bind("confirm")} required />
    </>
  );
}
