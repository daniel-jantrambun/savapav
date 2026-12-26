import { Button, StableLabel } from "../../../shared/ui";

type Props = { name: string; busy: boolean; onConfirm: () => void; onCancel: () => void };

export function DeleteAccount({ name, busy, onConfirm, onCancel }: Props) {
  return (
    <div className="space-y-3 rounded-lg border border-critical/40 p-3">
      <p className="text-sm">
        Supprimer le compte de <strong>{name}</strong> ? Ses activités, ses plans et sa connexion Garmin
        seront définitivement effacés.
      </p>
      <div className="flex gap-2">
        <Button variant="danger" disabled={busy} onClick={onConfirm}>
          <StableLabel labels={["Supprimer définitivement", "Suppression…"]} shown={busy ? 1 : 0} />
        </Button>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Annuler
        </Button>
      </div>
    </div>
  );
}
