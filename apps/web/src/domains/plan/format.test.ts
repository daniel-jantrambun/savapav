import { describe, expect, test } from "vitest";
import { distanceLabel } from "./format";

describe("distanceLabel", () => {
  test("marathon et semi reconnus malgré l'arrondi", () => {
    expect(distanceLabel(42.195)).toBe("Marathon");
    expect(distanceLabel(42.2)).toBe("Marathon");
    expect(distanceLabel(21.0975)).toBe("Semi-marathon");
    expect(distanceLabel(10)).toBe("10 km");
  });
});
