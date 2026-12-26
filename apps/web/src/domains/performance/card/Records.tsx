import { Link } from "react-router";
import { dayLabel, raceTime } from "../../../shared/format";
import type { ReadyPerformance } from "../api";
import { RACE_LABELS } from "../format";

type RecordRow = ReadyPerformance["records"][number];

export function Records({ records }: { records: RecordRow[] }) {
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-ink-2">Records (meilleurs segments de vos sorties)</summary>
      <table className="mt-2 w-full text-left tabular-nums">
        <thead className="text-xs text-ink-3">
          <tr>
            <th className="py-1 font-normal">Distance</th>
            <th className="py-1 font-normal">Record</th>
            <th className="py-1 font-normal">12 derniers mois</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {records.map((r) => (
            <tr key={r.distance_m}>
              <td className="py-1.5">{RACE_LABELS[r.distance_m]}</td>
              <td className="py-1.5">
                <Best best={r.all_time} />
              </td>
              <td className="py-1.5">
                <Best best={r.last_year} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-ink-3">
        Segments les plus rapides mesurés au GPS (temps écoulé, pauses comprises), hors tapis et sauts du GPS.
      </p>
    </details>
  );
}

function Best({ best }: { best: RecordRow["all_time"] }) {
  if (!best) return "—";
  return (
    <>
      <Link to={`/activites/${encodeURIComponent(best.activity_id)}`} className="text-accent underline">
        {raceTime(best.duration_s)}
      </Link>
      <span className="ml-1 text-xs text-ink-3">
        {dayLabel(best.date, { month: "short", year: "2-digit" })}
      </span>
    </>
  );
}
