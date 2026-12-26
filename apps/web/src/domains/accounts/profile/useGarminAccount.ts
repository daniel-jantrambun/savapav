import { type FormEvent, useCallback, useEffect, useState } from "react";
import { toast } from "../../../shared/toast";
import { errorMessage } from "../../../shared/ui";
import { useAction } from "../../../shared/useAction";
import { useFields } from "../../../shared/useFields";
import { accountsApi, type GarminStatus } from "../api";

export type GarminFields = { email: string; password: string; code: string };

const CONNECTED = "Compte Garmin connecté. Lancez une synchro depuis Activités.";

/** Compte Garmin de l'utilisateur : état, connexion (avec code de vérification éventuel), déconnexion. */
export function useGarminAccount() {
  const [status, setStatus] = useState<GarminStatus | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [step, setStep] = useState<"credentials" | "mfa">("credentials");
  const { values, set, bind } = useFields<GarminFields>({ email: "", password: "", code: "" });
  const { busy, run } = useAction();

  const refresh = useCallback(() => accountsApi.garminStatus().then(setStatus), []);
  useEffect(() => {
    refresh().catch((e) => setLoadError(errorMessage(e)));
  }, [refresh]);

  const connect = (event: FormEvent) => {
    event.preventDefault();
    run(async () => {
      const { status: result } = await accountsApi.garminConnect(values.email.trim(), values.password);
      // Le mot de passe ne reste pas en mémoire dans la page une fois envoyé.
      set({ password: "" });
      if (result === "needs_mfa") {
        setStep("mfa");
        return;
      }
      await refresh();
      toast.success(CONNECTED);
    });
  };

  const submitCode = (event: FormEvent) => {
    event.preventDefault();
    run(async () => {
      await accountsApi.garminMfa(values.code.trim());
      set({ code: "" });
      setStep("credentials");
      await refresh();
      toast.success(CONNECTED);
    });
  };

  const disconnect = () =>
    run(async () => {
      await accountsApi.garminDisconnect();
      await refresh();
    });

  const cancelCode = () => setStep("credentials");
  return { status, loadError, step, bind, busy, connect, submitCode, cancelCode, disconnect };
}
