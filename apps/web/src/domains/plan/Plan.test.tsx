// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Toaster } from "../../shared/toast";
import { type BlockPlan, type BlockSession, planApi, type RacePlan, type Session } from "./api";
import { PlanPage } from "./Plan";

const session = (over: Partial<Session> = {}): Session => ({
  date: "2026-12-26",
  kind: "easy",
  distance_km: 8,
  pace_s_per_km: 360,
  reps: null,
  rep_m: null,
  recovery_s: null,
  ...over,
});
const race = (over: Partial<RacePlan> = {}): RacePlan => ({
  id: 1,
  created_at: "2026-12-01",
  narrating: false,
  narrate_error: null,
  mode: "race",
  goal: { mode: "race", distance_km: 21.1, target_time_s: 6300, race_date: "2027-01-10", runs_per_week: 3 },
  current_weekly_km: 30,
  paces: { race: 299, tempo: 290, intervals: 270, easy: 360 },
  warnings: ["Objectif ambitieux"],
  weeks: [
    {
      index: 0,
      start: "2026-12-14",
      phase: "base",
      volume_km: 30,
      deload: true,
      sessions: [session()],
      text: null,
    },
    {
      index: 1,
      start: "2026-12-21",
      phase: "build",
      volume_km: 34,
      deload: false,
      text: "Restez **facile**.",
      sessions: [
        session({ date: "2026-12-22", kind: "intervals", reps: 6, rep_m: 400, recovery_s: 90 }),
        session({ date: "2026-12-24", kind: "tempo", reps: 3, rep_m: 2000 }),
        session(),
      ],
    },
    { index: 2, start: "2026-12-28", phase: "race", volume_km: 25, deload: false, sessions: [], text: null },
  ],
  ...over,
});

const blockSession = (over: Partial<BlockSession> = {}): BlockSession => ({
  date: "2026-12-26",
  sport: "run",
  kind: "easy",
  duration_min: 45,
  hard: false,
  distance_km: null,
  pace_s_per_km: null,
  pace_s_per_100m: null,
  hr_low: null,
  hr_high: null,
  reps: null,
  rep_m: null,
  rep_s: null,
  recovery_s: null,
  focus: null,
  ...over,
});
const block = (over: Partial<BlockPlan> = {}): BlockPlan => ({
  id: 2,
  created_at: "2026-12-20",
  narrating: false,
  narrate_error: null,
  mode: "multisport",
  goal: {
    mode: "multisport",
    block: 3,
    start: "2026-12-21",
    focus: { run: "vitesse", swim: "technique", bike: "endurance", gym: "force" },
    sessions_per_week: 6,
  },
  number: 3,
  sessions_per_sport: { run: 2, swim: 2, bike: 1, gym: 1 },
  baseline_minutes: {},
  references: {
    run_paces: { easy: 360, long: 370, tempo: 290, intervals: 270 },
    run_paces_source: "fc",
    swim_pace_s_per_100m: 125,
    swim_pace_source: "defaut",
    hr_zones: { endurance: [120, 140], tempo: [140, 155], seuil: [155, 170] },
  },
  warnings: [],
  weeks: [
    {
      index: 0,
      start: "2026-12-21",
      deload: false,
      minutes: 240,
      minutes_by_sport: {},
      text: null,
      sessions: [
        blockSession({
          kind: "intervals",
          hard: true,
          reps: 5,
          rep_m: 1000,
          recovery_s: 120,
          pace_s_per_km: 270,
        }),
        blockSession({
          sport: "swim",
          kind: "technique",
          reps: 8,
          rep_m: 50,
          distance_km: 1.5,
          pace_s_per_100m: 125,
        }),
        blockSession({
          sport: "bike",
          kind: "tempo",
          reps: 3,
          rep_s: 480,
          recovery_s: 45,
          hr_low: 140,
          hr_high: 155,
        }),
        blockSession({ date: "2026-12-27", sport: "gym", kind: "strength", focus: "core" }),
      ],
    },
    {
      index: 1,
      start: "2026-12-28",
      deload: true,
      minutes: 150,
      minutes_by_sport: {},
      sessions: [],
      text: null,
    },
  ],
  ...over,
});

const summaries = [block(), race()].map(({ id, created_at, goal }) => ({ id, created_at, goal }));

