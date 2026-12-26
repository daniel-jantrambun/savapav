import type { FormEvent } from "react";
import { toast } from "../../../shared/toast";
import { Button, Card, errorMessage, Field } from "../../../shared/ui";
import { type Bind, useFields } from "../../../shared/useFields";
import { accountsApi } from "../api";
import { useAuth, useUser } from "../auth";

type Values = { name: string; hrRest: string; hrMax: string };

export function ProfileCard() {
  const user = useUser();
  const { setUser } = useAuth();
  const { values, bind } = useFields<Values>({
    name: user.display_name,
    hrRest: String(user.hr_rest),
    hrMax: String(user.hr_max),
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    toast.clear();
    try {
      setUser(
        await accountsApi.updateMe({
          display_name: values.name.trim(),
          hr_rest: Number(values.hrRest),
          hr_max: Number(values.hrMax),
        }),
      );
      toast.success("Profil enregistré.");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <Card title="Profil">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nom affiché" {...bind("name")} required />
        <HeartRateFields bind={bind} />
        <p className="text-xs text-ink-3">
          Elles servent à calculer la charge de chaque séance à partir de votre fréquence cardiaque.
        </p>
        <Button type="submit">Enregistrer</Button>
      </form>
    </Card>
  );
}

function HeartRateFields({ bind }: { bind: Bind<Values> }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Field
        label="FC de repos"
        type="number"
        inputMode="numeric"
        min={30}
        max={100}
        {...bind("hrRest")}
        hint="bpm, mesurée au réveil"
      />
      <Field
        label="FC max"
        type="number"
        inputMode="numeric"
        min={120}
        max={230}
        {...bind("hrMax")}
        hint="bpm, la plus haute observée"
      />
    </div>
  );
}
