import { Alert, Button, Card, Spinner, StableLabel } from "../../../shared/ui";
import type { Plan } from "../api";

const LABELS = ["Rédiger le plan", "Réécrire", "Rédaction…"];

function narrationSummary(narrated: number): string {
  if (!narrated)
    return "Le LLM local peut expliquer chaque séance en quelques phrases. Les chiffres du plan ne changent pas.";
  return `${narrated} semaine${narrated > 1 ? "s" : ""} rédigée${narrated > 1 ? "s" : ""} par le LLM local. Les chiffres restent ceux du plan.`;
}

/** Rédaction des semaines par le LLM : lancement, avancement et erreur. */
export function CoachCard({ plan, onNarrate }: { plan: Plan; onNarrate: () => void }) {
  const narrated = plan.weeks.filter((w) => w.text).length;
  return (
    <Card
      title="Le mot du coach"
      action={
        <Button variant="secondary" onClick={onNarrate} disabled={plan.narrating}>
          <StableLabel labels={LABELS} shown={plan.narrating ? 2 : narrated ? 1 : 0} />
        </Button>
      }
    >
      {plan.narrating ? (
        <Spinner
          label={`Le coach rédige les séances (${narrated}/${plan.weeks.length} semaines)… comptez 1 à 2 min par semaine.`}
        />
      ) : plan.narrate_error ? (
        <Alert>{plan.narrate_error}</Alert>
      ) : (
        <p className="text-sm text-ink-2">{narrationSummary(narrated)}</p>
      )}
    </Card>
  );
}
