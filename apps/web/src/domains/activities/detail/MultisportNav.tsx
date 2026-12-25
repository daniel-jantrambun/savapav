import { Link } from "react-router";
import type { Activity } from "../api";
import { CATEGORIES, MULTISPORT_LABELS } from "../format";

type Props = { multisport: NonNullable<Activity["multisport"]>; activityId: string };

/** Enchaînement des disciplines (triathlon…), avec un lien vers chacune des autres. */
export function MultisportNav({ multisport, activityId }: Props) {
  return (
    <nav aria-label="Disciplines de la séance" className="mt-2 flex flex-wrap items-center gap-1 text-sm">
      <span className="text-ink-3">
        {MULTISPORT_LABELS[multisport.kind]} {multisport.position}/{multisport.count} :
      </span>
      {multisport.parts.map((part, i) => (
        <span key={part.id} className="flex items-center gap-1">
          {i > 0 && (
            <span aria-hidden className="text-ink-3">
              →
            </span>
          )}
          {part.id === activityId ? (
            <span aria-current="page" className="rounded bg-surface-2 px-1.5 py-0.5 font-medium">
              {CATEGORIES[part.category].icon} {CATEGORIES[part.category].label}
            </span>
          ) : (
            <Link
              to={`/activites/${encodeURIComponent(part.id)}`}
              className="rounded px-1.5 py-0.5 text-accent underline"
            >
              {CATEGORIES[part.category].icon} {CATEGORIES[part.category].label}
            </Link>
          )}
        </span>
      ))}
    </nav>
  );
}
