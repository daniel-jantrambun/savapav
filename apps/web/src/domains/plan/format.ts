import { km } from "../../shared/format";
import type { Axis } from "../../shared/sports";
import type { BlockSession, SessionKind, Week } from "./api";

export const KIND_LABELS: Record<SessionKind, string> = {
  easy: "Footing",
  long: "Sortie longue",
  tempo: "Seuil",
  intervals: "Fractionné",
  strides: "Footing + lignes droites",
  race: "Course",
};

export const PHASE_LABELS: Record<Week["phase"], string> = {
  base: "Base",
  build: "Construction",
  taper: "Affûtage",
  race: "Semaine de course",
};

export const AXIS_LABELS: Record<Axis, string> = {
  maintien: "Maintenir",
  endurance: "Endurance",
  vitesse: "Vitesse",
  technique: "Technique",
  force: "Force",
};

/** Axe d'amélioration choisi pour un sport, ou son absence du programme. */
export function axisLabel(axis: Axis | null | undefined): string {
  return axis ? AXIS_LABELS[axis] : "Pas au programme";
}

export const BLOCK_KIND_LABELS: Record<BlockSession["kind"], string> = {
  easy: "Endurance facile",
  long: "Sortie longue",
  tempo: "Seuil",
  intervals: "Fractionné",
  strides: "Footing + lignes droites",
  technique: "Technique",
  strength: "Renforcement",
};

export const GYM_FOCUS_LABELS: Record<NonNullable<BlockSession["focus"]>, string> = {
  lower: "bas du corps",
  upper: "haut du corps",
  full_body: "corps entier",
  core: "gainage et mobilité",
};

export function distanceLabel(distanceKm: number): string {
  if (Math.abs(distanceKm - 42.195) < 0.1) return "Marathon";
  if (Math.abs(distanceKm - 21.1) < 0.1) return "Semi-marathon";
  return km(distanceKm);
}
