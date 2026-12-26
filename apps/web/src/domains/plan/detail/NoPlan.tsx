import { Link } from "react-router";
import { buttonClass, Card } from "../../../shared/ui";

export function NoPlan() {
  return (
    <Card>
      <div className="space-y-3 py-6 text-center">
        <p className="text-3xl" aria-hidden>
          🎯
        </p>
        <h1 className="text-lg font-semibold">Pas encore de plan</h1>
        <p className="text-sm text-ink-2">
          Dites ce que vous voulez améliorer dans chaque sport : le plan part de vos activités récentes.
        </p>
        <Link to="/plans/nouveau" className={buttonClass("primary")}>
          Créer mon plan
        </Link>
      </div>
    </Card>
  );
}
