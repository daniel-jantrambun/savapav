import { useState } from "react";
import { LineChart } from "../../../shared/charts";
import { dayLabel, raceTime } from "../../../shared/format";
import type { ReadyPerformance } from "../api";

const DAY_MS = 86_400_000;

// Abscisse en jours, calculée en UTC dans les deux sens : sinon le 1er janvier s'affiche « déc. ».
const dayNumber = (day: string) => Date.parse(`${day}T00:00:00Z`) / DAY_MS;
const fromDayNumber = (value: number) => new Date(Math.round(value) * DAY_MS).toISOString().slice(0, 10);

/** Le 1er janvier de chaque année, ou d'une année sur plusieurs si l'historique est long. */
function yearTicks(days: string[]): number[] {
  const years = [...new Set(days.map((day) => day.slice(0, 4)))];
  const step = Math.max(1, Math.ceil(years.length / 6));
  const [first, last] = [dayNumber(days[0]), dayNumber(days[days.length - 1])];
  return years
    .filter((_, i) => i % step === 0)
    .map((year) => dayNumber(`${year}-01-01`))
    .filter((tick) => tick >= first && tick <= last);
}

export function ProgressCurve({ curve }: { curve: ReadyPerformance["curve"] }) {
  const [hover, setHover] = useState<number | null>(null);
  if (curve.filter((p) => p.time_s !== null).length < 2) return null;
  return (
    <LineChart
      label="Temps estimé sur 10 km, mois par mois (plus haut = plus rapide)"
      x={curve.map((p) => dayNumber(p.day))}
      y={curve.map((p) => p.time_s)}
      xTicks={yearTicks(curve.map((p) => p.day))}
      invert
      formatX={(v) => dayLabel(fromDayNumber(v), { month: "short", year: "numeric" })}
      formatY={raceTime}
      hover={hover}
      onHover={setHover}
      height={180}
    />
  );
}
