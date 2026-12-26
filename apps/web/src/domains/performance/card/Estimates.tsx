import { Link } from "react-router";
import { dayLabel, pace, raceTime } from "../../../shared/format";
import type { EffortRef, ReadyPerformance } from "../api";
import { percent, RACE_LABELS } from "../format";
import { MethodNote } from "./MethodNote";

/** Temps estimés du jour, effort dont ils sont tirés et méthode retenue. */
export function Estimates({ data }: { data: ReadyPerformance }) {
  const { predictions } = data;
  if (predictions.length === 0) {
    return (
      <p className="text-sm text-ink-2">
        Aucun effort de 5 km ou plus ces 6 derniers mois : courez un 5 km (ou plus) à fond pour obtenir une
        estimation.
      </p>
    );
  }
  return (
    <>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {predictions.map((p) => (
          <Tile
            key={p.distance_m}
            label={RACE_LABELS[p.distance_m]}
            value={raceTime(p.time_s)}
            sub={pace(p.time_s / (p.distance_m / 1000))}
          />
        ))}
      </dl>
      <div className="space-y-1 text-xs text-ink-3">
        <Source source={predictions[0].source} error={data.error} />
        <MethodNote data={data} />
      </div>
    </>
  );
}

function Tile({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-lg bg-surface-2 px-3 py-2">
      <dt className="text-xs text-ink-3">{label}</dt>
      <dd className="text-lg font-semibold tabular-nums">{value}</dd>
      <dd className="text-xs text-ink-3 tabular-nums">{sub}</dd>
    </div>
  );
}

function Source({ source, error }: { source: EffortRef; error: number | null }) {
  return (
    <p>
      D'après votre{" "}
      <Link to={`/activites/${encodeURIComponent(source.activity_id)}`} className="text-accent underline">
        {RACE_LABELS[source.distance_m]} du{" "}
        {dayLabel(source.date, { day: "numeric", month: "short", year: "numeric" })}
      </Link>{" "}
      en {raceTime(source.duration_s)}
      {error !== null && <> · marge d'erreur mesurée ± {percent(error)}</>}. Au-delà du semi, l'estimation
      suppose l'endurance qui va avec.
    </p>
  );
}
