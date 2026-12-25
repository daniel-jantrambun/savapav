import { Link } from "react-router";
import { duration, km } from "../../shared/format";
import type { Activity } from "./api";
import { activityLabel, CATEGORIES, MULTISPORT_LABELS, speedLabel } from "./format";

export function ActivityList({ activities }: { activities: Activity[] }) {
  if (activities.length === 0) return <p className="text-sm text-ink-2">Aucune activité.</p>;
  return (
    <ul className="divide-y divide-border">
      {activities.map((a) => (
        <li key={a.id}>
          <Link
            to={`/activites/${encodeURIComponent(a.id)}`}
            className="-mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-2 text-sm hover:bg-surface-2"
          >
            <div>
              <p>
                <span aria-hidden>{CATEGORIES[a.category].icon} </span>
                {activityLabel(a)}
                {a.multisport && (
                  <span className="ml-2 rounded bg-surface-2 px-1.5 py-0.5 text-xs text-ink-2">
                    {MULTISPORT_LABELS[a.multisport.kind]} {a.multisport.position}/{a.multisport.count}
                  </span>
                )}
                {a.hidden && (
                  <span className="ml-2 rounded bg-surface-2 px-1.5 py-0.5 text-xs text-ink-3">Cachée</span>
                )}
              </p>
              <p className="text-xs text-ink-3 first-letter:uppercase">
                {new Date(a.start_time).toLocaleDateString("fr-FR", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right tabular-nums">
                <p>
                  {a.distance_m ? `${km(a.distance_m / 1000)} · ` : ""}
                  {duration(a.duration_s)}
                </p>
                <p className="text-xs text-ink-3">
                  {a.distance_m && a.category !== "gym"
                    ? speedLabel(a.category, a.distance_m / a.duration_s)
                    : ""}
                  {a.avg_hr ? `${a.distance_m ? " · " : ""}${Math.round(a.avg_hr)} bpm` : ""}
                </p>
              </div>
              <span aria-hidden className="text-ink-3">
                ›
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
