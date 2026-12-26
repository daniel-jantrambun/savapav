import { dayLabel, km, pace } from "../../../shared/format";
import type { Session } from "../api";
import { KIND_LABELS } from "../format";

export function SessionRow({ session, today }: { session: Session; today: string }) {
  const isToday = session.date === today;
  const detail =
    session.reps && session.rep_m
      ? `${session.reps} × ${session.rep_m >= 1000 ? `${session.rep_m / 1000} km` : `${session.rep_m} m`}` +
        (session.recovery_s ? `, récup ${session.recovery_s} s` : "")
      : null;
  return (
    <li className={`flex items-start justify-between gap-3 py-2 ${isToday ? "font-medium" : ""}`}>
      <div>
        <p className="text-sm">
          <span className="inline-block w-24 text-ink-3 first-letter:uppercase">
            {isToday ? "Aujourd'hui" : dayLabel(session.date)}
          </span>
          {KIND_LABELS[session.kind]}
        </p>
        {detail && <p className="ml-24 text-xs text-ink-3">{detail}</p>}
      </div>
      <div className="text-right text-sm tabular-nums">
        <p>{km(session.distance_km)}</p>
        <p className="text-xs text-ink-3">{pace(session.pace_s_per_km)}</p>
      </div>
    </li>
  );
}
