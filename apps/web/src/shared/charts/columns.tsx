import type { ReactNode } from "react";
import { type Frame, XLabel } from "./ChartFrame";
import { PAD } from "./scale";

/** Props communes aux graphes en colonnes (barres et points), pour qu'ils s'alignent l'un sous l'autre. */
export type ColumnChartProps = {
  label: string;
  /** Une valeur par colonne (semaine, longueur…) ; null = pas de donnée, rien n'est dessiné. */
  values: (number | null)[];
  /** Étiquette de chaque colonne sous l'axe (affichées en partie si elles sont nombreuses). */
  labels: string[];
  formatY: (v: number) => string;
  tooltip: (index: number) => ReactNode;
  ySteps?: number[];
  height?: number;
};

/** Largeur d'une colonne, et abscisse de son centre. */
export function columnLayout(count: number, innerW: number) {
  const slot = innerW / Math.max(count, 1);
  return { slot, center: (i: number) => PAD.left + (i + 0.5) * slot };
}

/** Étiquettes sous l'axe : une sur `every`, pour garder ~48 px chacune. */
export function ColumnLabels({ labels, count, frame }: { labels: string[]; count: number; frame: Frame }) {
  const { center } = columnLayout(count, frame.innerW);
  const every = Math.ceil(count / Math.max(1, Math.floor(frame.innerW / 48)));
  return labels.map((l, i) =>
    i % every === 0 ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: étiquettes à position fixe
      <XLabel key={i} x={center(i)} height={frame.height}>
        {l}
      </XLabel>
    ) : null,
  );
}

type HoverZonesProps = { count: number; frame: Frame; onHover: (index: number | null) => void };

/** Zones de survol : toute la hauteur de chaque colonne, plus grandes que la barre ou le point. */
export function HoverZones({ count, frame, onHover }: HoverZonesProps) {
  const { slot } = columnLayout(count, frame.innerW);
  return Array.from({ length: count }, (_, i) => (
    <rect
      // biome-ignore lint/suspicious/noArrayIndexKey: colonnes à position fixe
      key={i}
      x={PAD.left + i * slot}
      y={0}
      width={slot}
      height={frame.height}
      fill="transparent"
      onPointerEnter={() => onHover(i)}
      onPointerDown={() => onHover(i)}
      onPointerLeave={() => onHover(null)}
    />
  ));
}
