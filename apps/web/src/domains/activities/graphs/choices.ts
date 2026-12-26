import type { Category } from "../api";

export const PERIODS = [
  { weeks: 12, label: "12 sem." },
  { weeks: 26, label: "6 mois" },
  { weeks: 52, label: "1 an" },
  { weeks: 104, label: "2 ans" },
  { weeks: 156, label: "3 ans" },
  { weeks: 260, label: "5 ans" },
  { weeks: 520, label: "10 ans" },
  // 0 : tout l'historique, depuis la première activité.
  { weeks: 0, label: "Tout" },
];
const DEFAULT_WEEKS = 26;

export type Grouping = "semaine" | "mois";
export const GROUPINGS: { value: Grouping; label: string }[] = [
  { value: "semaine", label: "Par semaine" },
  { value: "mois", label: "Par mois" },
];

/** Choix faits dans la page, dans l'URL et la mémoire du navigateur. */
export type Choices = { type?: string; periode?: string; par?: string };
export type NextChoice = { type?: Category; periode?: number; par?: Grouping };

/** Le choix semaine / mois est proposé à partir d'un an. */
export const canGroup = (weeks: number) => weeks === 0 || weeks >= 52;

export const periodLabel = (weeks: number) =>
  PERIODS.find((p) => p.weeks === weeks)?.label ?? `${weeks} sem.`;

/** Période demandée : une de la liste, ou un nombre libre de semaines à partir de 4. */
export function parseWeeks(periode?: string): number {
  const weeks = Number(periode ?? NaN);
  return PERIODS.some((p) => p.weeks === weeks) || weeks >= 4 ? weeks : DEFAULT_WEEKS;
}

/** Regroupement à demander au serveur. Sans choix (ou sous un an) : automatique, par mois au-delà de 5 ans. */
export function groupBy(weeks: number, par?: string): "auto" | "month" | "week" {
  if (!canGroup(weeks)) return "auto";
  if (par === "mois") return "month";
  return par === "semaine" ? "week" : "auto";
}

const SAVED_KEY = "savapav.graphs";

/** Derniers choix, retenus par le navigateur : repris quand l'URL ne les précise pas. */
export function readSaved(): Choices {
  try {
    return JSON.parse(localStorage.getItem(SAVED_KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function save(choices: Choices) {
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(choices));
  } catch {
    // stockage indisponible (navigation privée) : le choix vaut pour cette visite seulement
  }
}
