import { Alert, Button, Card, Spinner } from "../../shared/ui";
import type { ReadyPerformance } from "./api";
import { Estimates } from "./card/Estimates";
import { ProgressCurve } from "./card/ProgressCurve";
import { Records } from "./card/Records";
import { usePerformance } from "./card/usePerformance";

/** Temps estimés du jour (5 km → marathon), méthode retenue, courbe de progression et records. */
export function PerformanceCard() {
  const { data, error, rescan } = usePerformance();
  return (
    <Card title="Temps estimés">
      {error ? (
        <Alert>{error}</Alert>
      ) : data === null ? (
        <Spinner />
      ) : data.status === "scanning" ? (
        <div aria-live="polite">
          <Spinner
            label={`Analyse de vos courses : ${data.scan.done} / ${data.scan.total}… (quelques minutes la première fois)`}
          />
        </div>
      ) : (
        <>
          <Results data={data} />
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-3">
            <Button variant="secondary" onClick={rescan}>
              Recalculer les records
            </Button>
            <p className="text-xs text-ink-3">
              Relit toutes vos courses (quelques minutes), par exemple après avoir caché une activité
              douteuse.
            </p>
          </div>
        </>
      )}
    </Card>
  );
}

function Results({ data }: { data: ReadyPerformance }) {
  if (data.records.length === 0) {
    return (
      <p className="text-sm text-ink-2">
        Aucune course avec GPS pour l'instant : importez vos sorties pour obtenir des temps estimés.
      </p>
    );
  }
  return (
    <div className="space-y-4">
      {data.scan_error && <Alert>{data.scan_error}</Alert>}
      <Estimates data={data} />
      <ProgressCurve curve={data.curve} />
      <Records records={data.records} />
    </div>
  );
}
