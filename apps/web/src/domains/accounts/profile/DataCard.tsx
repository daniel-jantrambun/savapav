import { useState } from "react";
import { toast } from "../../../shared/toast";
import { Button, Card, ConfirmDialog, errorMessage, StableLabel } from "../../../shared/ui";
import { accountsApi } from "../api";

export function DataCard() {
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
