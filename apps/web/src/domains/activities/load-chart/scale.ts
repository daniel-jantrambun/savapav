import type { LoadPoint } from "../api";

// Forme (CTL) et fatigue (ATL) : même unité, un seul axe. La forme du jour (TSB) est affichée à part.
export const SERIES = [
  { key: "ctl", name: "Forme", label: "Forme (42 j)", color: "var(--series-1)" },
  { key: "atl", name: "Fatigue", label: "Fatigue (7 j)", color: "var(--series-2)" },
] as const;

export const HEIGHT = 220;
export const PAD = { top: 12, right: 76, bottom: 26, left: 36 };

// Pas de graduation "rond" (1, 2, 5 × 10^n) pour 4 intervalles.
function niceStep(max: number): number {
  const raw = Math.max(max, 1) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  return ([1, 2, 5, 10].find((m) => m * magnitude >= raw) ?? 10) * magnitude;
}

/** Passage des données aux coordonnées du graphe, large de `width`. */
export function loadScale(data: LoadPoint[], width: number) {
  const innerW = Math.max(width - PAD.left - PAD.right, 10);
  const innerH = HEIGHT - PAD.top - PAD.bottom;
  const step = niceStep(Math.max(...data.map((d) => Math.max(d.ctl, d.atl))));
  const yMax = step * 4;
  return {
    innerW,
    innerH,
    ticks: [0, 1, 2, 3, 4].map((i) => i * step),
    x: (i: number) => PAD.left + (data.length > 1 ? (i / (data.length - 1)) * innerW : innerW / 2),
    y: (v: number) => PAD.top + innerH - (v / yMax) * innerH,
  };
}

export type LoadScale = ReturnType<typeof loadScale>;

/** Étiquettes directes en bout de courbe, écartées si elles se chevauchent. */
export function endLabels(last: LoadPoint, y: LoadScale["y"]) {
  const labels = SERIES.map((s) => ({ ...s, y: y(last[s.key]) }));
  if (Math.abs(labels[0].y - labels[1].y) < 14) {
    const [hi, lo] = labels[0].y < labels[1].y ? [0, 1] : [1, 0];
    const mid = (labels[0].y + labels[1].y) / 2;
    labels[hi].y = mid - 7;
    labels[lo].y = mid + 7;
  }
  return labels;
}
