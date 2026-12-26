import { Link } from "react-router";
import { duration, pace, raceTime, todayIso } from "../../shared/format";
import { Alert, Button, buttonClass, Card, Field, StableLabel } from "../../shared/ui";
import { Choices } from "./new-race/Choices";
import { GoalNote } from "./new-race/GoalNote";
import { useRaceForm } from "./new-race/useRaceForm";

const DISTANCES = [
  { label: "5 km", value: 5 },
  { label: "10 km", value: 10 },
  { label: "Semi", value: 21.1 },
  { label: "Marathon", value: 42.195 },
];
const RUNS = [3, 4, 5, 6].map((n) => ({ label: String(n), value: n }));

function targetHint(seconds: number | null, distance: number): string {
  if (!seconds) return "Format h:mm:ss ou mm:ss";
  return `${duration(seconds)} → allure course ${pace(seconds / distance)}`;
}

export function NewPlanPage() {
  const form = useRaceForm();
  const { distance, target, targetSeconds, raceDate, check, error, busy } = form;
  return (
    <Card title="Préparer une course">
      <form onSubmit={form.submit} className="space-y-5">
        <Choices legend="Distance" options={DISTANCES} value={distance} onChange={form.setDistance} />
        <Field
          label="Temps visé"
          inputMode="numeric"
          value={target}
          onChange={(e) => form.setTarget(e.target.value)}
          hint={targetHint(targetSeconds, distance)}
          required
        />
        <Field
          label="Date de la course"
          type="date"
          min={todayIso()}
          value={raceDate}
          onChange={(e) => form.setRaceDate(e.target.value)}
          hint="Au moins 3 semaines ; idéalement 12 à 18 selon la distance."
          required
        />
        <Choices legend="Sorties par semaine" options={RUNS} value={form.runs} onChange={form.setRuns} />
        {check && <GoalNote check={check} raceDate={raceDate} onUse={(s) => form.setTarget(raceTime(s))} />}
        {error && <Alert>{error}</Alert>}
        <div className="flex gap-2">
          <Button type="submit" disabled={busy}>
            <StableLabel labels={["Générer le plan", "Calcul…"]} shown={busy ? 1 : 0} />
          </Button>
          <Link to="/plans/nouveau" className={buttonClass("secondary")}>
            Annuler
          </Link>
        </div>
      </form>
    </Card>
  );
}
