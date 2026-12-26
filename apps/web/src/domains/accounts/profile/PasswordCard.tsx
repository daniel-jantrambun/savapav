import { type FormEvent, useState } from "react";
import { toast } from "../../../shared/toast";
import { Button, Card, errorMessage, Field } from "../../../shared/ui";
import { accountsApi } from "../api";

export function PasswordCard() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    toast.clear();
    try {
      await accountsApi.changePassword(current, next);
      setCurrent("");
      setNext("");
      toast.success("Mot de passe modifié. Reconnectez-vous…");
      // Le changement ferme toutes les sessions, celle-ci comprise : le prochain appel renvoie vers la connexion.
      setTimeout(() => accountsApi.me().catch(() => {}), 1500);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <Card title="Mot de passe">
      <form onSubmit={submit} className="space-y-4">
        <Field
          label="Mot de passe actuel"
          type="password"
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          required
        />
        <Field
          label="Nouveau mot de passe"
          type="password"
          autoComplete="new-password"
          minLength={10}
          value={next}
          onChange={(e) => setNext(e.target.value)}
          hint="10 caractères minimum. Vous devrez vous reconnecter."
          required
        />
        <Button type="submit">Changer le mot de passe</Button>
      </form>
    </Card>
  );
}
