import { dayLabel } from "../../../shared/format";
import type { LoadPoint } from "../api";
import { SERIES } from "./scale";

/** `x` : abscisse du jour survolé, dans un graphe large de `width`. */
export function DayTooltip({ point, x, width }: { point: LoadPoint; x: number; width: number }) {
  return (
    <div
      className="pointer-events-none absolute top-0 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs shadow-sm"
      style={{
        left: Math.min(Math.max(x - 70, 0), width - 140),
        width: 140,
      }}
    >
      <p className="font-medium first-letter:uppercase">{dayLabel(point.day)}</p>
      {SERIES.map((s) => (
        <p key={s.key} className="flex items-center justify-between gap-2 text-ink-2">
          <span className="flex items-center gap-1">
            <span className="size-2 rounded-full" style={{ background: s.color }} aria-hidden />
            {s.name}
          </span>
          <span className="tabular-nums text-ink">{point[s.key].toFixed(1)}</span>
        </p>
      ))}
      <p className="flex justify-between text-ink-2">
        Charge du jour <span className="tabular-nums text-ink">{Math.round(point.load)}</span>
      </p>
    </div>
  );
}
