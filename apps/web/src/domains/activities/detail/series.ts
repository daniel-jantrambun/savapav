import { mmss } from "../../../shared/format";
import type { ActivityDetail, Streams } from "../api";

// Graduations d'allure, en secondes.
export const PACE_STEPS = [5, 10, 15, 20, 30, 60, 120, 300];

export type Series = {
  key: string;
  label: string;
  y: (number | null)[];
  format: (v: number) => string;
  invert?: boolean;
  steps?: number[];
};

/** Vitesse à vélo, allure sinon : un arrêt (vitesse quasi nulle) est un trou, pas un pic. */
function speedSeries(category: ActivityDetail["category"], speed: (number | null)[]): Series {
  if (category === "bike") {
    return {
      key: "speed",
      label: "Vitesse (km/h)",
      y: speed.map((v) => (v === null ? null : v * 3.6)),
      format: (v) => v.toLocaleString("fr-FR", { maximumFractionDigits: 1 }),
    };
  }
  // Natation (eau libre) : allure /100 m le long du parcours GPS.
  const swim = category === "swim";
  const [meters, stopped] = swim ? [100, 0.2] : [1000, 0.8];
  return {
    key: "pace",
    label: `Allure (${swim ? "/100 m" : "/km"}, plus haut = plus rapide)`,
    y: speed.map((v) => (v === null || v < stopped ? null : meters / v)),
    format: mmss,
    invert: true,
    steps: PACE_STEPS,
  };
}

export function seriesFor(detail: ActivityDetail, s: Streams): Series[] {
  const out: Series[] = [];
  const round = (v: number) => String(Math.round(v));
  if (s.speed) out.push(speedSeries(detail.category, s.speed));
  if (s.hr) out.push({ key: "hr", label: "Fréquence cardiaque (bpm)", y: s.hr, format: round });
  if (s.altitude) out.push({ key: "altitude", label: "Altitude (m)", y: s.altitude, format: round });
  if (s.power) out.push({ key: "power", label: "Puissance (W)", y: s.power, format: round });
  if (s.cadence) {
    out.push({
      key: "cadence",
      label: detail.category === "run" ? "Cadence (pas/min)" : "Cadence (tr/min)",
      y: s.cadence,
      format: round,
    });
  }
  return out;
}

/** Abscisse des courbes : la distance si le GPS l'a enregistrée (course, vélo, eau libre), sinon le temps. */
export function axisFor(category: ActivityDetail["category"], s: Streams) {
  if (!s.distance || !["run", "bike", "swim"].includes(category)) {
    return { x: s.t.map((t) => t / 60), format: (v: number) => `${Math.round(v)} min` };
  }
  let last = 0;
  const x = s.distance.map((d) => {
    last = d ?? last;
    return last / 1000;
  });
  const format =
    category === "swim"
      ? (v: number) => `${Math.round(v * 1000).toLocaleString("fr-FR")} m`
      : (v: number) => `${v.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} km`;
  return { x, format };
}
