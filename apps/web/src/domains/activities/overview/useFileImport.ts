import { useEffect, useState } from "react";
import { toast } from "../../../shared/toast";
import { activitiesApi, type ImportProgress } from "../api";

const POLL_MS = 2000;

function showImportResult(p: ImportProgress) {
  if (p.error) return toast.error(p.error);
  const skipped = p.skipped ? `, ${p.skipped} fichier(s) ignoré(s)` : "";
  toast.success(`${p.imported ?? 0} activité(s) importée(s)${skipped}.`);
}

/**
 * Import d'un fichier, en tâche de fond côté serveur : un export complet prend plusieurs minutes.
 * `onDone` (stable, via useCallback) est appelé quand il se termine.
 */
export function useFileImport(onDone: () => void) {
  const [importJob, setImportJob] = useState<ImportProgress | null>(null);

  useEffect(() => {
    activitiesApi
      .importStatus()
      .then((p) => setImportJob(p.running ? p : null))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!importJob?.running) return;
    const timer = setInterval(() => {
      activitiesApi
        .importStatus()
        .then((p) => {
          if (p.running) return setImportJob(p);
          setImportJob(null);
          showImportResult(p);
          onDone();
        })
        .catch(() => {});
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [importJob?.running, onDone]);

  const send = async (file: File) => setImportJob(await activitiesApi.importFile(file));

  return { importJob, send };
}
