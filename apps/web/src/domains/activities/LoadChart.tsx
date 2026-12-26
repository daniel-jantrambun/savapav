import { type PointerEvent, useEffect, useRef, useState } from "react";
import { dayLabel } from "../../shared/format";
import type { LoadPoint } from "./api";
import { Axes, Curves, HoverMark } from "./load-chart/Curves";
import { DayTooltip } from "./load-chart/DayTooltip";
import { LoadTable } from "./load-chart/LoadTable";
import { HEIGHT, loadScale, PAD, SERIES } from "./load-chart/scale";

/** Largeur de l'élément `ref`, suivie quand la page est redimensionnée. */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, width };
}

export function LoadChart({ data }: { data: LoadPoint[] }) {
  const { ref, width } = useWidth();
  const [hover, setHover] = useState<number | null>(null);

  const scale = loadScale(data, width);

  function onPointerMove(event: PointerEvent<SVGRectElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left) / rect.width;
    setHover(Math.min(data.length - 1, Math.max(0, Math.round(ratio * (data.length - 1)))));
  }

  const last = data.length - 1;
  // Les données peuvent raccourcir pendant le survol (activités supprimées, période changée).
  const hovered = hover !== null && hover <= last ? hover : null;

  return (
    <figure className="space-y-2">
      <Legend />
      <div ref={ref} className="relative">
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={`Forme ${data[last].ctl}, fatigue ${data[last].atl} au ${dayLabel(data[last].day)}`}
        >
          <Axes data={data} scale={scale} />
          <Curves data={data} scale={scale} />
          {hovered !== null && <HoverMark data={data} scale={scale} index={hovered} />}
          {/* Zone de survol plus grande que les tracés */}
          <rect
            x={PAD.left}
            y={0}
            width={scale.innerW}
            height={HEIGHT}
            fill="transparent"
            onPointerMove={onPointerMove}
            onPointerDown={onPointerMove}
            onPointerLeave={() => setHover(null)}
          />
        </svg>
        {hovered !== null && <DayTooltip point={data[hovered]} x={scale.x(hovered)} width={width} />}
      </div>
      <LoadTable data={data} />
    </figure>
  );
}

function Legend() {
  return (
    <figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
      {SERIES.map((s) => (
        <span key={s.key} className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded" style={{ background: s.color }} aria-hidden />
          {s.label}
        </span>
      ))}
    </figcaption>
  );
}
