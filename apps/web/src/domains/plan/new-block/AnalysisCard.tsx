import { Link } from "react-router";
import { km, minutes } from "../../../shared/format";
import { SPORT_ORDER, SPORTS, type Sport } from "../../../shared/sports";
import { Card } from "../../../shared/ui";
import type { Analysis, SportProfile } from "../api";

const TREND_LABELS: Record<SportProfile["trend"], string> = {
  hausse: "↗ en hausse",
  baisse: "↘ en baisse",
  stable: "→ stable",
  nouveau: "nouveau",
};

const OTHER_SPORT_LABELS: Record<string, string> = {
  walking: "Marche",
  hiking: "Randonnée",
  training: "Yoga / mobilité",
  cross_country_skiing: "Ski de fond",
  alpine_skiing: "Ski",
  rowing: "Aviron",
  tennis: "Tennis",
};

function NoActivity() {
  return (
    <p className="text-sm text-ink-2">
      Aucune activité récente.{" "}
      <Link to="/activites" className="text-accent underline">
        Importez vos activités
      </Link>{" "}
      pour un plan adapté, ou choisissez directement vos sports ci-dessous : le plan démarrera doucement.
    </p>
  );
}

function SportRow({ sport, profile }: { sport: Sport; profile: SportProfile }) {
  return (
    <li className="flex items-start justify-between gap-3 py-2 text-sm">
      <div>
        <p className="font-medium">
          <span aria-hidden>{SPORTS[sport].icon}</span> {SPORTS[sport].label}
        </p>
        <p className="text-xs text-ink-3">{TREND_LABELS[profile.trend]}</p>
      </div>
      <div className="text-right tabular-nums">
        <p>
          {profile.sessions_per_week.toLocaleString("fr-FR")} séance
          {profile.sessions_per_week >= 2 ? "s" : ""}
          /sem
        </p>
        <p className="text-xs text-ink-3">
          {minutes(profile.minutes_per_week)}/sem
          {profile.km_per_week ? ` · ${km(profile.km_per_week)}/sem` : ""}
        </p>
      </div>
    </li>
  );
}

function OtherSports({ others }: { others: Analysis["others"] }) {
  return (
    <p className="mt-3 text-xs text-ink-3">
      Aussi :{" "}
      {others
        .map((o) => `${OTHER_SPORT_LABELS[o.sport] ?? o.sport} (${o.sessions}×, ${minutes(o.minutes)})`)
        .join(", ")}
      . Comptés dans votre fatigue, sans séances planifiées.
    </p>
  );
}

/** Pratique récente, sport par sport. */
export function AnalysisCard({ analysis: { weeks, sports, others } }: { analysis: Analysis }) {
  const rows = SPORT_ORDER.map((sport) => {
    const profile = sports[sport];
    return profile && <SportRow key={sport} sport={sport} profile={profile} />;
  }).filter(Boolean);

  return (
    <Card title={`Vos ${weeks} dernières semaines`}>
      {rows.length === 0 ? <NoActivity /> : <ul className="divide-y divide-border">{rows}</ul>}
      {others.length > 0 && <OtherSports others={others} />}
    </Card>
  );
}
