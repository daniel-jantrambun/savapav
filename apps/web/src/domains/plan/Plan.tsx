import { todayIso } from "../../shared/format";
import { Alert, Button, Spinner } from "../../shared/ui";
import { BlockHeader } from "./detail/BlockHeader";
import { CoachCard } from "./detail/CoachCard";
import { NoPlan } from "./detail/NoPlan";
import { PlanPicker } from "./detail/PlanPicker";
import { RaceHeader } from "./detail/RaceHeader";
import { usePlan, usePlanActions } from "./detail/usePlan";
import { Weeks } from "./detail/Weeks";

export function PlanPage() {
  const loaded = usePlan();
  const { narrate, remove } = usePlanActions(loaded);
  const { plans, plan, error, loading } = loaded;

  if (error) return <Alert>{error}</Alert>;
  if (loading || !plans) return <Spinner />;
  if (plans.length === 0) return <NoPlan />;
  if (!plan) return null;

  const today = todayIso();
  return (
    <>
      <PlanPicker plans={plans} selectedId={plan.id} />
      {plan.mode === "multisport" ? (
        <BlockHeader key={plan.id} plan={plan} today={today} />
      ) : (
        <RaceHeader plan={plan} today={today} />
      )}
      <CoachCard plan={plan} onNarrate={narrate} />
      <Weeks plan={plan} today={today} />
      <div className="flex justify-end">
        <Button variant="danger" onClick={remove} disabled={plan.narrating}>
          Supprimer ce plan
        </Button>
      </div>
    </>
  );
}
