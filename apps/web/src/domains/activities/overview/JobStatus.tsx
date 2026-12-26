import { Alert, Spinner } from "../../../shared/ui";
import type { ImportProgress, SyncProgress } from "../api";

const PHASE_LABELS: Record<NonNullable<SyncProgress["phase"]>, string> = {
  connexion: "Connexion à Garmin…",
  liste: "Recherche de vos activités chez Garmin…",
  telechargement: "Téléchargement",
  import: "Import des nouvelles activités…",
  termine: "Synchronisation complète terminée",
  erreur: "Synchronisation complète interrompue",
};

/** Avancement de l'import d'un fichier : envoi, puis lecture côté serveur. */
export function ImportStatus({ sending, job }: { sending: boolean; job: ImportProgress | null }) {
  return (
    <>
      {sending && (
        <div className="mt-4">
          <Spinner label="Envoi du fichier…" />
        </div>
      )}
      {job?.running && (
        <div className="mt-4" aria-live="polite">
          <Spinner
            label={`Import en cours : ${job.files ?? 0} fichier(s) lu(s), ${job.imported ?? 0} activité(s) importée(s)…`}
          />
        </div>
      )}
    </>
  );
}

function DownloadProgress({ done, total, found }: { done: number; total: number; found?: number }) {
  return (
    <>
      <div
        className="h-2 rounded-full bg-surface-2"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-label="Téléchargement des activités"
      >
        <div className="h-2 rounded-full bg-accent" style={{ width: `${(done / total) * 100}%` }} />
      </div>
      <p className="text-xs text-ink-3">
        {found} activités chez Garmin, {total} à télécharger. Encore ~
        {Math.max(1, Math.round(((total - done) * 2) / 60))} min.
      </p>
    </>
  );
}

/** Avancement, puis bilan, de la synchro Garmin complète. */
export function FullSyncStatus({ progress }: { progress: SyncProgress }) {
  const phase = progress.phase ?? "connexion";
  const total = progress.to_download ?? 0;
  const done = progress.downloaded ?? 0;
  return (
    <div className="mt-4 space-y-2 rounded-lg border border-border px-3 py-2 text-sm" aria-live="polite">
      <p className="font-medium">
        {PHASE_LABELS[phase]}
        {phase === "telechargement" && total > 0 && ` : ${done} / ${total}`}
      </p>
      {phase === "liste" && <p className="text-xs text-ink-3">{progress.found ?? 0} activités trouvées</p>}
      {phase === "telechargement" && total > 0 && (
        <DownloadProgress done={done} total={total} found={progress.found} />
      )}
      {phase === "termine" && (
        <p className="text-xs text-ink-3">
          {progress.found} activités chez Garmin, {progress.downloaded} téléchargées, {progress.imported}{" "}
          importées.
        </p>
      )}
      {phase === "erreur" && progress.error && <Alert>{progress.error}</Alert>}
    </div>
  );
}
