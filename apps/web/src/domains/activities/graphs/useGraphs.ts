import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { errorMessage } from "../../../shared/ui";
import { type Activity, activitiesApi, type Category, type Stats } from "../api";
import { CATEGORIES, CATEGORY_ORDER } from "../format";
import { type Choices, groupBy, type NextChoice, parseWeeks, readSaved, save } from "./choices";

/** Choix en cours : ceux de l'URL, sinon ceux retenus par le navigateur. */
function useChoices() {
  const [params, setParams] = useSearchParams();
  const [saved] = useState(readSaved);

  function update(next: Choices) {
    const p = new URLSearchParams(params);
    for (const key of ["type", "periode", "par"] as const) {
      if (next[key]) p.set(key, next[key]);
      else p.delete(key);
    }
    save(next);
    setParams(p, { replace: true });
  }

  return {
    type: params.get("type"),
    savedType: saved.type,
    weeks: parseWeeks(params.get("periode") ?? saved.periode),
    par: params.get("par") ?? saved.par,
    update,
  };
}

/** Sport affiché : celui de l'URL, sinon le sport mémorisé s'il a des activités, sinon le premier disponible. */
function pickCategory(available: Category[], type: string | null, savedType?: string): Category | undefined {
  const fromSaved = available.find((c) => c === savedType);
  const requested = (type ?? fromSaved) as Category | undefined;
  return requested && CATEGORIES[requested] ? requested : available[0];
}

/** Choix et données de la page Graphes : statistiques de tous les sports, activités du sport affiché. */
export function useGraphs(showHidden: boolean) {
  const { type, savedType, weeks, par, update } = useChoices();
  const [stats, setStats] = useState<Stats | null>(null);
  const [list, setList] = useState<Activity[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const by = groupBy(weeks, par);

  useEffect(() => {
    activitiesApi
      .stats(weeks, showHidden, by)
      .then(setStats)
      .catch((e) => setError(errorMessage(e)));
  }, [weeks, showHidden, by]);

  const available = stats ? CATEGORY_ORDER.filter((c) => stats.categories[c]) : [];
  const cat = pickCategory(available, type, savedType);

  useEffect(() => {
    if (!cat) return;
    setList(null);
    activitiesApi
      .activitiesCat(5000, cat, weeks, showHidden)
      .then(setList)
      .catch((e) => setError(errorMessage(e)));
  }, [cat, weeks, showHidden]);

  const select = (next: NextChoice) =>
    update({ type: next.type ?? cat, periode: String(next.periode ?? weeks), par: next.par ?? par });

  return { stats, list, error, available, cat, weeks, select };
}
