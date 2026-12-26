// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { LoadPoint } from "./api";
import { LoadChart } from "./LoadChart";

const day = (i: number) => new Date(Date.UTC(2026, 10, 20 + i)).toISOString().slice(0, 10);
const data = (count: number, gap = 20): LoadPoint[] =>
  Array.from({ length: count }, (_, i) => ({
    day: day(i),
    load: i * 2,
    ctl: 40 + i,
    atl: 40 + i + gap,
    tsb: -gap,
  }));

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const chart = () => screen.getByRole("img");
const texts = () => [...chart().querySelectorAll("text")].map((t) => t.textContent);
const tooltip = () => document.querySelector(".absolute");

test("deux courbes, graduations, mois et valeurs du jour", () => {
  render(<LoadChart data={data(20)} />);
  expect(chart().getAttribute("aria-label")).toMatch(/^Forme 59, fatigue 79 au /);
  expect(chart().querySelectorAll("polyline")).toHaveLength(2);
  expect(texts()).toEqual(["0", "20", "40", "60", "80", "déc.", "Forme 59", "Fatigue 79"]);
  expect(screen.getAllByRole("row")).toHaveLength(15); // 14 derniers jours, et l'en-tête
});

test.each([1, -1])("les étiquettes proches sont écartées (fatigue %s)", (gap) => {
  render(<LoadChart data={data(5, gap)} />);
  const [form, fatigue] = [...chart().querySelectorAll("text")]
    .filter((t) => /Forme|Fatigue/.test(t.textContent ?? ""))
    .map((t) => Number(t.getAttribute("y")));
  expect(form - fatigue).toBeCloseTo(14 * gap); // la plus haute reste au-dessus
});

test("le survol montre le jour le plus proche, puis s'efface", () => {
  render(<LoadChart data={data(5)} />);
  const area = chart().querySelector("rect") as SVGRectElement;
  area.getBoundingClientRect = () => ({ left: 100, width: 400 }) as DOMRect;
  fireEvent.pointerMove(area, { clientX: 290 });
  expect(tooltip()?.textContent).toContain("Forme42.0Fatigue62.0Charge du jour 4");
  expect(chart().querySelectorAll("circle")).toHaveLength(2);
  fireEvent.pointerMove(area, { clientX: 900 });
  expect(tooltip()?.textContent).toContain("Forme44.0");
  fireEvent.pointerLeave(area);
  expect(tooltip()).toBeNull();
});

test("des données plus courtes pendant le survol ne cassent pas le graphe", () => {
  const { rerender } = render(<LoadChart data={data(5)} />);
  const area = chart().querySelector("rect") as SVGRectElement;
  area.getBoundingClientRect = () => ({ left: 0, width: 400 }) as DOMRect;
  fireEvent.pointerMove(area, { clientX: 400 });
  rerender(<LoadChart data={data(2)} />);
  expect(tooltip()).toBeNull();
});

test("un seul jour", () => {
  render(<LoadChart data={data(1)} />);
  expect(chart().querySelector("polyline")?.getAttribute("points")).not.toContain("NaN");
});
