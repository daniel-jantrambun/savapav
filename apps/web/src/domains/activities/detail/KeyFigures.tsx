import { duration, km } from "../../../shared/format";
import type { ActivityDetail } from "../api";
import { speedLabel } from "../format";

type Figure = { label: string; value: string };

function distanceFigures({ category, distance_m, duration_s }: ActivityDetail): Figure[] {
  if (!distance_m) return [];
  const meters = `${Math.round(distance_m).toLocaleString("fr-FR")} m`;
  const figures = [{ label: "Distance", value: category === "swim" ? meters : km(distance_m / 1000) }];
  if (category !== "gym") {
    figures.push({
      label: category === "bike" ? "Vitesse moyenne" : "Allure moyenne",
      value: speedLabel(category, distance_m / duration_s),
    });
  }
  return figures;
}

function heartRateFigures({ avg_hr, max_hr }: ActivityDetail): Figure[] {
  if (!avg_hr) return [];
  const max = max_hr ? ` / ${Math.round(max_hr)}` : "";
  return [{ label: "FC moy. / max", value: `${Math.round(avg_hr)}${max} bpm` }];
}

/** Bassin en natation, dénivelé ailleurs. */
function placeFigures({ category, pool_length_m, sub_sport, elevation_gain_m }: ActivityDetail): Figure[] {
  if (category === "swim") {
    if (pool_length_m) return [{ label: "Bassin", value: `${pool_length_m} m` }];
    return sub_sport === "open_water" ? [{ label: "Bassin", value: "Eau libre" }] : [];
  }
  return elevation_gain_m ? [{ label: "Dénivelé +", value: `${Math.round(elevation_gain_m)} m` }] : [];
}

export function KeyFigures({ detail }: { detail: ActivityDetail }) {
  const figures = [
    { label: "Durée", value: duration(detail.duration_s) },
    ...distanceFigures(detail),
    ...heartRateFigures(detail),
    ...placeFigures(detail),
  ];
  if (detail.avg_power) figures.push({ label: "Puissance moy.", value: `${Math.round(detail.avg_power)} W` });

  return (
    <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {figures.map(({ label, value }) => (
        <div key={label} className="rounded-lg bg-surface-2 px-3 py-2">
          <dt className="text-xs text-ink-3">{label}</dt>
          <dd className="font-medium tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
