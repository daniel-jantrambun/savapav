// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Toaster, toast } from "../../shared/toast";
import { type Performance, performanceApi } from "./api";
import { PerformanceCard } from "./Performance";

type Ready = Extract<Performance, { status: "ready" }>;
const best = { activity_id: "a/1", date: "2026-10-03", duration_s: 2700 };
const ready = (over: Partial<Ready> = {}): Ready => ({
  status: "ready",
  scan_error: null,
  method: "baseline",
  xgboost_available: true,
  evaluation: { targets: 12, tested: 0, baseline_error: null, xgboost_error: null },
  error: 0.021,
  predictions: [
    { distance_m: 5000, time_s: 1300, source: { ...best, distance_m: 10000 } },
    { distance_m: 10000, time_s: 2710, source: { ...best, distance_m: 10000 } },
  ],
  curve: [
    { day: "2025-11-01", time_s: 2900 },
    { day: "2025-12-01", time_s: null },
    { day: "2026-01-01", time_s: 2800 },
    { day: "2026-12-01", time_s: 2710 },
  ],
  records: [
    { distance_m: 10000, all_time: best, last_year: best },
    { distance_m: 42195, all_time: { ...best, duration_s: 13000 }, last_year: null },
  ],
  ...over,
});
const scanning: Performance = {
  status: "scanning",
  scan: { total: 40, done: 3, running: true, error: null },
};

async function show(data: Performance) {
  vi.mocked(performanceApi.performance).mockResolvedValue(data);
  render(
    <MemoryRouter>
      <PerformanceCard />
      <Toaster />
    </MemoryRouter>,
  );
  await settle();
}
const settle = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-26T10:00:00") });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.spyOn(performanceApi, "performance");
});
afterEach(() => {
  act(toast.clear);
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("temps estimés, source, courbe et records", async () => {
  await show(ready());
  expect(screen.getByText("45:10")).toBeTruthy();
  const source = screen.getByRole("link", { name: /^10 km du 3 oct. 2026/ });
  expect(source.getAttribute("href")).toBe("/activites/a%2F1");
  expect(screen.getByText(/marge d'erreur mesurée ± 2,1/)).toBeTruthy();
  expect(screen.getByRole("img").querySelectorAll("polyline")).toHaveLength(2); // sans traverser le trou
  expect(screen.getAllByRole("row").map((r) => r.textContent)).toEqual([
    "DistanceRecord12 derniers mois",
    "10 km45:00oct. 2645:00oct. 26",
    "Marathon3:36:40oct. 26—",
  ]);
});

test("sans estimation, ou sans aucune course", async () => {
  await show(ready({ predictions: [], curve: [], scan_error: "Analyse interrompue" }));
  expect(screen.getByText(/^Aucun effort de 5 km ou plus/)).toBeTruthy();
  expect(screen.getByRole("alert").textContent).toBe("Analyse interrompue");
  expect(screen.queryByRole("img")).toBeNull();
  cleanup();
  await show(ready({ records: [] }));
  expect(screen.getByText(/^Aucune course avec GPS/)).toBeTruthy();
});

const tested = { targets: 80, tested: 30, baseline_error: 0.03, xgboost_error: 0.02 };
test.each([
  [ready({ method: "xgboost", evaluation: tested }), /^Méthode : XGBoost.*2,0.*3,0.*30 efforts/],
  [ready({ evaluation: tested }), /pas assez mieux pour être retenu/],
  [ready(), /pas encore assez d'efforts à fond \(12\)/],
  [ready({ xgboost_available: false }), /pas disponible sur ce serveur/],
])("méthode retenue (%#)", async (data, text) => {
  await show(data);
  expect(screen.getByText(text)).toBeTruthy();
});

test("analyse en cours : suivie toutes les 3 s, puis relancée à la demande", async () => {
  await show(scanning);
  expect(screen.getByText(/3 \/ 40…/)).toBeTruthy();
  vi.mocked(performanceApi.performance).mockResolvedValue(ready());
  await settle(3000);
  expect(screen.getByText("45:10")).toBeTruthy();
  await settle(9000);
  expect(performanceApi.performance).toHaveBeenCalledTimes(2); // plus de suivi

  const rescan = vi
    .spyOn(performanceApi, "rescanPerformance")
    .mockRejectedValueOnce(new Error("Déjà en cours"));
  fireEvent.click(screen.getByRole("button", { name: "Recalculer les records" }));
  await settle();
  expect(screen.getByText("Déjà en cours")).toBeTruthy();
  rescan.mockResolvedValue(scanning);
  fireEvent.click(screen.getByRole("button", { name: "Recalculer les records" }));
  await settle();
  expect(screen.getByText(/3 \/ 40…/)).toBeTruthy();
});

test("chargement impossible", async () => {
  vi.mocked(performanceApi.performance).mockRejectedValue(new Error("Serveur injoignable"));
  render(<PerformanceCard />);
  await settle();
  expect(screen.getByRole("alert").textContent).toBe("Serveur injoignable");
});
