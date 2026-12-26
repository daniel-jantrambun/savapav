import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { toast } from "../../../shared/toast";
import { errorMessage } from "../../../shared/ui";
import { type Plan, type PlanSummary, planApi } from "../api";
import { planLabel } from "../format";

const NARRATE_POLL_MS = 10_000;

/** Plan de l'URL ou, à défaut, le plus récent. `plan` et `plans` valent null pendant leur chargement. */
export function usePlan() {
  const { planId } = useParams();
  const [plans, setPlans] = useState<PlanSummary[] | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const selectedId = planId ? Number(planId) : plans?.[0]?.id;

  // Rechargée à chaque changement de plan : la page reste montée, et le plan ouvert peut venir d'être créé.
  // biome-ignore lint/correctness/useExhaustiveDependencies: planId ne sert qu'à relancer le chargement.
  useEffect(() => {
    planApi
      .plans()
      .then(setPlans)
      .catch((e) => setError(errorMessage(e)));
  }, [planId]);

  const reload = useCallback(() => {
    if (selectedId === undefined) return;
    planApi
      .plan(selectedId)
      .then(setPlan)
      .catch((e) => setError(errorMessage(e)));
  }, [selectedId]);

  useEffect(reload, [reload]);

  // Pendant que le LLM rédige (1 à 2 min par semaine sur le NAS), on rafraîchit régulièrement.
  useEffect(() => {
    if (!plan?.narrating) return;
    const timer = setInterval(reload, NARRATE_POLL_MS);
    return () => clearInterval(timer);
  }, [plan?.narrating, reload]);

  /** Après une suppression : la page revient au plan le plus récent restant, s'il y en a un. */
  const forget = (id: number) => {
    setPlans((current) => current?.filter((p) => p.id !== id) ?? null);
    setPlan(null);
  };

  return {
    plans,
    plan,
    error,
    loading: plans === null || (selectedId !== undefined && !plan),
    reload,
    forget,
  };
}

type Loaded = Pick<ReturnType<typeof usePlan>, "plans" | "plan" | "reload" | "forget">;

/** Actions sur le plan affiché. */
export function usePlanActions({ plans, plan, reload, forget }: Loaded) {
  const navigate = useNavigate();

  async function narrate() {
    if (!plan) return;
    toast.clear();
    try {
      await planApi.narrate(plan.id);
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  async function remove() {
    if (!plan) return;
    const name = planLabel(plans?.find((p) => p.id === plan.id) ?? plan);
    if (!window.confirm(`Supprimer le plan « ${name} » et ses textes rédigés ? C'est définitif.`)) return;
    toast.clear();
    try {
      await planApi.deletePlan(plan.id);
      forget(plan.id);
      navigate("/", { replace: true });
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return { narrate, remove };
}
