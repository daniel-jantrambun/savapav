import { mmss } from "../../../shared/format";
import { Card } from "../../../shared/ui";
import type { ActivityDetail } from "../api";

export function HrZones({ zones }: { zones: NonNullable<ActivityDetail["hr_zones"]> }) {
  const total = zones.reduce((n, z) => n + z.seconds, 0);
  if (total === 0) return null;
  return (
    <Card title="Temps par zone cardiaque">
      <ul className="space-y-2">
        {zones.map((z) => (
          <li key={z.zone} className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-3 text-sm">
            <span>
              Z{z.zone}{" "}
              <span className="text-xs text-ink-3">
                {z.low === null ? `< ${z.high}` : z.high === null ? `≥ ${z.low}` : `${z.low}–${z.high}`}
              </span>
            </span>
            <div className="h-3 rounded-r bg-surface-2">
              <div
                className="h-3 rounded-r bg-[var(--series-1)]"
                style={{ width: `${(z.seconds / total) * 100}%` }}
              />
            </div>
            <span className="text-right whitespace-nowrap tabular-nums">
              {mmss(z.seconds)}{" "}
              <span className="text-xs text-ink-3">{Math.round((z.seconds / total) * 100)} %</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-ink-3">
        Zones en % de FC de réserve (FC repos et max réglées dans le Profil).
      </p>
    </Card>
  );
}
