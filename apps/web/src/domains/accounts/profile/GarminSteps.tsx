import type { FormEvent } from "react";
import { Alert, Button, Field, StableLabel } from "../../../shared/ui";
import type { Bind } from "../../../shared/useFields";
import type { GarminStatus } from "../api";
import type { GarminFields } from "./useGarminAccount";

type FormProps = { bind: Bind<GarminFields>; busy: boolean; onSubmit: (event: FormEvent) => void };

export function GarminCredentials({ bind, busy, onSubmit }: FormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <p className="text-sm text-ink-2">
        Votre mot de passe Garmin sert une seule fois à obtenir une autorisation d'accès. Il n'est jamais
        enregistré ; seule l'autorisation l'est, chiffrée.
      </p>
      <Field label="Email Garmin" type="email" autoComplete="off" {...bind("email")} required />
      <Field label="Mot de passe Garmin" type="password" autoComplete="off" {...bind("password")} required />
      <Button type="submit" disabled={busy}>
        <StableLabel labels={["Connecter mon compte", "Connexion à Garmin…"]} shown={busy ? 1 : 0} />
      </Button>
    </form>
  );
}

/** Code de vérification demandé par Garmin après l'email et le mot de passe. */
export function GarminCode({ bind, busy, onSubmit, onCancel }: FormProps & { onCancel: () => void }) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <p className="text-sm text-ink-2">
        Garmin vous a envoyé un code de vérification (email ou application).
      </p>
      <Field
        label="Code de vérification"
        inputMode="numeric"
        autoComplete="one-time-code"
        {...bind("code")}
        required
      />
      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>
          <StableLabel labels={["Valider", "Vérification…"]} shown={busy ? 1 : 0} />
        </Button>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Annuler
        </Button>
      </div>
    </form>
  );
}

type ConnectedProps = { status: GarminStatus; busy: boolean; onDisconnect: () => void };

export function GarminConnected({ status, busy, onDisconnect }: ConnectedProps) {
  return (
    <div className="space-y-3">
      <p className="text-sm">
        <span className="text-good" aria-hidden>
          ●
        </span>{" "}
        Connecté
        {status.last_sync_at &&
          ` · dernière synchro le ${new Date(status.last_sync_at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}`}
      </p>
      {status.last_error && (
        <Alert>
          La dernière synchro a échoué. Si ça persiste, déconnectez puis reconnectez votre compte. (
          {status.last_error})
        </Alert>
      )}
      <Button variant="danger" onClick={onDisconnect} disabled={busy}>
        Déconnecter Garmin
      </Button>
    </div>
  );
}
