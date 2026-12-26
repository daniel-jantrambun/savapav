import { type FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { parseTime } from "../../../shared/format";
import { errorMessage } from "../../../shared/ui";
import { type GoalCheck, performanceApi } from "../../performance";
import { planApi } from "../api";

/** Objectif comparé au temps estimé du jour, après une courte pause dans la saisie. */
function useGoalCheck(distance: number, targetSeconds: number | null, raceDate: string) {
  const [check, setCheck] = useState<GoalCheck | null>(null);
  useEffect(() => {
    setCheck(null);
    if (!targetSeconds || !raceDate) return;
    const timer = setTimeout(() => {
      performanceApi
        .checkGoal(distance, targetSeconds, raceDate)
        .then(setCheck)
        .catch(() => {});
    }, 400);
    return () => clearTimeout(timer);
  }, [distance, targetSeconds, raceDate]);
  return check;
}

/** Choix du formulaire, avis sur l'objectif et création du plan. */
export function useRaceForm() {
  const navigate = useNavigate();
  const [distance, setDistance] = useState(21.1);
  const [target, setTarget] = useState("1:45:00");
  const [raceDate, setRaceDate] = useState("");
  const [runs, setRuns] = useState(4);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const targetSeconds = parseTime(target);
  const check = useGoalCheck(distance, targetSeconds, raceDate);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!targetSeconds) {
      setError("Temps visé illisible : utilisez h:mm:ss (1:45:00) ou mm:ss (45:00)");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const plan = await planApi.createPlan({
        distance_km: distance,
        target_time_s: targetSeconds,
        race_date: raceDate,
        runs_per_week: runs,
      });
      navigate(`/plans/${plan.id}`);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return {
    ...{ distance, setDistance, target, setTarget, targetSeconds, raceDate, setRaceDate, runs, setRuns },
    ...{ check, error, busy, submit },
  };
}
