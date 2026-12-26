import { dayLabel, km, minutes, pace, swimPace } from "../../../shared/format";
import { SPORTS, type Sport } from "../../../shared/sports";
import type { BlockSession } from "../api";
import { BLOCK_KIND_LABELS, GYM_FOCUS_LABELS } from "../format";

function seconds(value: number): string {
  return value >= 60 && value % 60 === 0 ? `${value / 60}\u00a0min` : `${value}\u00a0s`;
}

function blockDetail(s: BlockSession): string | null {
  if (s.focus) return GYM_FOCUS_LABELS[s.focus];
  if (!s.reps) return null;
  const effort = s.rep_m
    ? s.rep_m >= 1000
      ? `${s.rep_m / 1000}\u00a0km`
      : `${s.rep_m}\u00a0m`
    : seconds(s.rep_s ?? 0);
  const extra = s.kind === "technique" ? " éducatifs" : "";
  return `${s.reps}\u00a0×\u00a0${effort}${extra}${s.recovery_s ? `, récup ${seconds(s.recovery_s)}` : ""}`;
}

function intensity(s: BlockSession): string | null {
  if (s.pace_s_per_km) return pace(s.pace_s_per_km);
  if (s.pace_s_per_100m) return swimPace(s.pace_s_per_100m);
  if (s.hr_low && s.hr_high) return `${s.hr_low}–${s.hr_high} bpm`;
  return null;
}

function distance(sport: Sport, value: number | null): string | null {
  if (!value) return null;
  return sport === "swim" ? `${Math.round(value * 1000).toLocaleString("fr-FR")} m` : km(value);
}

export function BlockSessionRow({ session, today }: { session: BlockSession; today: string }) {
  const isToday = session.date === today;
  const detail = blockDetail(session);
  const sub = [distance(session.sport, session.distance_km), intensity(session)].filter(Boolean).join(" · ");
  return (
    <li className={`flex items-start justify-between gap-3 py-2 ${isToday ? "font-medium" : ""}`}>
      <div className="min-w-0">
        <p className="text-xs text-ink-3 first-letter:uppercase">
          {isToday ? "Aujourd'hui" : dayLabel(session.date)}
        </p>
        <p className="text-sm">
          <span aria-hidden>{SPORTS[session.sport].icon} </span>
          <span className="sr-only">{SPORTS[session.sport].label} : </span>
          {BLOCK_KIND_LABELS[session.kind]}
          {session.hard && (
            <span className="ml-2 rounded border border-warning/40 px-1 text-xs text-warning">intense</span>
          )}
        </p>
        {detail && <p className="text-xs text-ink-3">{detail}</p>}
      </div>
      <div className="shrink-0 text-right text-sm tabular-nums">
        <p>{minutes(session.duration_min)}</p>
        {sub && <p className="text-xs whitespace-nowrap text-ink-3">{sub}</p>}
      </div>
    </li>
  );
}
