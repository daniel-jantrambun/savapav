import { type FormEvent, useState } from "react";
import { Button, errorMessage, Field } from "../../shared/ui";
import { useFields } from "../../shared/useFields";
import { AuthForm } from "./AuthForm";
import { useAuth } from "./auth";

export function LoginPage() {
  const { login } = useAuth();
  const { values, bind } = useFields({ username: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(values.username.trim(), values.password);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  const action = (
    <Button type="submit" className="w-full" disabled={busy}>
      {busy ? "Connexion…" : "Se connecter"}
    </Button>
  );
  const intro = "Connectez-vous avec le compte créé pour vous.";
  return (
    <div className="grid min-h-dvh place-items-center px-4">
      <AuthForm title="Savapav" intro={intro} error={error} onSubmit={submit} action={action}>
        <Field
          label="Nom d'utilisateur"
          autoComplete="username"
          autoCapitalize="none"
          {...bind("username")}
          required
        />
        <Field
          label="Mot de passe"
          type="password"
          autoComplete="current-password"
          {...bind("password")}
          required
        />
      </AuthForm>
    </div>
  );
}
