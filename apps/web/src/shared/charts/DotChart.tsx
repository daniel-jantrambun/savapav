import { useState } from "react";
import { ChartFrame, COLOR, HoverLine, Tooltip, useFrame } from "./ChartFrame";
import { type ColumnChartProps, ColumnLabels, columnLayout, HoverZones } from "./columns";
import { niceTicks, yScale } from "./scale";

/** Graduations resserrées sur les valeurs, avec 10 % de marge. */
function dotTicks(values: (number | null)[], ySteps?: number[]): number[] {
  const present = values.filter((v): v is number => v !== null);
  const lo = Math.min(...present);
  const hi = Math.max(...present);
  const margin = (hi - lo) * 0.1 || 1;
  return niceTicks(lo - margin, hi + margin, 4, ySteps);
}

type DotChartProps = ColumnChartProps & {
  /** Allure : les petites valeurs (plus rapide) en haut. */
  invert?: boolean;
};

/** Un point par colonne, sans ligne : les colonnes vides restent vides (une ligne inventerait la tendance).
 * Mêmes colonnes que BarChart, pour s'aligner avec un graphe de volume au-dessus. Échelle resserrée sur les
 * valeurs (pas de barre, donc pas besoin de partir de zéro). */
export function DotChart({
  label,
  values,
  labels,
  formatY,
  tooltip,
  ySteps,
  invert = false,
  height = 150,
}: DotChartProps) {
  const frame = useFrame(height);
  const [hover, setHover] = useState<number | null>(null);
  const yTicks = dotTicks(values, ySteps);
  const py = yScale(yTicks, frame.innerH, invert);
  const { center } = columnLayout(values.length, frame.innerW);
  // Colonne survolée, si elle a une valeur.
  const active = hover !== null && values[hover] !== null ? hover : null;

  return (
    <ChartFrame
      {...{ label, frame, yTicks, py, formatY }}
      tooltip={
        active !== null && (
          <Tooltip left={center(active)} width={frame.width}>
            {tooltip(active)}
          </Tooltip>
        )
      }
    >
      <ColumnLabels labels={labels} count={values.length} frame={frame} />
      {active !== null && <HoverLine x={center(active)} innerH={frame.innerH} />}
      {values.map((v, i) =>
        v === null ? null : (
          // biome-ignore lint/suspicious/noArrayIndexKey: points à position fixe
          <Dot key={i} cx={center(i)} cy={py(v)} active={i === active} />
        ),
      )}
      <HoverZones count={values.length} frame={frame} onHover={setHover} />
    </ChartFrame>
  );
}

function Dot({ cx, cy, active }: { cx: number; cy: number; active: boolean }) {
  return (
    <circle cx={cx} cy={cy} r={active ? 5.5 : 4.5} fill={COLOR} stroke="var(--surface)" strokeWidth={2} />
  );
}
