// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { type ComponentProps, useState } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { BarChart, DotChart, LineChart } from ".";

beforeEach(() => {
  // Largeur par défaut des graphes (600 px) : jsdom ne calcule pas la mise en page.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const chart = () => screen.getByRole("img");
const columns = () => [...chart().querySelectorAll("rect")];

type LineProps = Partial<ComponentProps<typeof LineChart>>;
function Line(props: LineProps) {
  const [hover, setHover] = useState<number | null>(null);
  return (
    <LineChart
      label="Allure"
      x={[0, 10, 20, 30]}
      y={[1, 2, 3, 4]}
      formatX={(v) => `x${v}`}
      formatY={(v) => `y${v}`}
      hover={hover}
      onHover={setHover}
      {...props}
    />
  );
}
const lineHeights = () =>
  (chart().querySelector("polyline")?.getAttribute("points") ?? "")
    .split(" ")
    .map((p) => Number(p.split(",")[1]));

test("courbe : un tracé par portion continue, sans traverser les trous", () => {
  render(<Line y={[1, 2, null, 4]} />);
  const points = [...chart().querySelectorAll("polyline")].map((l) => l.getAttribute("points")?.split(" "));
  expect(points.map((p) => p?.length)).toEqual([2, 1]);
});

test("courbe : les grandes valeurs en haut, ou en bas si l'axe est inversé", () => {
  render(<Line />);
  expect(lineHeights()[0]).toBeGreaterThan(lineHeights()[3]);
  cleanup();
  render(<Line invert />);
  expect(lineHeights()[0]).toBeLessThan(lineHeights()[3]);
});

test("courbe : une valeur hors échelle reste dans le cadre", () => {
  render(<Line y={[1, 2, 3, 500]} yDomain={[1, 3]} />);
  expect(Math.min(...lineHeights())).toBe(10);
});

test("courbe : le survol montre le point le plus proche, puis s'efface", () => {
  render(<Line y={[1, 2, null, 4]} />);
  const [area] = columns();
  area.getBoundingClientRect = () => ({ left: 100, width: 300 }) as DOMRect;
  fireEvent.pointerMove(area, { clientX: 210 });
  expect(document.querySelector(".absolute")?.textContent).toBe("x10y2");
  fireEvent.pointerMove(area, { clientX: 290 }); // trou dans les données
  expect(document.querySelector(".absolute")?.textContent).toBe("x20—");
  fireEvent.pointerLeave(area);
  expect(document.querySelector(".absolute")).toBeNull();
});

const columnProps = { label: "Volume", formatY: String, tooltip: (i: number) => `colonne ${i}` };

test("barres : rien pour une valeur nulle ou absente, mais la colonne se survole", () => {
  render(<BarChart {...columnProps} values={[5, 0, null, 8]} labels={["a", "b", "c", "d"]} />);
  expect(chart().querySelectorAll("path")).toHaveLength(2);
  fireEvent.pointerEnter(columns()[2]);
  expect(screen.getByText("colonne 2")).toBeTruthy();
  fireEvent.pointerLeave(columns()[2]);
  expect(screen.queryByText("colonne 2")).toBeNull();
});

test("points : une colonne sans donnée n'a ni point ni infobulle", () => {
  render(<DotChart {...columnProps} values={[5, null, 8]} labels={["a", "b", "c"]} />);
  expect(chart().querySelectorAll("circle")).toHaveLength(2);
  fireEvent.pointerEnter(columns()[1]);
  expect(screen.queryByText("colonne 1")).toBeNull();
  fireEvent.pointerEnter(columns()[2]);
  expect(screen.getByText("colonne 2")).toBeTruthy();
});

test.each([
  ["barres", BarChart],
  ["points", DotChart],
])("%s : étiquettes éclaircies quand les colonnes sont nombreuses", (_, Chart) => {
  const labels = Array.from({ length: 52 }, (_, i) => `s${i}`);
  render(<Chart {...columnProps} values={labels.map((_, i) => i + 1)} labels={labels} />);
  const shown = labels.filter((l) => screen.queryByText(l));
  expect(shown.slice(0, 3)).toEqual(["s0", "s5", "s10"]);
});
