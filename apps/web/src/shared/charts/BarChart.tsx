import { useState } from "react";
import { ChartFrame, COLOR, Tooltip, useFrame } from "./ChartFrame";
import { type ColumnChartProps, ColumnLabels, columnLayout, HoverZones } from "./columns";
import { niceTicks, PAD } from "./scale";

/** Tracé d'une barre : coins arrondis seulement en haut (le bas reste posé sur l'axe). */
function barPath(x: number, w: number, top: number, base: number): string {
  const r = Math.min(4, w / 2, base - top);
  return `M${x},${base} V${top + r} Q${x},${top} ${x + r},${top} H${x + w - r} Q${x + w},${top} ${x + w},${top + r} V${base} Z`;
}

/** Une barre par colonne, à partir de zéro. */
export function BarChart({
  label,
  values,
  labels,
  formatY,
  tooltip,
  ySteps,
  height = 160,
}: ColumnChartProps) {
  const frame = useFrame(height);
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(0, ...values.map((v) => v ?? 0));
  const yTicks = niceTicks(0, max || 1, 4, ySteps);
  const yMax = yTicks[yTicks.length - 1];
  const base = PAD.top + frame.innerH;
  const py = (v: number) => base - (v / yMax) * frame.innerH;
  const { slot, center } = columnLayout(values.length, frame.innerW);
  const gap = Math.min(2, slot / 3); // 2 px de séparation entre barres

  return (
    <ChartFrame
      {...{ label, frame, yTicks, py, formatY }}
      tooltip={
        hover !== null && (
          <Tooltip left={center(hover)} width={frame.width}>
            {tooltip(hover)}
          </Tooltip>
        )
      }
    >
      {values.map((v, i) =>
        v ? (
          <path
            // biome-ignore lint/suspicious/noArrayIndexKey: barres à position fixe
            key={i}
            d={barPath(PAD.left + i * slot + gap / 2, Math.max(slot - gap, 1), py(v), base)}
            fill={COLOR}
            opacity={hover === null || hover === i ? 1 : 0.55}
          />
        ) : null,
      )}
      <ColumnLabels labels={labels} count={values.length} frame={frame} />
      <HoverZones count={values.length} frame={frame} onHover={setHover} />
    </ChartFrame>
  );
}
