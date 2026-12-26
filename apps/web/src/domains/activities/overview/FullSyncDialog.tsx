import { ConfirmDialog } from "../../../shared/ui";

type Props = { open: boolean; onConfirm: () => void; onCancel: () => void };

export function FullSyncDialog({ open, onConfirm, onCancel }: Props) {
  return (
    <ConfirmDialog
      open={open}
      title="Synchroniser tout l'historique Garmin ?"
      confirmLabel="Tout synchroniser"
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <p>
        Toutes vos activités Garmin Connect seront téléchargées puis importées. Celles déjà présentes sont
        sautées.
      </p>
      <p>
        C'est long : une pause sépare chaque téléchargement pour ne pas être bloqué par Garmin, soit{" "}
        <strong className="text-ink">20 à 40 min pour 1 000 activités</strong>. La synchro continue sur le
        serveur si vous quittez cette page.
      </p>
      <p>
        Si Garmin limite les requêtes, la synchro s'arrête en gardant ce qui a été téléchargé : relancez-la
        plus tard, elle reprendra où elle s'était arrêtée.
      </p>
    </ConfirmDialog>
  );
}
