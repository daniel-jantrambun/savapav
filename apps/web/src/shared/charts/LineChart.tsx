import type { PointerEvent } from "react";
import { ChartFrame, COLOR, type Frame, HoverLine, Tooltip, useFrame, XLabel } from "./ChartFrame";
import { niceTicks, PAD, robustDomain, yScale } from "./scale";

type Scale = (v: number) => number;

type LineChartProps = {
  label: string;
  x: number[];
  y: (number | null)[];
  formatX: (v: number) => string;
  formatY: (v: number) => string;
  xTicks?: number[];
  yDomain?: [number, number];
  ySteps?: number[];
  /** Allure : les petites valeurs (plus rapide) en haut. */
  invert?: boolean;
  hover: number | null;
  onHover: (index: number | null) => void;
  height?: number;
};

/** Courbe, avec le point survolé. Le survol est tenu par le parent, pour le partager entre plusieurs courbes. */
export function LineChart({
  label,
  x,
  y,
  formatX,
  formatY,
  xTicks,
  yDomain,
  ySteps,
  invert = false,
  hover,
  onHover,
  height = 160,
}: LineChartProps) {
  const frame = useFrame(height);
  const { width, innerW, innerH } = frame;
  const domain = yDomain ?? robustDomain(y, 0, 1) ?? [0, 1];
  const yTicks = niceTicks(domain[0], domain[1], 4, ySteps);
  const py = yScale(yTicks, innerH, invert);
  const [x0, x1] = [x[0] ?? 0, x[x.length - 1] ?? 1];
  const px = (v: number) => PAD.left + (x1 > x0 ? ((v - x0) / (x1 - x0)) * innerW : innerW / 2);
  const active = hover !== null && hover < x.length ? { x: x[hover], y: y[hover] ?? null } : null;

  return (
    <ChartFrame
      {...{ label, frame, yTicks, py, formatY }}
      tooltip={
        active && (
          <Tooltip left={px(active.x)} width={width}>
            <p className="text-ink-3">{formatX(active.x)}</p>
            <p className="font-medium tabular-nums">{active.y !== null ? formatY(active.y) : "—"}</p>
          </Tooltip>
        )
      }
    >
      {(xTicks ?? defaultXTicks(x0, x1, innerW)).map((t) => (
        <XLabel key={t} x={px(t)} height={height}>
          {formatX(t)}
        </XLabel>
      ))}
      <Line segments={lineSegments(x, y, px, py)} />
      {active && <HoverMark cx={px(active.x)} cy={active.y === null ? null : py(active.y)} innerH={innerH} />}
      <HoverArea x={x} frame={frame} onHover={onHover} />
    </ChartFrame>
  );
}

/** Une graduation tous les 80 px environ, sans dépasser les données. */
function defaultXTicks(x0: number, x1: number, innerW: number): number[] {
  return niceTicks(x0, x1, Math.max(2, Math.floor(innerW / 80))).filter((t) => t >= x0 && t <= x1);
}

/** Un tracé par portion continue (pas de ligne à travers les trous de données). */
function lineSegments(x: number[], y: (number | null)[], px: Scale, py: Scale): string[] {
  const segments: string[] = [];
  let current: string[] = [];
  y.forEach((v, i) => {
    if (v === null) {
      if (current.length) segments.push(current.join(" "));
      current = [];
    } else {
      current.push(`${px(x[i]).toFixed(1)},${py(v).toFixed(1)}`);
    }
  });
  if (current.length) segments.push(current.join(" "));
  return segments;
}

function Line({ segments }: { segments: string[] }) {
  return segments.map((points) => (
    <polyline
      key={points.slice(0, 24)}
      fill="none"
      stroke={COLOR}
      strokeWidth={2}
      strokeLinejoin="round"
      strokeLinecap="round"
      points={points}
    />
  ));
}

/** Point survolé ; `cy` null : trou dans les données, seul le repère vertical est dessiné. */
function HoverMark({ cx, cy, innerH }: { cx: number; cy: number | null; innerH: number }) {
  return (
    <g>
      <HoverLine x={cx} innerH={innerH} />
      {cy !== null && <circle cx={cx} cy={cy} r={4} fill={COLOR} stroke="var(--surface)" strokeWidth={2} />}
    </g>
  );
}

type HoverAreaProps = { x: number[]; frame: Frame; onHover: (index: number | null) => void };

/** Zone de survol de toute la courbe : signale le point dont l'abscisse est la plus proche du pointeur. */
function HoverArea({ x, frame, onHover }: HoverAreaProps) {
  function onPointerMove(event: PointerEvent<SVGRectElement>) {
    const [x0, x1] = [x[0] ?? 0, x[x.length - 1] ?? 1];
    const rect = event.currentTarget.getBoundingClientRect();
    const value = x0 + ((event.clientX - rect.left) / rect.width) * (x1 - x0);
    let best = 0;
    for (let i = 1; i < x.length; i++) if (Math.abs(x[i] - value) < Math.abs(x[best] - value)) best = i;
    onHover(best);
  }

  return (
    <rect
      x={PAD.left}
      y={0}
      width={frame.innerW}
      height={frame.height}
      fill="transparent"
      onPointerMove={onPointerMove}
      onPointerDown={onPointerMove}
      onPointerLeave={() => onHover(null)}
    />
  );
}
