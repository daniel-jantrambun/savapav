import { Link, useNavigate } from "react-router";
import { buttonClass } from "../../../shared/ui";
import type { PlanSummary } from "../api";
import { planLabel } from "../format";

export function PlanPicker({ plans, selectedId }: { plans: PlanSummary[]; selectedId: number }) {
  const navigate = useNavigate();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      {plans.length > 1 ? (
        <select
          aria-label="Choisir un plan"
          className="min-h-10 rounded-lg border border-border bg-surface px-2 text-sm"
          value={selectedId}
          onChange={(e) => navigate(`/plans/${e.target.value}`)}
        >
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {planLabel(p)}
            </option>
          ))}
        </select>
      ) : (
        <span />
      )}
      <Link to="/plans/nouveau" className={buttonClass("secondary")}>
        + Nouveau plan
      </Link>
    </div>
  );
}
