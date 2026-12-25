import { useState } from "react";
import { Alert, Checkbox, errorMessage } from "../../../shared/ui";
import { activitiesApi } from "../api";

type Props = { activityId: string; hidden: boolean; onChange: (hidden: boolean) => void };

/** Case « Cacher cette activité », enregistrée aussitôt. */
export function HideToggle({ activityId, hidden, onChange }: Props) {
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  async function toggleHidden(value: boolean) {
    setSaving(true);
    setSaveError(null);
    try {
      await activitiesApi.setActivityHidden(activityId, value);
      onChange(value);
    } catch (e) {
      setSaveError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-4 border-t border-border pt-3">
      <Checkbox label="Cacher cette activité" checked={hidden} onChange={toggleHidden} disabled={saving} />
      <p className="text-xs text-ink-3">
        Elle n'apparaît plus dans les listes ni les graphes, sauf si vous affichez les activités cachées.
      </p>
      {saveError && (
        <div className="mt-2">
          <Alert>{saveError}</Alert>
        </div>
      )}
    </div>
  );
}
