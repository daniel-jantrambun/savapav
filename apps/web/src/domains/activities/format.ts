import { pace, swimPace } from "../../shared/format";
import { SPORT_ORDER, SPORTS } from "../../shared/sports";
import type { Activity, Category } from "./api";

export const CATEGORIES: Record<Category, { label: string; icon: string }> = {
  ...SPORTS,
  other: { label: "Autre", icon: "🥾" },
};

export const CATEGORY_ORDER: Category[] = [...SPORT_ORDER, "other"];

// Libellés des sports FIT bruts (pour « Autre » et la liste des activités).
export const RAW_SPORT_LABELS: Record<string, string> = {
  running: "Course",
  cycling: "Vélo",
  swimming: "Natation",
  walking: "Marche",
  hiking: "Randonnée",
  training: "Renforcement",
  fitness_equipment: "Salle",
  cross_country_skiing: "Ski de fond",
  alpine_skiing: "Ski",
  rowing: "Aviron",
  tennis: "Tennis",
};

export const MULTISPORT_LABELS: Record<NonNullable<Activity["multisport"]>["kind"], string> = {
  triathlon: "Triathlon",
  duathlon: "Duathlon",
  aquathlon: "Aquathlon",
  multisport: "Multisport",
};

export function activityLabel(a: { sport: string; sub_sport: string | null; category: Category }): string {
  if (a.sub_sport === "yoga") return "Yoga";
  if (a.sub_sport === "indoor_cycling") return "Home trainer";
  if (a.sub_sport === "treadmill") return "Tapis";
  return a.category === "other" ? (RAW_SPORT_LABELS[a.sport] ?? a.sport) : CATEGORIES[a.category].label;
}

/** Vitesse (m/s) → allure ou vitesse selon le sport : min/km, km/h, ou /100 m en natation. */
export function speedLabel(category: Category, metersPerSecond: number): string {
  if (category === "bike")
    return `${(metersPerSecond * 3.6).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} km/h`;
  if (category === "swim") return swimPace(100 / metersPerSecond);
  return pace(1000 / metersPerSecond);
}
