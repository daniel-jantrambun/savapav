export function minutes(value: number): string {
  // Arrondir avant de séparer heures et minutes : sinon 119,6 min donnerait « 1h60 ».
  const total = Math.round(value);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h > 0 ? `${h}h${String(m).padStart(2, "0")}` : `${m} min`;
}

/** Minutes et secondes, sans heures : 4:05, 75:30. */
export function mmss(seconds: number): string {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function swimPace(secondsPer100m: number): string {
  const s = Math.round(secondsPer100m);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}/100 m`;
}

export function pace(secondsPerKm: number): string {
  const s = Math.round(secondsPerKm);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}/km`;
}

export function duration(seconds: number): string {
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rest = s % 60;
  return h > 0 ? `${h}h${String(m).padStart(2, "0")}` : `${m}:${String(rest).padStart(2, "0")}`;
}

/** Temps de course avec les secondes : 23:34, 1:48:24. */
export function raceTime(seconds: number): string {
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(h > 0 ? 2 : 1, "0");
  const ss = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function km(value: number): string {
  return `${value.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} km`;
}

// Les dates du plan sont des jours calendaires ("2026-10-13") : on les lit en heure locale.
export function parseDay(day: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function dayLabel(
  day: string,
  opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" },
) {
  return parseDay(day).toLocaleDateString("fr-FR", opts);
}

export function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

/** "1:45:00", "45:00" ou "45" (minutes) → secondes ; null si illisible. */
export function parseTime(value: string): number | null {
  const parts = value.trim().split(":");
  if (parts.some((p) => !/^\d+$/.test(p)) || parts.length > 3) return null;
  const nums = parts.map(Number);
  if (nums.length === 1) return nums[0] * 60;
  if (nums.length === 2) return nums[0] * 60 + nums[1];
  return nums[0] * 3600 + nums[1] * 60 + nums[2];
}
