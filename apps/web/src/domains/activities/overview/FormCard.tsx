import { Card, Spinner } from "../../../shared/ui";
import type { LoadPoint } from "../api";
import { LoadChart } from "../LoadChart";

// Fraîcheur (TSB) : la couleur est doublée d'une icône et d'un libellé.
function freshness(tsb: number) {
  if (tsb > 5) return { label: "Frais", icon: "●", className: "text-good" };
  if (tsb >= -10) return { label: "Équilibré", icon: "●", className: "text-ink-2" };
  if (tsb >= -30) return { label: "En charge", icon: "▲", className: "text-warning" };
  return { label: "Fatigue élevée", icon: "■", className: "text-critical" };
}

/** Fraîcheur du jour et courbe forme/fatigue. `load` : null pendant le chargement. */
export function FormCard({ load }: { load: LoadPoint[] | null }) {
  const today = load?.at(-1);
  const status = today ? freshness(today.tsb) : null;

  return (
    <Card title="Forme et fatigue">
      {load === null ? (
        <Spinner />
      ) : load.length === 0 || !today || !status ? (
        <p className="text-sm text-ink-2">
          Importez vos activités (avec fréquence cardiaque) pour suivre votre charge d'entraînement.
        </p>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
            <div>
              <p className="text-xs text-ink-3">Fraîcheur du jour</p>
              <p className="text-3xl font-semibold tabular-nums">
                {today.tsb > 0 ? "+" : ""}
                {Math.round(today.tsb)}
              </p>
            </div>
            <p className={`pb-1 text-sm font-medium ${status.className}`}>
              <span aria-hidden>{status.icon}</span> {status.label}
            </p>
            <p className="pb-1 text-xs text-ink-3">
              = forme − fatigue. Négatif : vous accumulez de la charge.
            </p>
          </div>
          {load.length > 1 && <LoadChart data={load} />}
        </div>
      )}
    </Card>
  );
}
