import { type ReactNode, useEffect, useRef, useState } from "react";
import { PAD } from "./scale";

export const COLOR = "var(--series-1)";

/** Dimensions d'un graphe, qui suit la largeur de son conteneur (`ref`). `inner…` : la zone de tracé. */
export function useFrame(height: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return {
    ref,
    width,
    height,
    innerW: Math.max(width - PAD.left - PAD.right, 10),
    innerH: height - PAD.top - PAD.bottom,
  };
}

export type Frame = ReturnType<typeof useFrame>;

type ChartFrameProps = {
  label: string;
  frame: Frame;
  yTicks: number[];
  py: (v: number) => number;
  formatY: (v: number) => string;
  /** Le tracé, en SVG. */
  children: ReactNode;
  tooltip: ReactNode;
};

/** Cadre commun aux graphes : titre, grille et graduations de l'axe des ordonnées, infobulle par-dessus. */
export function ChartFrame({ label, frame, yTicks, py, formatY, children, tooltip }: ChartFrameProps) {
  const { width, height, innerW } = frame;
  return (
    <figure>
      <figcaption className="mb-1 text-xs font-medium text-ink-2">{label}</figcaption>
      <div ref={frame.ref} className="relative">
        <svg width={width} height={height} role="img" aria-label={label}>
          {yTicks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={PAD.left + innerW} y1={py(t)} y2={py(t)} stroke="var(--grid)" />
              <text
                x={PAD.left - 6}
                y={py(t)}
                dy="0.32em"
                textAnchor="end"
                className="fill-ink-3 text-[10px]"
              >
                {formatY(t)}
              </text>
            </g>
          ))}
          {children}
        </svg>
        {tooltip}
      </div>
    </figure>
  );
}

/** Étiquette de l'axe des abscisses. */
export function XLabel({ x, height, children }: { x: number; height: number; children: ReactNode }) {
  return (
    <text x={x} y={height - 6} textAnchor="middle" className="fill-ink-3 text-[10px]">
      {children}
    </text>
  );
}

/** Repère vertical en pointillés, à l'abscisse survolée. */
export function HoverLine({ x, innerH }: { x: number; innerH: number }) {
  return (
    <line x1={x} x2={x} y1={PAD.top} y2={PAD.top + innerH} stroke="var(--text-3)" strokeDasharray="3 3" />
  );
}

const TOOLTIP_WIDTH = 150;

export function Tooltip({ left, width, children }: { left: number; width: number; children: ReactNode }) {
  const w = TOOLTIP_WIDTH;
  return (
    <div
      className="pointer-events-none absolute top-0 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs shadow-sm"
      style={{ left: Math.min(Math.max(left - w / 2, 0), width - w), width: w }}
    >
      {children}
    </div>
  );
}
