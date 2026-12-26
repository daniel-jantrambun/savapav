import { type FormEvent, useState } from "react";
import { useNavigate } from "react-router";
import { type Axis, SPORT_ORDER, type Sport } from "../../../shared/sports";
import { errorMessage } from "../../../shared/ui";
import { type Analysis, type Focus, planApi } from "../api";

export const MAX_SESSIONS = 12;

/** Séances par semaine faites récemment, tous sports planifiables confondus. */
export function currentSessions({ sports }: Analysis): number {
  return SPORT_ORDER.reduce((n, s) => n + (sports[s]?.recent_sessions_per_week ?? 0), 0);
}

/** Par défaut : on garde les sports pratiqués, au niveau actuel. */
function defaults(analysis: Analysis): { focus: Focus; sessions: number } {
  const detected = SPORT_ORDER.filter((s) => analysis.sports[s]);
  const current = Math.round(currentSessions(analysis));
  return {
    focus: Object.fromEntries(detected.map((s) => [s, "maintien"])),
    sessions: Math.min(Math.max(current, detected.length, 3), MAX_SESSIONS),
  };
}

/** Choix du formulaire (un axe par sport, nombre de séances) et création du bloc. */
export function useBlockForm(analysis: Analysis) {
  const navigate = useNavigate();
  const [initial] = useState(() => defaults(analysis));
  const [focus, setFocus] = useState(initial.focus);
  const [sessions, setSessions] = useState(initial.sessions);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const chosen = Object.keys(focus).length;
  // Au moins une séance par sport choisi.
  const minSessions = Math.max(chosen, 1);

  /** `axis` null : le sport n'est pas au programme. */
  function choose(sport: Sport, axis: Axis | null) {
    const next = { ...focus };
    if (axis) next[sport] = axis;
    else delete next[sport];
    setFocus(next);
    setSessions(Math.max(sessions, Object.keys(next).length));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const plan = await planApi.createBlock({ focus, sessions_per_week: sessions });
      navigate(`/plans/${plan.id}`);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return { focus, choose, chosen, sessions, setSessions, minSessions, error, busy, submit };
}
