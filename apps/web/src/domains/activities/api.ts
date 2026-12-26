import { request } from "../../shared/api";
import type { Sport } from "../../shared/sports";

export type Category = Sport | "other";

export type Activity = {
  id: string;
  sport: string;
  sub_sport: string | null;
  category: Category;
  start_time: string;
  duration_s: number;
  distance_m: number | null;
  elevation_gain_m: number | null;
  avg_hr: number | null;
  max_hr: number | null;
  avg_power: number | null;
  hidden: boolean;
  // Discipline d'une séance multisport (triathlon...) : position dans l'enchaînement, toutes les disciplines.
  multisport: {
    kind: "triathlon" | "duathlon" | "aquathlon" | "multisport";
    position: number;
    count: number;
    parts: { id: string; category: Category }[];
  } | null;
};

export type Streams = {
  t: number[];
  distance?: (number | null)[];
  speed?: (number | null)[];
  hr?: (number | null)[];
  altitude?: (number | null)[];
  power?: (number | null)[];
  cadence?: (number | null)[];
};

export type ActivityDetail = Activity & {
  streams: Streams | null;
  unavailable?: string;
  splits?: { distance_m: number; duration_s: number; avg_hr: number | null }[];
  hr_zones?: { zone: number; low: number | null; high: number | null; seconds: number }[];
  lengths?: number[];
  pool_length_m?: number;
};

export type WeekStat = {
  start: string;
  sessions: number;
  minutes: number;
  km: number;
  speed_m_s: number | null;
  avg_hr: number | null;
};

// Au-delà de 5 ans, `weeks` contient des mois (`bucket: "month"`, `start` = 1er du mois).
export type CategoryStats = {
  bucket: "week" | "month";
  weeks: WeekStat[];
  total: Omit<WeekStat, "start">;
};

export type Stats = {
  weeks: number;
  categories: Partial<Record<Category, CategoryStats>>;
};

export type LoadPoint = { day: string; load: number; ctl: number; atl: number; tsb: number };

export type SyncProgress = {
  phase: "connexion" | "liste" | "telechargement" | "import" | "termine" | "erreur" | null;
  running: boolean;
  found?: number;
  to_download?: number;
  downloaded?: number;
  imported?: number;
  error?: string | null;
  started_at?: string;
  finished_at?: string | null;
};

export type ImportProgress = {
  running: boolean;
  files?: number;
  imported?: number;
  skipped?: number;
  error?: string | null;
  started_at?: string;
  finished_at?: string | null;
};

export const activitiesApi = {
  // hidden : inclure les activités cachées.
  activities: (limit = 50, category?: Category, offset = 0, hidden = false) =>
    request<Activity[]>(
      "GET",
      `/activities?limit=${limit}&offset=${offset}&hidden=${hidden}${category ? `&category=${category}` : ""}`,
    ),
  activitiesCat: (limit = 50, category: Category, weeks: number, hidden = false) =>
    request<Activity[]>(
      "GET",
      `/activities/category?limit=${limit}&weeks=${weeks}&category=${category}&hidden=${hidden}`,
    ),
  setActivityHidden: (id: string, hidden: boolean) =>
    request<{ hidden: boolean }>("PATCH", `/activities/${encodeURIComponent(id)}`, { hidden }),
  activity: (id: string) => request<ActivityDetail>("GET", `/activities/${encodeURIComponent(id)}`),
  // by : regroupement imposé ; auto = par mois au-delà de 5 ans.
  stats: (weeks: number, hidden = false, by: "auto" | "week" | "month" = "auto") =>
    request<Stats>("GET", `/stats?weeks=${weeks}&hidden=${hidden}&by=${by}`),
  importFile: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<ImportProgress>("POST", "/activities/import", form);
  },
  importStatus: () => request<ImportProgress>("GET", "/activities/import"),
  load: (days = 120) => request<LoadPoint[]>("GET", `/load?days=${days}`),
  garminSync: () => request<{ imported: number; skipped: number }>("POST", "/me/garmin/sync"),
  garminSyncAll: () => request<SyncProgress>("POST", "/me/garmin/sync-all"),
  garminSyncAllStatus: () => request<SyncProgress>("GET", "/me/garmin/sync-all"),
};
