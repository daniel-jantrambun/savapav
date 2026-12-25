import { afterEach, describe, expect, test, vi } from "vitest";
import {
  activityLabel,
  dayLabel,
  distanceLabel,
  duration,
  km,
  minutes,
  pace,
  parseDay,
  parseTime,
  raceTime,
  speedLabel,
  swimPace,
  todayIso,
} from "./format";

describe("activityLabel", () => {
  test("le sous-sport l'emporte", () => {
    expect(activityLabel({ sport: "running", sub_sport: "treadmill", category: "run" })).toBe("Tapis");
    expect(activityLabel({ sport: "cycling", sub_sport: "indoor_cycling", category: "bike" })).toBe(
      "Home trainer",
    );
    expect(activityLabel({ sport: "training", sub_sport: "yoga", category: "other" })).toBe("Yoga");
  });

  test("libellé de la catégorie, ou du sport FIT brut pour « Autre »", () => {
    expect(activityLabel({ sport: "running", sub_sport: null, category: "run" })).toBe("Course");
    expect(activityLabel({ sport: "hiking", sub_sport: null, category: "other" })).toBe("Randonnée");
    expect(activityLabel({ sport: "kitesurfing", sub_sport: null, category: "other" })).toBe("kitesurfing");
  });
});

describe("allures et vitesses", () => {
  test("course en min/km, vélo en km/h, natation en /100 m", () => {
    expect(speedLabel("run", 1000 / 300)).toBe("5:00/km");
    expect(speedLabel("bike", 10)).toBe("36 km/h");
    expect(speedLabel("bike", 8.4)).toBe("30,2 km/h");
    expect(speedLabel("swim", 1)).toBe("1:40/100 m");
  });

  test("arrondi à la seconde, sans « :60 »", () => {
    expect(pace(299.6)).toBe("5:00/km");
    expect(pace(359.4)).toBe("5:59/km");
    expect(swimPace(119.5)).toBe("2:00/100 m");
  });
});

describe("durées", () => {
  test("minutes : « 45 min » puis « 1h05 »", () => {
    expect(minutes(45)).toBe("45 min");
    expect(minutes(65)).toBe("1h05");
  });

  test("minutes : l'arrondi ne donne jamais « 60 »", () => {
    expect(minutes(59.6)).toBe("1h00");
    expect(minutes(119.6)).toBe("2h00");
  });

  test("duration : m:ss sous l'heure, puis 1h05", () => {
    expect(duration(754)).toBe("12:34");
    expect(duration(3900)).toBe("1h05");
    expect(duration(3599.6)).toBe("1h00");
  });

  test("raceTime garde les secondes", () => {
    expect(raceTime(1414)).toBe("23:34");
    expect(raceTime(6504)).toBe("1:48:24");
    expect(raceTime(3605)).toBe("1:00:05");
  });
});

describe("parseTime", () => {
  test("h:mm:ss, mm:ss ou minutes seules", () => {
    expect(parseTime("1:45:00")).toBe(6300);
    expect(parseTime("45:30")).toBe(2730);
    expect(parseTime(" 45 ")).toBe(2700);
  });

  test("null si illisible", () => {
    expect(parseTime("")).toBeNull();
    expect(parseTime("1h45")).toBeNull();
    expect(parseTime("1:2:3:4")).toBeNull();
    expect(parseTime("-5")).toBeNull();
  });
});

describe("distances", () => {
  test("km au format français", () => {
    expect(km(10)).toBe("10 km");
    expect(km(12.34)).toBe("12,3 km");
  });

  test("marathon et semi reconnus malgré l'arrondi", () => {
    expect(distanceLabel(42.195)).toBe("Marathon");
    expect(distanceLabel(42.2)).toBe("Marathon");
    expect(distanceLabel(21.0975)).toBe("Semi-marathon");
    expect(distanceLabel(10)).toBe("10 km");
  });
});

describe("dates du plan", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test("parseDay lit un jour calendaire en heure locale (pas de décalage UTC)", () => {
    const d = parseDay("2026-10-13");
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2026, 9, 13, 0]);
  });

  test("dayLabel en français", () => {
    expect(dayLabel("2026-10-13")).toBe("mar. 13 oct.");
  });

  test("todayIso donne le jour local, même tard le soir", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 5, 23, 30));
    expect(todayIso()).toBe("2026-01-05");
  });
});
