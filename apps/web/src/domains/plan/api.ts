import { request } from "../../shared/api";
import type { Axis, Sport } from "../../shared/sports";

export type SessionKind = "easy" | "long" | "tempo" | "intervals" | "strides" | "race";

export type Session = {
  date: string;
  kind: SessionKind;
  distance_km: number;
  pace_s_per_km: number;
  reps: number | null;
  rep_m: number | null;
  recovery_s: number | null;
};

export type Week = {
  index: number;
  start: string;
  phase: "base" | "build" | "taper" | "race";
  volume_km: number;
  deload: boolean;
  sessions: Session[];
  text: string | null;
};

export type RaceGoal = {
  distance_km: number;
  target_time_s: number;
  race_date: string;
  runs_per_week: number;
};

// --- Multisport : pas d'objectif chiffré, un axe d'amélioration par sport ---------------------------------

export type Focus = Partial<Record<Sport, Axis>>;

export type Preferences = { focus: Focus; sessions_per_week: number };

export type BlockSession = {
  date: string;
  sport: Sport;
  kind: "easy" | "long" | "tempo" | "intervals" | "strides" | "technique" | "strength";
  duration_min: number;
  hard: boolean;
  distance_km: number | null;
  pace_s_per_km: number | null;
  pace_s_per_100m: number | null;
  hr_low: number | null;
  hr_high: number | null;
  reps: number | null;
  rep_m: number | null;
  rep_s: number | null;
  recovery_s: number | null;
  focus: "lower" | "upper" | "full_body" | "core" | null;
};

export type BlockWeek = {
  index: number;
  start: string;
  deload: boolean;
  minutes: number;
  minutes_by_sport: Partial<Record<Sport, number>>;
  sessions: BlockSession[];
  text: string | null;
};

export type References = {
  run_paces: { easy: number; long: number; tempo: number; intervals: number };
  run_paces_source: "fc" | "allure_moyenne" | "defaut";
  swim_pace_s_per_100m: number;
  swim_pace_source: "allure_moyenne" | "defaut";
  hr_zones: Record<"endurance" | "tempo" | "seuil", [number, number]>;
};

export type SportProfile = {
  sessions: number;
  sessions_per_week: number;
  recent_sessions_per_week: number;
  minutes_per_week: number;
  km_per_week: number | null;
  baseline_minutes: number;
  longest_minutes: number;
  trend: "hausse" | "baisse" | "stable" | "nouveau";
  last_date: string;
};

export type Analysis = {
  weeks: number;
  sports: Partial<Record<Sport, SportProfile>>;
  others: { sport: string; sessions: number; minutes: number }[];
  references: References;
};

type PlanCommon = { id: number; created_at: string; narrating: boolean; narrate_error: string | null };

export type RacePlan = PlanCommon & {
  mode: "race";
  goal: RaceGoal & { mode: "race" };
  current_weekly_km: number;
  weeks: Week[];
  paces: Record<string, number>;
  warnings: string[];
};

export type BlockPlan = PlanCommon & {
  mode: "multisport";
  goal: Preferences & { mode: "multisport"; block: number; start: string };
  number: number;
  sessions_per_sport: Partial<Record<Sport, number>>;
  baseline_minutes: Partial<Record<Sport, number>>;
  references: References;
  weeks: BlockWeek[];
  warnings: string[];
};

export type Plan = RacePlan | BlockPlan;

export type PlanSummary = { id: number; created_at: string; goal: Plan["goal"] };

export const planApi = {
  plans: () => request<PlanSummary[]>("GET", "/plans"),
  plan: (id: number) => request<Plan>("GET", `/plans/${id}`),
  createPlan: (goal: RaceGoal) => request<RacePlan>("POST", "/plans", goal),
  analysis: () => request<Analysis>("GET", "/analysis"),
  createBlock: (prefs: Preferences) => request<BlockPlan>("POST", "/plans/multisport", prefs),
  deletePlan: (id: number) => request<void>("DELETE", `/plans/${id}`),
  narrate: (id: number) => request<{ status: string }>("POST", `/plans/${id}/narrate`),
};
