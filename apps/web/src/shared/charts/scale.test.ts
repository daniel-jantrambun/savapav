import { describe, expect, test } from "vitest";
import { niceTicks, robustDomain } from "./scale";

describe("niceTicks", () => {
  test("graduations rondes qui couvrent tout l'intervalle", () => {
    expect(niceTicks(0, 100)).toEqual([0, 25, 50, 75, 100]);
    expect(niceTicks(3, 17)).toEqual([0, 5, 10, 15, 20]);
  });

  test("pas imposés : le premier assez grand, sinon le dernier", () => {
    expect(niceTicks(290, 350, 4, [5, 15, 30, 60])).toEqual([285, 300, 315, 330, 345, 360]);
    expect(niceTicks(0, 400, 4, [50])).toHaveLength(9);
  });

  test("valeur unique : un intervalle quand même", () => {
    const ticks = niceTicks(5, 5);
    expect(ticks[0]).toBe(5);
    expect(ticks.at(-1)).toBe(6);
  });
});

describe("robustDomain", () => {
  test("un pic isolé n'écrase pas l'échelle", () => {
    const values = [...Array.from({ length: 99 }, (_, i) => i), 10_000];
    expect(robustDomain(values)).toEqual([2, 97]);
  });

  test("ignore les trous ; null sans aucune valeur", () => {
    expect(robustDomain([null, 4, Number.NaN, 2], 0, 1)).toEqual([2, 4]);
    expect(robustDomain([null])).toBeNull();
  });
});
