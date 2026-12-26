import type { ReadyPerformance } from "../api";
import { percent } from "../format";

export function MethodNote({ data }: { data: ReadyPerformance }) {
  const { evaluation: ev } = data;
  if (data.method === "xgboost" && ev.xgboost_error !== null && ev.baseline_error !== null) {
    return (
      <p>
        Méthode : XGBoost (charge, volume, efficacité cardiaque), {percent(ev.xgboost_error)} d'erreur contre{" "}
        {percent(ev.baseline_error)} pour la méthode simple, sur {ev.tested} efforts à fond non vus.
      </p>
    );
  }
  let why: string;
  if (!data.xgboost_available) why = "XGBoost n'est pas disponible sur ce serveur";
  else if (ev.xgboost_error === null)
    why = `pas encore assez d'efforts à fond (${ev.targets}) pour entraîner XGBoost`;
  else
    why = `XGBoost testé sur ${ev.tested} efforts à fond non vus : ${percent(ev.xgboost_error)} d'erreur contre ${percent(ev.baseline_error ?? 0)}, pas assez mieux pour être retenu`;
  return <p>Méthode simple : votre meilleur effort récent extrapolé (formule de Riegel) — {why}.</p>;
}