function show(path = "/") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<PlanPage />} />
        <Route path="/plans/:planId" element={<PlanPage />} />
      </Routes>
      <Toaster />
    </MemoryRouter>,
  );
}

const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>("button", { name });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-26T10:00:00") });
  vi.spyOn(planApi, "plans").mockResolvedValue(summaries);
  vi.spyOn(planApi, "plan").mockImplementation(async (id) => (id === 1 ? race() : block()));
  vi.spyOn(planApi, "narrate").mockResolvedValue({ status: "started" });
  vi.spyOn(planApi, "deletePlan").mockResolvedValue(undefined);
  vi.spyOn(planApi, "createBlock").mockResolvedValue(block({ id: 1 }));
  vi.spyOn(window, "confirm").mockReturnValue(true);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test("sans plan : invite à en créer un", async () => {
  vi.mocked(planApi.plans).mockResolvedValue([]);
  show();
  expect(await screen.findByText("Pas encore de plan")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Créer mon plan" }).getAttribute("href")).toBe("/plans/nouveau");
  expect(planApi.plan).not.toHaveBeenCalled();
});

test.each(["plans", "plan"] as const)("erreur de chargement (%s)", async (call) => {
  vi.mocked(planApi[call]).mockRejectedValue(new Error("Serveur injoignable"));
  show();
  expect((await screen.findByRole("alert")).textContent).toBe("Serveur injoignable");
});

test("plan de course : objectif, allures, semaine en cours ouverte", async () => {
  show("/plans/1");
  expect(await screen.findByRole("heading", { level: 1, name: "Semi-marathon en 1h45" })).toBeTruthy();
  expect(screen.getByText(/dans 1 semaine$/)).toBeTruthy();
  expect(screen.getByText("Objectif ambitieux")).toBeTruthy();
  expect(screen.getByText(/Base · décharge/)).toBeTruthy();
  const open = screen.getAllByRole("button", { expanded: true });
  expect(open.map((b) => b.textContent)).toEqual([expect.stringContaining("Semaine 2/3en cours")]);
  expect(screen.getByText("6 × 400 m, récup 90 s")).toBeTruthy();
  expect(screen.getByText("3 × 2 km")).toBeTruthy();
  expect(screen.getByText("Aujourd'hui")).toBeTruthy();
  expect(screen.getByText("facile").tagName).toBe("STRONG");
  await userEvent.click(open[0]);
  expect(screen.queryByText("3 × 2 km")).toBeNull();
  await userEvent.click(open[0]);
});

test("bloc multisport : sports, repères et détail des séances", async () => {
  show();
  expect(await screen.findByText("Bloc 3 · 2 semaines")).toBeTruthy();
  expect(planApi.plan).toHaveBeenCalledWith(2); // le plus récent
  expect(screen.getByText("120–140 bpm")).toBeTruthy();
  expect(screen.getByText(/d'après vos sorties et votre fréquence cardiaque/)).toBeTruthy();
  expect(
    screen.getByText("5\u00a0×\u00a01\u00a0km, récup 2\u00a0min", { normalizer: (s) => s }),
  ).toBeTruthy();
  expect(screen.getByText("8\u00a0×\u00a050\u00a0m éducatifs", { normalizer: (s) => s })).toBeTruthy();
  expect(
    screen.getByText("3\u00a0×\u00a08\u00a0min, récup 45\u00a0s", { normalizer: (s) => s }),
  ).toBeTruthy();
  expect(screen.getByText("gainage et mobilité")).toBeTruthy();
  expect(screen.getByText("140–155 bpm")).toBeTruthy();
  expect(screen.getAllByText("intense")).toHaveLength(1);
});

test("changer de plan", async () => {
  show();
  await screen.findByText("Bloc 3 · 2 semaines");
  await userEvent.selectOptions(screen.getByLabelText("Choisir un plan"), "1");
  expect(await screen.findByText(/^Semi-marathon en/)).toBeTruthy();
});

test("rédaction : lancée, suivie toutes les 10 s, puis terminée", async () => {
  vi.useFakeTimers({ now: new Date("2026-12-26T10:00:00") });
  show("/plans/1");
  await act(() => vi.advanceTimersByTimeAsync(0));
  expect(screen.getByText(/^1 semaine rédigée par le LLM local/)).toBeTruthy();
  vi.mocked(planApi.plan).mockResolvedValue(race({ narrating: true }));
  fireEvent.click(button(/Réécrire/));
  await act(() => vi.advanceTimersByTimeAsync(0));
  expect(planApi.narrate).toHaveBeenCalledWith(1);
  expect(screen.getByText(/rédige les séances \(1\/3 semaines\)/)).toBeTruthy();
  expect(button(/Supprimer ce plan/).disabled).toBe(true);

  vi.mocked(planApi.plan).mockResolvedValue(race({ narrate_error: "LLM arrêté" }));
  await act(() => vi.advanceTimersByTimeAsync(10_000));
  expect(screen.getByRole("alert").textContent).toBe("LLM arrêté");
  const calls = vi.mocked(planApi.plan).mock.calls.length;
  await act(() => vi.advanceTimersByTimeAsync(60_000));
  expect(planApi.plan).toHaveBeenCalledTimes(calls); // plus de suivi une fois terminé
});

test("rédaction refusée : toast d'erreur, le plan reste affiché", async () => {
  vi.mocked(planApi.narrate).mockRejectedValue(new Error("LLM non configuré"));
  show("/plans/1");
  await screen.findByText("Le mot du coach");
  await userEvent.click(button(/Réécrire/));
  expect(await screen.findByText("LLM non configuré")).toBeTruthy();
  expect(screen.getByText("Le mot du coach")).toBeTruthy();
});

test("supprimer : demande confirmation, puis affiche le plan restant", async () => {
  vi.mocked(window.confirm).mockReturnValueOnce(false);
  show("/plans/2");
  await screen.findByText("Bloc 3 · 2 semaines");
  await userEvent.click(button("Supprimer ce plan"));
  expect(planApi.deletePlan).not.toHaveBeenCalled();
  expect(window.confirm).toHaveBeenCalledWith(expect.stringMatching(/« Bloc 3 · dès le .*21 déc. 2026 »/));

  vi.mocked(planApi.plans).mockResolvedValue(summaries.filter((p) => p.id !== 2));
  await userEvent.click(button("Supprimer ce plan"));
  expect(planApi.deletePlan).toHaveBeenCalledWith(2);
  expect(await screen.findByText(/^Semi-marathon en/)).toBeTruthy();
  expect(screen.queryByLabelText("Choisir un plan")).toBeNull(); // un seul plan : pas de choix
});

test("suppression refusée : toast d'erreur", async () => {
  vi.mocked(planApi.deletePlan).mockRejectedValue(new Error("Refusé"));
  show("/plans/2");
  await screen.findByText("Bloc 3 · 2 semaines");
  await userEvent.click(button("Supprimer ce plan"));
  expect(await screen.findByText("Refusé")).toBeTruthy();
  expect(screen.getByText("Bloc 3 · 2 semaines")).toBeTruthy();
});

test("bloc suivant : mêmes choix, puis ouvre le nouveau plan", async () => {
  show();
  await screen.findByText("Bloc 3 · 2 semaines");
  vi.mocked(planApi.createBlock).mockRejectedValueOnce(new Error("Trop tôt"));
  await userEvent.click(button(/Recalculer dès lundi/));
  expect(await screen.findByText("Trop tôt")).toBeTruthy();
  await userEvent.click(button(/Recalculer dès lundi/));
  expect(planApi.createBlock).toHaveBeenLastCalledWith({ focus: block().goal.focus, sessions_per_week: 6 });
  expect(await screen.findByText(/^Semi-marathon en/)).toBeTruthy();
});

test("bloc suivant : la liste contient le nouveau bloc et le montre comme choisi", async () => {
  const next = block({ id: 3, goal: { ...block().goal, block: 4, start: "2026-12-28" }, number: 4 });
  vi.mocked(planApi.createBlock).mockImplementation(async () => {
    vi.mocked(planApi.plans).mockResolvedValue([next, ...summaries]);
    vi.mocked(planApi.plan).mockResolvedValue(next);
    return next;
  });
  show();
  await screen.findByText("Bloc 3 · 2 semaines");
  await userEvent.click(button(/Recalculer dès lundi/));
  await screen.findByText("Bloc 4 · 2 semaines");
  const picker = screen.getByLabelText<HTMLSelectElement>("Choisir un plan");
  await waitFor(() => expect(picker.options).toHaveLength(3));
  expect(picker.selectedOptions[0].textContent).toMatch(/^Bloc 4/);
});
