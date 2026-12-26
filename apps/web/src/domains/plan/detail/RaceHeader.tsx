import { dayLabel, duration, pace } from "../../../shared/format";
import { Card } from "../../../shared/ui";
import type { RacePlan } from "../api";
import { distanceLabel } from "../format";
import { Reference, Warnings } from "./HeaderParts";

export function RaceHeader({ plan, today }: { plan: RacePlan; today: string }) {
  const weeksLeft = plan.weeks.filter((w) => w.start > today).length;
  return (
    <Card>
      <p className="text-sm text-ink-3">Objectif</p>
      <h1 className="text-2xl font-semibold">
        {distanceLabel(plan.goal.distance_km)} en {duration(plan.goal.target_time_s)}
      </h1>
      <p className="mt-1 text-sm text-ink-2">
        {dayLabel(plan.goal.race_date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        {weeksLeft > 0 && ` · dans ${weeksLeft} semaine${weeksLeft > 1 ? "s" : ""}`}
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Reference label="Allure course" value={pace(plan.paces.race)} />
        <Reference label="Seuil" value={pace(plan.paces.tempo)} />
        <Reference label="Fractionné" value={pace(plan.paces.intervals)} />
        <Reference label="Footing" value={pace(plan.paces.easy)} />
      </dl>
      <Warnings warnings={plan.warnings} />
    </Card>
  );
}
