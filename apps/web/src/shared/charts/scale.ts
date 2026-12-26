export const PAD = { top: 10, right: 12, bottom: 24, left: 46 };

/** Graduations « rondes » couvrant [min, max]. `steps` : pas autorisés (ex. secondes pour une allure). */
export function niceTicks(min: number, max: number, count = 4, steps?: number[]): number[] {
  const hi = max > min ? max : min + 1;
  const raw = (hi - min) / count;
  let step: number;
  if (steps) {
    step = steps.find((s) => s >= raw) ?? steps[steps.length - 1];
  } else {
    const magnitude = 10 ** Math.floor(Math.log10(raw));
    step = ([1, 2, 2.5, 5, 10].find((m) => m * magnitude >= raw) ?? 10) * magnitude;
  }
  const ticks: number[] = [];
  for (let v = Math.floor(min / step) * step; v <= Math.ceil(hi / step) * step + step * 1e-9; v += step) {
    ticks.push(Number(v.toFixed(6)));
  }
  return ticks;
}

/** Bornes robustes (percentiles) : un pic GPS ou un arrêt n'écrase pas l'échelle. */
export function robustDomain(values: (number | null)[], low = 0.02, high = 0.98): [number, number] | null {
  const sorted = values.filter((v): v is number => v !== null && Number.isFinite(v)).sort((a, b) => a - b);
  if (sorted.length === 0) return null;
  const at = (q: number) =>
    sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(q * (sorted.length - 1))))];
  return [at(low), at(high)];
}

/** Valeur → ordonnée dans le graphe, sans sortir des graduations. `invert` : les petites valeurs en haut. */
export function yScale(ticks: number[], innerH: number, invert: boolean) {
  const [y0, y1] = [ticks[0], ticks[ticks.length - 1]];
  return (v: number) => {
    const clamped = Math.min(Math.max(v, y0), y1);
    const ratio = (clamped - y0) / (y1 - y0 || 1);
    return PAD.top + (invert ? ratio : 1 - ratio) * innerH;
  };
}
