import { useEffect, useState } from "react";
import { toast } from "../../../shared/toast";
import { errorMessage } from "../../../shared/ui";
import { type Performance, performanceApi } from "../api";

const SCAN_POLL_MS = 3000;

export function usePerformance() {
  const [data, setData] = useState<Performance | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    performanceApi
      .performance()
      .then(setData)
      .catch((e) => setError(errorMessage(e)));
  }, []);

  async function rescan() {
    toast.clear();
    try {
      setData(await performanceApi.rescanPerformance());
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  // Premier passage : les meilleurs efforts de tout l'historique sont calculés en tâche de fond.
  const scanning = data?.status === "scanning";
  useEffect(() => {
    if (!scanning) return;
    const timer = setInterval(() => {
      performanceApi
        .performance()
        .then(setData)
        .catch(() => {});
    }, SCAN_POLL_MS);
    return () => clearInterval(timer);
  }, [scanning]);

  return { data, error, rescan };
}
