import { dayLabel } from "../../../shared/format";
import type { CategoryStats } from "../api";

/** Libellés des colonnes (semaines ou mois), communs à tous les graphes d'un sport. */
export type Columns = {
  per: string;
  /** Infobulles : date complète (avec l'année au-delà d'un an), ou mois et année. */
  full: string[];
  /** Axe des abscisses : étiquettes courtes (~48 px chacune), « janv. 26 » par mois ou au-delà d'un an. */
  axis: string[];
};

export function columnLabels({ bucket, weeks }: CategoryStats): Columns {
  // Regroupement choisi, ou automatique (par mois au-delà de 5 ans) : le serveur l'indique.
  const monthly = bucket === "month";
  // Durée réellement affichée : chaque discipline démarre à sa première activité.
  const multiYear = weeks.length > 52;
  const weekFormat: Intl.DateTimeFormatOptions = multiYear
    ? { day: "numeric", month: "numeric", year: "numeric" }
    : { day: "numeric", month: "short" };
  const axisFormat: Intl.DateTimeFormatOptions =
    monthly || multiYear ? { month: "short", year: "2-digit" } : { day: "numeric", month: "short" };

  return {
    per: monthly ? "par mois" : "par semaine",
    full: weeks.map(({ start }) =>
      monthly
        ? `Mois de ${dayLabel(start, { month: "long", year: "numeric" })}`
        : `Semaine du ${dayLabel(start, weekFormat)}`,
    ),
    axis: weeks.map(({ start }) => dayLabel(start, axisFormat)),
  };
}

export const sessionsLabel = (count: number) => `${count} séance${count > 1 ? "s" : ""}`;
