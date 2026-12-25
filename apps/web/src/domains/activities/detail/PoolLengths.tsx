import { BarChart } from "../../../shared/charts";
import { mmss, swimPace } from "../../../shared/format";
import { Card } from "../../../shared/ui";
import { PACE_STEPS } from "./series";

/** Allure de chaque longueur de bassin. */
export function PoolLengths({ pool, lengths }: { pool: number; lengths: number[] }) {
  return (
    <Card title={`Bassin de ${pool} m · ${lengths.length} longueurs`}>
      {/* Allure ramenée aux 100 m : comparable entre un bassin de 25 m et un de 50 m. */}
      <BarChart
        label="Allure par longueur (/100 m)"
        values={lengths.map((t) => (t / pool) * 100)}
        labels={lengths.map((_, i) => `${Math.round((i + 1) * pool)}`)}
        formatY={mmss}
        ySteps={PACE_STEPS}
        tooltip={(i) => (
          <>
            <p className="text-ink-3">
              Longueur {i + 1} · {Math.round((i + 1) * pool).toLocaleString("fr-FR")} m
            </p>
            <p className="font-medium tabular-nums">
              {lengths[i].toLocaleString("fr-FR")} s · {swimPace((lengths[i] / pool) * 100)}
            </p>
          </>
        )}
      />
      <p className="mt-1 text-xs text-ink-3">
        Distance cumulée en mètres sous l'axe. Barre plus courte = plus rapide.
      </p>
    </Card>
  );
}
