import { Link } from "react-router";
import { type Axis, SPORT_ORDER, SPORTS, type Sport } from "../../../shared/sports";
import { Alert, Button, buttonClass, Card, Chip, StableLabel } from "../../../shared/ui";
import type { Analysis } from "../api";
import { axisLabel } from "../format";
import { currentSessions, MAX_SESSIONS, useBlockForm } from "./useBlockForm";

const AXIS_HINTS: Record<Axis, string> = {
  maintien: "Garder le niveau actuel, sans augmenter la charge.",
  endurance: "Tenir plus longtemps : volume en hausse et une sortie longue chaque semaine.",
  vitesse: "Aller plus vite : une séance intense par semaine (fractionné, seuil).",
  technique: "Nager mieux : une séance d'éducatifs chaque semaine.",
  force: "Gagner en force : séances de renforcement alternées (bas, haut du corps, corps entier).",
};
const SUBMIT_LABELS = ["Générer mon bloc de 4 semaines", "Calcul…"];

type SportChoiceProps = { sport: Sport; axis: Axis | null; onChoose: (axis: Axis | null) => void };

function SportChoice({ sport, axis, onChoose }: SportChoiceProps) {
  const options: (Axis | null)[] = [null, ...SPORTS[sport].axes];
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">
        <span aria-hidden>{SPORTS[sport].icon}</span> {SPORTS[sport].label}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <Chip key={option ?? "none"} active={axis === option} onClick={() => onChoose(option)}>
            {axisLabel(option)}
          </Chip>
        ))}
      </div>
      {axis && <p className="mt-1 text-xs text-ink-3">{AXIS_HINTS[axis]}</p>}
    </fieldset>
  );
}

type SessionsChoiceProps = {
  sessions: number;
  min: number;
  current: number;
  onChange: (sessions: number) => void;
};

function SessionsChoice({ sessions, min, current, onChange }: SessionsChoiceProps) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-ink-2">
        Séances par semaine, tous sports confondus
      </legend>
      <div className="flex items-center gap-3">
        <Button
          variant="secondary"
          aria-label="Une séance de moins"
          onClick={() => onChange(sessions - 1)}
          disabled={sessions <= min}
        >
          −
        </Button>
        <span className="w-8 text-center text-xl font-semibold tabular-nums" aria-live="polite">
          {sessions}
        </span>
        <Button
          variant="secondary"
          aria-label="Une séance de plus"
          onClick={() => onChange(sessions + 1)}
          disabled={sessions >= MAX_SESSIONS}
        >
          +
        </Button>
      </div>
      <p className="mt-1 text-xs text-ink-3">
        {current > 0 ? `Actuellement ~${Math.round(current)} par semaine. ` : ""}
        Au moins 2 par sport à améliorer pour progresser ; 2 séances intenses max par semaine.
      </p>
    </fieldset>
  );
}

/** Choix d'un axe par sport et du nombre de séances, puis création du bloc. */
export function BlockForm({ analysis }: { analysis: Analysis }) {
  const form = useBlockForm(analysis);
  // Les sports pratiqués d'abord, puis les autres.
  const ordered = [...SPORT_ORDER].sort((a, b) => Number(!analysis.sports[a]) - Number(!analysis.sports[b]));

  return (
    <Card title="Que voulez-vous améliorer ?">
      <form onSubmit={form.submit} className="space-y-5">
        {ordered.map((sport) => (
          <SportChoice
            key={sport}
            sport={sport}
            axis={form.focus[sport] ?? null}
            onChoose={(axis) => form.choose(sport, axis)}
          />
        ))}
        <SessionsChoice
          sessions={form.sessions}
          min={form.minSessions}
          current={currentSessions(analysis)}
          onChange={form.setSessions}
        />
        {form.error && <Alert>{form.error}</Alert>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={form.busy || form.chosen === 0}>
            <StableLabel labels={SUBMIT_LABELS} shown={form.busy ? 1 : 0} />
          </Button>
          <Link to="/" className={buttonClass("secondary")}>
            Annuler
          </Link>
        </div>
      </form>
    </Card>
  );
}
