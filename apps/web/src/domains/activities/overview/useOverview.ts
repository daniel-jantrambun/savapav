import { useCallback, useEffect, useState } from "react";
import { toast } from "../../../shared/toast";
import { errorMessage } from "../../../shared/ui";
import { accountsApi, type GarminStatus } from "../../accounts";
import { type Activity, activitiesApi, type LoadPoint } from "../api";

const PAGE_SIZE = 50;

/** Données de la page Activités : dernières activités (par pages), charge et état du compte Garmin. */
export function useOverview(showHidden: boolean) {
  const [activities, setActivities] = useState<Activity[] | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [load, setLoad] = useState<LoadPoint[] | null>(null);
  const [garmin, setGarmin] = useState<GarminStatus | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const reload = useCallback(() => {
    // Une activité de plus que la page : indique s'il en reste à afficher.
    Promise.all([
      activitiesApi.activities(PAGE_SIZE + 1, undefined, 0, showHidden),
      activitiesApi.load(),
      accountsApi.garminStatus(),
    ])
      .then(([a, l, g]) => {
        setActivities(a.slice(0, PAGE_SIZE));
        setHasMore(a.length > PAGE_SIZE);
        setLoad(l);
        setGarmin(g);
        setLoadError(null);
      })
      .catch((e) => setLoadError(errorMessage(e)));
  }, [showHidden]);

  useEffect(reload, [reload]);

  /** Ajoute la page suivante à la liste. */
  async function loadMore() {
    const shown = activities ?? [];
    toast.clear();
    try {
      const next = await activitiesApi.activities(PAGE_SIZE + 1, undefined, shown.length, showHidden);
      setActivities([...shown, ...next.slice(0, PAGE_SIZE)]);
      setHasMore(next.length > PAGE_SIZE);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return { activities, hasMore, load, garmin, loadError, reload, loadMore };
}
