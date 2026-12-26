import { km, minutes } from "../../../shared/format";
import { Card } from "../../../shared/ui";
import type { Category, CategoryStats } from "../api";
import { CATEGORIES, speedLabel } from "../format";
import { HeartRateChart, SpeedChart } from "./AverageCharts";
import { periodLabel } from "./choices";
import { columnLabels } from "./columns";
import { VolumeChart } from "./VolumeChart";

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-surface-2 px-3 py-2">
      <dt className="text-xs text-ink-3">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}

type TotalsProps = { cat: Category; total: CategoryStats["total"]; hasDistance: boolean };

function Totals({ cat, total, hasDistance }: TotalsProps) {
  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <Tile label="Séances" value={String(total.sessions)} />
      <Tile label="Durée" value={minutes(total.minutes)} />
      {hasDistance && <Tile label="Distance" value={km(total.km)} />}
      {total.speed_m_s && (
        <Tile
          label={cat === "bike" ? "Vitesse moyenne" : "Allure moyenne"}
          value={speedLabel(cat, total.speed_m_s)}
        />
      )}
      {total.avg_hr && <Tile label="FC moyenne" value={`${total.avg_hr} bpm`} />}
    </dl>
  );
}

/** Totaux et graphes d'un sport sur la période. */
export function CategoryCard({ cat, data, weeks }: { cat: Category; data: CategoryStats; weeks: number }) {
  const { total } = data;
  const hasDistance = total.km > 0 && cat !== "gym";
  const columns = columnLabels(data);

  return (
    <Card title={`${CATEGORIES[cat].label} · ${periodLabel(weeks)}`}>
      <Totals cat={cat} total={total} hasDistance={hasDistance} />
      <div className="mt-4 space-y-5">
        <VolumeChart weeks={data.weeks} columns={columns} hasDistance={hasDistance} />
        {total.speed_m_s && <SpeedChart cat={cat} weeks={data.weeks} columns={columns} />}
        {total.avg_hr && <HeartRateChart weeks={data.weeks} columns={columns} />}
      </div>
    </Card>
  );
}
