import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "../../../shared/toast";
import { Button, errorMessage, StableLabel } from "../../../shared/ui";
import { type Preferences, planApi } from "../api";

const LABELS = ["Recalculer dès lundi", "Préparer le bloc suivant", "Calcul…"];

/** Crée un nouveau bloc avec les mêmes choix, puis l'ouvre. */
export function NextBlock({ goal, lastWeekStarted }: { goal: Preferences; lastWeekStarted: boolean }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    toast.clear();
    try {
      const next = await planApi.createBlock({
        focus: goal.focus,
        sessions_per_week: goal.sessions_per_week,
      });
      navigate(`/plans/${next.id}`);
    } catch (e) {
      toast.error(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <Button variant={lastWeekStarted ? "primary" : "secondary"} onClick={create} disabled={busy}>
        <StableLabel labels={LABELS} shown={busy ? 2 : lastWeekStarted ? 1 : 0} />
      </Button>
      <p className="text-xs text-ink-3">
        Recalculé à partir de ce que vous aurez réellement fait, avec les mêmes choix.
      </p>
    </div>
  );
}
