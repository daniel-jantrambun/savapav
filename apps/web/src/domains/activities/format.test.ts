import { describe, expect, test } from "vitest";
import { activityLabel, speedLabel } from "./format";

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

describe("speedLabel", () => {
  test("course en min/km, vélo en km/h, natation en /100 m", () => {
    expect(speedLabel("run", 1000 / 300)).toBe("5:00/km");
    expect(speedLabel("bike", 10)).toBe("36 km/h");
    expect(speedLabel("bike", 8.4)).toBe("30,2 km/h");
    expect(speedLabel("swim", 1)).toBe("1:40/100 m");
  });
});
