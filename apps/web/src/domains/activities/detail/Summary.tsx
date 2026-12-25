import { Card } from "../../../shared/ui";
import type { ActivityDetail } from "../api";
import { activityLabel, CATEGORIES } from "../format";
import { HideToggle } from "./HideToggle";
import { KeyFigures } from "./KeyFigures";
import { MultisportNav } from "./MultisportNav";

type Props = { detail: ActivityDetail; onHiddenChange: (hidden: boolean) => void };

/** Date, nom, chiffres clés et réglage de visibilité. */
export function Summary({ detail, onHiddenChange }: Props) {
  return (
    <Card>
      <p className="text-sm text-ink-3 first-letter:uppercase">
        {new Date(detail.start_time).toLocaleString("fr-FR", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })}
      </p>
      <h1 className="text-2xl font-semibold">
        <span aria-hidden>{CATEGORIES[detail.category].icon}</span> {activityLabel(detail)}
      </h1>
      {detail.multisport && <MultisportNav multisport={detail.multisport} activityId={detail.id} />}
      <KeyFigures detail={detail} />
      <HideToggle activityId={detail.id} hidden={detail.hidden} onChange={onHiddenChange} />
    </Card>
  );
}
