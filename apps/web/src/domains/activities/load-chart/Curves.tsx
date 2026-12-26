import { parseDay } from "../../../shared/format";
import type { LoadPoint } from "../api";
import { endLabels, HEIGHT, type LoadScale, PAD, SERIES } from "./scale";

type Props = { data: LoadPoint[]; scale: LoadScale };

export function Axes({ data, scale: { x, y, ticks, innerW } }: Props) {
  // Repères en abscisse : le 1er de chaque mois.
  const monthTicks = data.flatMap((d, i) => (d.day.endsWith("-01") ? [i] : []));
  return (
    <>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={PAD.left} x2={PAD.left + innerW} y1={y(t)} y2={y(t)} stroke="var(--grid)" />
          <text x={PAD.left - 6} y={y(t)} dy="0.32em" textAnchor="end" className="fill-ink-3 text-[10px]">
            {t}
          </text>
        </g>
      ))}
      {monthTicks.map((i) => (
        <text key={i} x={x(i)} y={HEIGHT - 6} textAnchor="middle" className="fill-ink-3 text-[10px]">
          {parseDay(data[i].day).toLocaleDateString("fr-FR", { month: "short" })}
        </text>
      ))}
    </>
  );
}

export function Curves({ data, scale: { x, y } }: Props) {
  const last = data.length - 1;
  return (
    <>
      {SERIES.map((s) => (
        <polyline
          key={s.key}
          fill="none"
          stroke={s.color}
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          points={data.map((d, i) => `${x(i)},${y(d[s.key])}`).join(" ")}
        />
      ))}
      {endLabels(data[last], y).map((s) => (
        <text key={s.key} x={x(last) + 8} y={s.y} dy="0.32em" className="fill-ink-2 text-[11px]">
          {s.name} {Math.round(data[last][s.key])}
        </text>
      ))}
    </>
  );
}

/** Repère vertical et points des deux courbes au jour survolé. */
export function HoverMark({ data, scale: { x, y, innerH }, index }: Props & { index: number }) {
  return (
    <g>
      <line
        x1={x(index)}
        x2={x(index)}
        y1={PAD.top}
        y2={PAD.top + innerH}
        stroke="var(--text-3)"
        strokeDasharray="3 3"
      />
      {SERIES.map((s) => (
        <circle
          key={s.key}
          cx={x(index)}
          cy={y(data[index][s.key])}
          r={4}
          fill={s.color}
          stroke="var(--surface)"
          strokeWidth={2}
        />
      ))}
    </g>
  );
}
