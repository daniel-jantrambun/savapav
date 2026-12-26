import { dayLabel, pace, swimPace } from "../../../shared/format";
import { SPORT_ORDER, SPORTS } from "../../../shared/sports";
import { Card } from "../../../shared/ui";
import type { BlockPlan } from "../api";
import { AXIS_LABELS, addDays } from "../format";
import { Reference, Warnings } from "./HeaderParts";
import { NextBlock } from "./NextBlock";

const PACE_SOURCES = {
  fc: "d'après vos sorties et votre fréquence cardiaque",
  allure_moyenne: "d'après l'allure moyenne de vos sorties",
  defaut: "valeurs par défaut, faute de sorties récentes",
};

export function BlockHeader({ plan, today }: { plan: BlockPlan; today: string }) {
  const lastWeek = plan.weeks[plan.weeks.length - 1].start;
  return (
    <Card>
      <p className="text-sm text-ink-3">
        Bloc {plan.number} · {plan.weeks.length} semaines
      </p>
      <h1 className="text-2xl font-semibold">
        Du {dayLabel(plan.weeks[0].start, { day: "numeric", month: "short" })} au{" "}
        {dayLabel(addDays(lastWeek, 6), { day: "numeric", month: "short" })}
      </h1>
      <SportList plan={plan} />
      <References plan={plan} />
      <Warnings warnings={plan.warnings} />
      <NextBlock goal={plan.goal} lastWeekStarted={lastWeek <= today} />
    </Card>
  );
}

function SportList({ plan }: { plan: BlockPlan }) {
  const sports = SPORT_ORDER.filter((s) => plan.goal.focus[s]);
  return (
    <ul className="mt-3 flex flex-wrap gap-2">
      {sports.map((sport) => (
        <li key={sport} className="rounded-full border border-border px-3 py-1 text-sm">
          <span aria-hidden>{SPORTS[sport].icon}</span> {SPORTS[sport].label} ·{" "}
          {AXIS_LABELS[plan.goal.focus[sport] ?? "maintien"]}
          <span className="text-ink-3"> · {plan.sessions_per_sport[sport]}×/sem</span>
        </li>
      ))}
    </ul>
  );
}

/** Allures et fréquences cardiaques de référence des sports du bloc. */
function References({ plan }: { plan: BlockPlan }) {
  const { focus } = plan.goal;
  const refs = plan.references;
  return (
    <>
      <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {focus.run && (
          <>
            <Reference label="Footing" value={pace(refs.run_paces.easy)} />
            <Reference label="Seuil" value={pace(refs.run_paces.tempo)} />
            <Reference label="Fractionné" value={pace(refs.run_paces.intervals)} />
          </>
        )}
        {focus.swim && <Reference label="Natation" value={swimPace(refs.swim_pace_s_per_100m)} />}
        {focus.bike && (
          <Reference
            label="Vélo endurance"
            value={`${refs.hr_zones.endurance[0]}–${refs.hr_zones.endurance[1]} bpm`}
          />
        )}
      </dl>
      {focus.run && (
        <p className="mt-2 text-xs text-ink-3">Allures course {PACE_SOURCES[refs.run_paces_source]}.</p>
      )}
    </>
  );
}
