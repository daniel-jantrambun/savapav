import { DotChart } from "../../../shared/charts";
import type { Category, WeekStat } from "../api";
import { speedLabel } from "../format";
import { type Columns, sessionsLabel } from "./columns";

const PACE_STEPS = [5, 10, 15, 20, 30, 60, 120, 300];

type Props = { weeks: WeekStat[]; columns: Columns };

function AverageTooltip({ title, value, sessions }: { title: string; value: string; sessions: number }) {
  return (
    <>
      <p className="text-ink-3">{title}</p>
      <p className="font-medium tabular-nums">{value}</p>
      <p className="tabular-nums text-ink-2">{sessionsLabel(sessions)}</p>
    </>
  );
}

/** Unité, échelle et conversion (depuis des m/s) : vitesse à vélo, allure pour les autres sports. */
function speedScale(cat: Category, per: string) {
  if (cat === "bike")
    return {
      label: `Vitesse moyenne ${per} (km/h)`,
      convert: (speed: number) => speed * 3.6,
      formatY: (v: number) => v.toLocaleString("fr-FR", { maximumFractionDigits: 1 }),
    };
  const [unit, meters] = cat === "swim" ? ["/100 m", 100] : ["/km", 1000];
  return {
    label: `Allure moyenne ${per} (${unit}, plus haut = plus rapide)`,
    convert: (speed: number) => Number(meters) / speed,
    formatY: (v: number) => `${Math.floor(v / 60)}:${String(Math.round(v % 60)).padStart(2, "0")}`,
    invert: true,
    ySteps: PACE_STEPS,
  };
}

export function SpeedChart({ cat, weeks, columns }: Props & { cat: Category }) {
  const { convert, ...scale } = speedScale(cat, columns.per);
  return (
    <DotChart
      {...scale}
      values={weeks.map((w) => (w.speed_m_s ? convert(w.speed_m_s) : null))}
      labels={columns.axis}
      tooltip={(i) => {
        const { speed_m_s: speed, sessions } = weeks[i];
        return (
          <AverageTooltip
            title={columns.full[i]}
            value={speed ? speedLabel(cat, speed) : "—"}
            sessions={sessions}
          />
        );
      }}
    />
  );
}

export function HeartRateChart({ weeks, columns }: Props) {
  return (
    <DotChart
      label={`FC moyenne ${columns.per} (bpm)`}
      values={weeks.map((w) => w.avg_hr)}
      labels={columns.axis}
      formatY={(v) => String(Math.round(v))}
      tooltip={(i) => (
        <AverageTooltip
          title={columns.full[i]}
          value={`${weeks[i].avg_hr} bpm`}
          sessions={weeks[i].sessions}
        />
      )}
    />
  );
}
