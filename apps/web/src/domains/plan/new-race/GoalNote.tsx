import { dayLabel, raceTime } from "../../../shared/format";
import { Alert, Button } from "../../../shared/ui";
import type { GoalCheck } from "../../performance";

/** Avis sur l'objectif, comparé au temps estimé du jour. */
export function GoalNote({
  check,
  raceDate,
  onUse,
}: {
  check: GoalCheck;
  raceDate: string;
  onUse: (seconds: number) => void;
}) {
  if (check.verdict === null) {
    return check.scanning ? (
      <Alert kind="info">
        Analyse de vos courses en cours : la vérification de l'objectif arrive bientôt.
      </Alert>
    ) : null;
  }
  const today = raceTime(check.predicted_s);
  const reachable = raceTime(check.reachable_s);
  const by = dayLabel(raceDate, { day: "numeric", month: "long" });
  const text = {
    ambitious: `Objectif ambitieux : votre temps estimé aujourd'hui est ${today}. D'ici le ${by}, environ ${reachable} semble atteignable.`,
    realistic: `Objectif réaliste : estimé ${today} aujourd'hui, environ ${reachable} atteignable d'ici le ${by}.`,
    conservative: `Objectif prudent : vous valez déjà environ ${today}. Vous pourriez viser plus vite.`,
  }[check.verdict];
  return (
    <div className="space-y-2">
      <Alert kind={check.verdict === "realistic" ? "success" : "info"}>
        <span aria-hidden>
          {check.verdict === "ambitious" ? "▲ " : check.verdict === "realistic" ? "● " : "▼ "}
        </span>
        {text}
      </Alert>
      <p className="text-xs text-ink-3">
        Estimation d'après votre {Math.round(check.source.distance_m / 1000)} km du{" "}
        {dayLabel(check.source.date, { day: "numeric", month: "short", year: "numeric" })}
        {check.error !== null && ` (± ${Math.round(check.error * 1000) / 10} %)`}, avec ~
        {Math.round(check.gain * 100)} % de progression possible d'ici la course.
      </p>
      {check.verdict !== "realistic" && (
        <Button
          variant="secondary"
          className="min-w-36 tabular-nums"
          onClick={() => onUse(check.reachable_s)}
        >
          Viser {reachable}
        </Button>
      )}
    </div>
  );
}
