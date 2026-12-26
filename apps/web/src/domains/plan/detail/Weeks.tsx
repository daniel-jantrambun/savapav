import { km, minutes } from "../../../shared/format";
import type { BlockPlan, Plan, RacePlan } from "../api";
import { PHASE_LABELS } from "../format";
import { BlockSessionRow } from "./BlockSessionRow";
import { SessionRow } from "./SessionRow";
import { WeekCard } from "./WeekCard";

export function Weeks({ plan, today }: { plan: Plan; today: string }) {
  return (
    <ol className="space-y-3">
      {plan.mode === "multisport" ? (
        <BlockWeeks plan={plan} today={today} />
      ) : (
        <RaceWeeks plan={plan} today={today} />
      )}
    </ol>
  );
}

function BlockWeeks({ plan, today }: { plan: BlockPlan; today: string }) {
  return plan.weeks.map((week) => (
    <WeekCard
      key={week.index}
      week={week}
      total={plan.weeks.length}
      today={today}
      subtitle={week.deload ? "Décharge" : "Charge"}
      volume={minutes(week.minutes)}
    >
      {week.sessions.map((session) => (
        <BlockSessionRow key={session.date + session.sport + session.kind} session={session} today={today} />
      ))}
    </WeekCard>
  ));
}

function RaceWeeks({ plan, today }: { plan: RacePlan; today: string }) {
  return plan.weeks.map((week) => (
    <WeekCard
      key={week.index}
      week={week}
      total={plan.weeks.length}
      today={today}
      subtitle={PHASE_LABELS[week.phase] + (week.deload ? " · décharge" : "")}
      volume={km(week.volume_km)}
    >
      {week.sessions.map((session) => (
        <SessionRow key={session.date + session.kind} session={session} today={today} />
      ))}
    </WeekCard>
  ));
}
