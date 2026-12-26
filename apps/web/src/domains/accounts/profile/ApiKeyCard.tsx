import { useState } from "react";
import { toast } from "../../../shared/toast";
import { Button, Card, ConfirmDialog, Field, StableLabel } from "../../../shared/ui";
import { useAction } from "../../../shared/useAction";
import { accountsApi } from "../api";
import { useAuth, useUser } from "../auth";

/** Réservée aux administrateurs. Une clé qui vient d'être générée s'affiche en clair. */
export function ApiKeyCard() {
  const user = useUser();
  const { setUser } = useAuth();
  const [revealed, setRevealed] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { busy, run } = useAction();

  const generate = () => {
    setConfirming(false);
    return run(async () => {
      setUser(await accountsApi.regenerateApiKey());
      setRevealed(true);
      toast.success("Nouvelle API key générée.");
    });
  };

  if (!user.is_admin) return null;
  return (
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
            <KeyField apiKey={user.api_key} revealed={revealed} onToggle={() => setRevealed((r) => !r)} />
            <Button variant="secondary" onClick={() => setConfirming(true)} disabled={busy}>
              <StableLabel labels={["Générer une nouvelle clé", "Génération…"]} shown={busy ? 1 : 0} />
            </Button>
          </>
        )}
      </div>
      <ConfirmNewKey open={confirming} onConfirm={generate} onCancel={() => setConfirming(false)} />
    </Card>
  );
}

type ConfirmProps = { open: boolean; onConfirm: () => void; onCancel: () => void };

function ConfirmNewKey({ open, onConfirm, onCancel }: ConfirmProps) {
  return (
    <ConfirmDialog
      open={open}
      title="Générer une nouvelle API key ?"
      confirmLabel="Générer"
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <p>L'ancienne clé cessera immédiatement de fonctionner.</p>
    </ConfirmDialog>
  );
}

type KeyFieldProps = { apiKey: string; revealed: boolean; onToggle: () => void };

function KeyField({ apiKey, revealed, onToggle }: KeyFieldProps) {
  return (
    <div className="flex items-end gap-2">
      <div className="min-w-0 flex-1">
        <Field
          label="API Key"
          type={revealed ? "text" : "password"}
          value={apiKey}
          readOnly
          autoComplete="off"
          spellCheck={false}
        />
      </div>
      <Button variant="secondary" onClick={onToggle} aria-pressed={revealed}>
        <StableLabel labels={["Révéler", "Cacher"]} shown={revealed ? 1 : 0} />
      </Button>
    </div>
  );
}
