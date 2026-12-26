import { useEffect, useState } from "react";
import { toast } from "../../../shared/toast";
import { errorMessage } from "../../../shared/ui";
import { activitiesApi, type SyncProgress } from "../api";

const POLL_MS = 3000;

/**
 * Synchro Garmin complète, en tâche de fond côté serveur : on suit son avancement, même après avoir quitté la page.
 * `onDone` (stable, via useCallback) est appelé quand elle se termine.
 */
export function useFullSync(onDone: () => void) {
  const [fullSync, setFullSync] = useState<SyncProgress | null>(null);

  useEffect(() => {
    activitiesApi
      .garminSyncAllStatus()
      .then((p) => setFullSync(p.phase ? p : null))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!fullSync?.running) return;
    const timer = setInterval(() => {
      activitiesApi
        .garminSyncAllStatus()
        .then((p) => {
          setFullSync(p);
          if (!p.running) onDone();
        })
        .catch(() => {});
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [fullSync?.running, onDone]);

  async function start() {
    toast.clear();
    try {
      setFullSync(await activitiesApi.garminSyncAll());
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return { fullSync, start };
}
