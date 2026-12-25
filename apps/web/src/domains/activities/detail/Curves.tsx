import { useState } from "react";
import { LineChart, robustDomain } from "../../../shared/charts";
import { Card } from "../../../shared/ui";
import type { ActivityDetail, Streams } from "../api";
import { axisFor, seriesFor } from "./series";

/** Une courbe par mesure ; le survol est commun à toutes. */
export function Curves({ detail, streams }: { detail: ActivityDetail; streams: Streams }) {
  const [hover, setHover] = useState<number | null>(null);
  const series = seriesFor(detail, streams);
  const axis = axisFor(detail.category, streams);
  if (series.length === 0) return null;

  return (
    <Card title="Courbes">
      <div className="space-y-5">
        {series.map((serie) => (
          <LineChart
            key={serie.key}
            label={serie.label}
            x={axis.x}
            y={serie.y}
            yDomain={robustDomain(serie.y) ?? undefined}
            ySteps={serie.steps}
            invert={serie.invert}
            formatX={axis.format}
            formatY={serie.format}
            hover={hover}
            onHover={setHover}
            height={140}
          />
        ))}
      </div>
    </Card>
  );
}
