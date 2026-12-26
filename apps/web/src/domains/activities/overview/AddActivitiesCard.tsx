import { type ChangeEvent, useState } from "react";
import { Link } from "react-router";
import { toast } from "../../../shared/toast";
import { Button, buttonClass, Card, errorMessage, StableLabel } from "../../../shared/ui";
import { activitiesApi } from "../api";
import { FullSyncDialog } from "./FullSyncDialog";
import { FullSyncStatus, ImportStatus } from "./JobStatus";
import { useFileImport } from "./useFileImport";
import { useFullSync } from "./useFullSync";

const SYNC_LABELS = ["Synchroniser Garmin", "Synchro…"];
const IMPORT_LABELS = ["Importer un fichier", "Import…"];

type GarminButtonsProps = {
  syncing: boolean;
  disabled?: boolean;
  onSync: () => void;
  onFullSync: () => void;
};

function GarminButtons({ syncing, disabled, onSync, onFullSync }: GarminButtonsProps) {
  return (
    <>
      <Button onClick={onSync} disabled={disabled}>
        <StableLabel labels={SYNC_LABELS} shown={syncing ? 1 : 0} />
      </Button>
      <Button variant="secondary" onClick={onFullSync} disabled={disabled}>
        Tout synchroniser
      </Button>
    </>
  );
}

type ImportButtonProps = { importing?: boolean; disabled?: boolean; onFile: (file: File) => void };

function ImportButton({ importing, disabled, onFile }: ImportButtonProps) {
  function pick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // permet de choisir deux fois de suite le même fichier
    if (file) onFile(file);
  }

  return (
    <label className={`${buttonClass("secondary")} cursor-pointer`}>
      <StableLabel labels={IMPORT_LABELS} shown={importing ? 1 : 0} />
      <input type="file" accept=".fit,.zip" className="sr-only" onChange={pick} disabled={disabled} />
    </label>
  );
}

/** Synchro Garmin (rapide ou complète) et import de fichier. `busy` : requête en cours. */
function useAddActivities(onChange: () => void) {
  const [busy, setBusy] = useState<"import" | "sync" | null>(null);
  const { fullSync, start } = useFullSync(onChange);
  const { importJob, send } = useFileImport(onChange);

  async function run(kind: "import" | "sync", action: () => Promise<void>) {
    setBusy(kind);
    toast.clear();
    try {
      await action();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  const sync = () =>
    run("sync", async () => {
      const { imported } = await activitiesApi.garminSync();
      toast.success(`Synchro Garmin terminée : ${imported} activité(s) à jour.`);
      onChange();
    });
  const importFile = (file: File) => run("import", () => send(file));

  return { busy, fullSync, startFullSync: start, importJob, sync, importFile };
}

type Props = { garminConnected?: boolean; onChange: () => void };

/** `onChange` (stable, via useCallback) est appelé quand de nouvelles activités ont pu arriver. */
export function AddActivitiesCard({ garminConnected, onChange }: Props) {
  const { busy, fullSync, startFullSync, importJob, sync, importFile } = useAddActivities(onChange);
  const [confirmFull, setConfirmFull] = useState(false);
  const blocked = busy !== null || importJob?.running;

  return (
    <>
      <Card title="Ajouter des activités">
        <div className="flex flex-wrap gap-2">
          {garminConnected ? (
            <GarminButtons
              syncing={busy === "sync"}
              disabled={blocked || fullSync?.running}
              onSync={sync}
              onFullSync={() => setConfirmFull(true)}
            />
          ) : (
            <Link to="/profil" className={buttonClass("primary")}>
              Connecter Garmin
            </Link>
          )}
          <ImportButton
            importing={busy === "import" || importJob?.running}
            disabled={blocked}
            onFile={importFile}
          />
        </div>
        <p className="mt-2 text-xs text-ink-3">
          « Synchroniser » récupère les 50 dernières activités Garmin ; « Tout synchroniser », tout
          l'historique. Fichier .fit, ou le .zip de l'export complet Garmin (Compte → Exporter vos données)
          tel quel.
        </p>
        <ImportStatus sending={busy === "import"} job={importJob} />
        {fullSync && <FullSyncStatus progress={fullSync} />}
      </Card>

      <FullSyncDialog
        open={confirmFull}
        onConfirm={() => {
          setConfirmFull(false);
          startFullSync();
        }}
        onCancel={() => setConfirmFull(false)}
      />
    </>
  );
}
