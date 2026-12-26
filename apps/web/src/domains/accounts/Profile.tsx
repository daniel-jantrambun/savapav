import { type FormEvent, useCallback, useEffect, useState } from "react";
import { toast } from "../../shared/toast";
import {
  Alert,
  Button,
  Card,
  ConfirmDialog,
  errorMessage,
  Field,
  Spinner,
  StableLabel,
} from "../../shared/ui";
import { accountsApi, type GarminStatus } from "./api";
import { useAuth, useUser } from "./auth";

export function ProfilePage() {
  const { logout } = useAuth();
  return (
    <>
      <ProfileCard />
      <APIKeyCard />
      <GarminCard />
      <DataCard />
      <PasswordCard />
      <Button variant="danger" className="w-full sm:w-auto" onClick={logout}>
        Se déconnecter
      </Button>
    </>
  );
}

function ProfileCard() {
  const user = useUser();
  const { setUser } = useAuth();
  const [name, setName] = useState(user.display_name);
  const [hrRest, setHrRest] = useState(String(user.hr_rest));
  const [hrMax, setHrMax] = useState(String(user.hr_max));

  async function submit(event: FormEvent) {
    event.preventDefault();
    toast.clear();
    try {
      setUser(
        await accountsApi.updateMe({
          display_name: name.trim(),
          hr_rest: Number(hrRest),
          hr_max: Number(hrMax),
        }),
      );
      toast.success("Profil enregistré.");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <Card title="Profil">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nom affiché" value={name} onChange={(e) => setName(e.target.value)} required />
        <div className="grid grid-cols-2 gap-3">
          <Field
            label="FC de repos"
            type="number"
            inputMode="numeric"
            min={30}
            max={100}
            value={hrRest}
            onChange={(e) => setHrRest(e.target.value)}
            hint="bpm, mesurée au réveil"
          />
          <Field
            label="FC max"
            type="number"
            inputMode="numeric"
            min={120}
            max={230}
            value={hrMax}
            onChange={(e) => setHrMax(e.target.value)}
            hint="bpm, la plus haute observée"
          />
        </div>
        <p className="text-xs text-ink-3">
          Elles servent à calculer la charge de chaque séance à partir de votre fréquence cardiaque.
        </p>
        <Button type="submit">Enregistrer</Button>
      </form>
    </Card>
  );
}

function APIKeyCard() {
  const user = useUser();
  const { setUser } = useAuth();
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);

  async function generate() {
    setConfirmRegenerate(false);
    setBusy(true);
    toast.clear();
    try {
      setUser(await accountsApi.regenerateApiKey());
      setRevealed(true);
      toast.success("Nouvelle API key générée.");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    user.is_admin && (
      <Card title="API Key">
        <div className="space-y-4">
          {user.api_key === null ? (
            <>
              <p className="text-sm text-ink-2">Aucune API key pour ce compte.</p>
              <Button onClick={generate} disabled={busy}>
                <StableLabel labels={["Générer une API key", "Génération…"]} shown={busy ? 1 : 0} />
              </Button>
            </>
          ) : (
            <>
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <Field
                    label="API Key"
                    type={revealed ? "text" : "password"}
                    value={user.api_key}
                    readOnly
                    autoComplete="off"
                    spellCheck={false}
                  />
                </div>
                <Button variant="secondary" onClick={() => setRevealed((r) => !r)} aria-pressed={revealed}>
                  <StableLabel labels={["Révéler", "Cacher"]} shown={revealed ? 1 : 0} />
                </Button>
              </div>
              <Button variant="secondary" onClick={() => setConfirmRegenerate(true)} disabled={busy}>
                <StableLabel labels={["Générer une nouvelle clé", "Génération…"]} shown={busy ? 1 : 0} />
              </Button>
            </>
          )}
        </div>
        <ConfirmDialog
          open={confirmRegenerate}
          title="Générer une nouvelle API key ?"
          confirmLabel="Générer"
          onConfirm={generate}
          onCancel={() => setConfirmRegenerate(false)}
        >
          <p>L'ancienne clé cessera immédiatement de fonctionner.</p>
        </ConfirmDialog>
      </Card>
    )
  );
}

function GarminCard() {
  const [status, setStatus] = useState<GarminStatus | null>(null);
  const [step, setStep] = useState<"credentials" | "mfa">("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const refresh = useCallback(() => accountsApi.garminStatus().then(setStatus), []);

  useEffect(() => {
    refresh().catch((e) => setLoadError(errorMessage(e)));
  }, [refresh]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    toast.clear();
    try {
      await action();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const connect = (event: FormEvent) => {
    event.preventDefault();
    run(async () => {
      const { status: result } = await accountsApi.garminConnect(email.trim(), password);
      // Le mot de passe ne reste pas en mémoire dans la page une fois envoyé.
      setPassword("");
      if (result === "needs_mfa") {
        setStep("mfa");
      } else {
        await refresh();
        toast.success("Compte Garmin connecté. Lancez une synchro depuis Activités.");
      }
    });
  };

  const submitMfa = (event: FormEvent) => {
    event.preventDefault();
    run(async () => {
      await accountsApi.garminMfa(code.trim());
      setCode("");
      setStep("credentials");
      await refresh();
      toast.success("Compte Garmin connecté. Lancez une synchro depuis Activités.");
    });
  };

  const disconnect = () =>
    run(async () => {
      await accountsApi.garminDisconnect();
      await refresh();
    });

  if (loadError) return <Alert>{loadError}</Alert>;
  return (
    <Card title="Garmin Connect">
      {status === null ? (
        <Spinner />
      ) : status.connected ? (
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
          <Button variant="danger" onClick={disconnect} disabled={busy}>
            Déconnecter Garmin
          </Button>
        </div>
      ) : step === "mfa" ? (
        <form onSubmit={submitMfa} className="space-y-4">
          <p className="text-sm text-ink-2">
            Garmin vous a envoyé un code de vérification (email ou application).
          </p>
          <Field
            label="Code de vérification"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
          />
          <div className="flex gap-2">
            <Button type="submit" disabled={busy}>
              <StableLabel labels={["Valider", "Vérification…"]} shown={busy ? 1 : 0} />
            </Button>
            <Button variant="secondary" onClick={() => setStep("credentials")} disabled={busy}>
              Annuler
            </Button>
          </div>
        </form>
      ) : (
        <form onSubmit={connect} className="space-y-4">
          <p className="text-sm text-ink-2">
            Votre mot de passe Garmin sert une seule fois à obtenir une autorisation d'accès. Il n'est jamais
            enregistré ; seule l'autorisation l'est, chiffrée.
          </p>
          <Field
            label="Email Garmin"
            type="email"
            autoComplete="off"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Field
            label="Mot de passe Garmin"
            type="password"
            autoComplete="off"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <Button type="submit" disabled={busy}>
            <StableLabel labels={["Connecter mon compte", "Connexion à Garmin…"]} shown={busy ? 1 : 0} />
          </Button>
        </form>
      )}
    </Card>
  );
}

function DataCard() {
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function deleteActivities() {
    setConfirmDelete(false);
    setBusy(true);
    toast.clear();
    try {
      const { deleted } = await accountsApi.deleteActivities();
      toast.success(`${deleted} activité(s) supprimée(s) de l'application.`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Données">
      <div className="space-y-3">
        <p className="text-sm text-ink-2">
          Efface toutes vos activités de l'application, qu'elles viennent de Garmin ou d'un import de
          fichiers.
        </p>
        <Button variant="danger" onClick={() => setConfirmDelete(true)} disabled={busy}>
          <StableLabel labels={["Supprimer mes activités", "Suppression…"]} shown={busy ? 1 : 0} />
        </Button>
      </div>
      <ConfirmDialog
        open={confirmDelete}
        title="Supprimer toutes vos activités ?"
        confirmLabel="Supprimer"
        onConfirm={deleteActivities}
        onCancel={() => setConfirmDelete(false)}
      >
        <p>
          Toutes vos activités sont effacées de l'application : la liste, les graphes et la courbe
          forme/fatigue repartent de zéro. Vos plans sont conservés.
        </p>
        <p>
          Votre compte Garmin Connect n'est pas touché. Les fichiers déjà téléchargés restent sur le NAS : la
          prochaine synchro Garmin les réimportera.
        </p>
      </ConfirmDialog>
    </Card>
  );
}

function PasswordCard() {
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
