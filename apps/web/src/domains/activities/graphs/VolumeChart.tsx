import { BarChart } from "../../../shared/charts";
import { km, minutes } from "../../../shared/format";
import type { WeekStat } from "../api";
import { type Columns, sessionsLabel } from "./columns";

type Props = { weeks: WeekStat[]; columns: Columns; hasDistance: boolean };

/** Volume par semaine ou par mois : distance, ou durée pour un sport sans distance. */
export function VolumeChart({ weeks, columns, hasDistance }: Props) {
  return (
    <BarChart
      label={hasDistance ? `Distance ${columns.per} (km)` : `Durée ${columns.per}`}
      values={weeks.map((w) => (hasDistance ? w.km : w.minutes))}
      labels={columns.axis}
      formatY={(v) => (hasDistance ? String(v) : minutes(v))}
      tooltip={(i) => (
        <>
          <p className="text-ink-3 text-nowrap">{columns.full[i]}</p>
          <p className="font-medium tabular-nums">
            {sessionsLabel(weeks[i].sessions)} · {minutes(weeks[i].minutes)}
          </p>
          {hasDistance && <p className="tabular-nums text-ink-2">{km(weeks[i].km)}</p>}
        </>
      )}
    />
  );
}
