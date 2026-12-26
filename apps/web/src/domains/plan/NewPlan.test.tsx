// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { type GoalCheck, performanceApi } from "../performance";
import { planApi, type RacePlan } from "./api";
import { NewPlanPage } from "./NewPlan";

type Verdict = Extract<GoalCheck, { predicted_s: number }>;
const check = (over: Partial<Verdict> = {}): GoalCheck => ({
  verdict: "ambitious",
  predicted_s: 6600,
  reachable_s: 6400,
  gain: 0.03,
  error: 0.021,
  source: { activity_id: "a1", date: "2026-10-03", distance_m: 10000, duration_s: 2900 },
  ...over,
});

const field = (label: RegExp) => screen.getByLabelText<HTMLInputElement>(label);
const change = (label: RegExp, value: string) => fireEvent.change(field(label), { target: { value } });
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
/** Laisse passer la pause de saisie, puis les réponses de l'API. */
const settle = (ms = 400) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-26T10:00:00") });
  vi.spyOn(performanceApi, "checkGoal").mockResolvedValue(check());
  vi.spyOn(planApi, "createPlan").mockResolvedValue({ id: 7 } as RacePlan);
  render(
    <MemoryRouter initialEntries={["/plans/course"]}>
      <Routes>
        <Route path="/plans/course" element={<NewPlanPage />} />
        <Route path="/plans/:id" element={<p>Page du plan</p>} />
      </Routes>
    </MemoryRouter>,
  );
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test("génère le plan avec les choix, puis l'ouvre", async () => {
  expect(screen.getByRole("button", { name: "Semi" }).getAttribute("aria-pressed")).toBe("true");
  click("10 km");
  click("3");
  change(/^Temps visé/, "45:00");
  expect(screen.getByText(/allure course 4:30\/km/)).toBeTruthy();
  change(/^Date de la course/, "2027-04-04");
  click(/^Générer le plan/);
  await settle(0);
  expect(planApi.createPlan).toHaveBeenCalledWith({
    distance_km: 10,
    target_time_s: 2700,
    race_date: "2027-04-04",
    runs_per_week: 3,
  });
  expect(screen.getByText("Page du plan")).toBeTruthy();
});

test("temps illisible ou refus du serveur : l'erreur s'affiche", async () => {
  change(/^Date de la course/, "2027-04-04");
  change(/^Temps visé/, "vite");
  expect(screen.getByText("Format h:mm:ss ou mm:ss")).toBeTruthy();
  click(/^Générer le plan/);
  expect(screen.getByRole("alert").textContent).toMatch(/^Temps visé illisible/);
  expect(planApi.createPlan).not.toHaveBeenCalled();

  vi.mocked(planApi.createPlan).mockRejectedValue(new Error("Course trop proche"));
  change(/^Temps visé/, "1:50:00");
  click(/^Générer le plan/);
  await settle(0);
  expect(screen.getByRole("alert").textContent).toBe("Course trop proche");
});

test("objectif vérifié après une pause dans la saisie, ajustable d'un clic", async () => {
  await settle();
  expect(performanceApi.checkGoal).not.toHaveBeenCalled(); // pas encore de date
  change(/^Date de la course/, "2027-04-04");
  await settle(300);
  change(/^Temps visé/, "1:40:00");
  await settle(300);
  expect(performanceApi.checkGoal).not.toHaveBeenCalled();
  await settle(100);
  expect(vi.mocked(performanceApi.checkGoal).mock.calls).toEqual([[21.1, 6000, "2027-04-04"]]);
  expect(screen.getByText(/Objectif ambitieux.*1:50:00.*4 avril.*1:46:40/)).toBeTruthy();
  expect(screen.getByText(/d'après votre 10 km.*± 2.1 %.*~3 %/)).toBeTruthy();

  vi.mocked(performanceApi.checkGoal).mockResolvedValue(check({ verdict: "realistic", error: null }));
  click("Viser 1:46:40");
  expect(field(/^Temps visé/).value).toBe("1:46:40");
  expect(screen.queryByText(/Objectif ambitieux/)).toBeNull(); // plus valable dès la modification
  await settle();
  expect(screen.getByText(/Objectif réaliste/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: /^Viser/ })).toBeNull();
});

test.each([
  [check({ verdict: "conservative" }), /Objectif prudent/],
  [{ verdict: null, scanning: true } as GoalCheck, /Analyse de vos courses en cours/],
])("autres avis sur l'objectif (%#)", async (result, text) => {
  vi.mocked(performanceApi.checkGoal).mockResolvedValue(result);
  change(/^Date de la course/, "2027-04-04");
  await settle();
  expect(screen.getByText(text)).toBeTruthy();
});
