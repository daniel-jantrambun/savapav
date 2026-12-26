// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { type Analysis, type BlockPlan, planApi, type SportProfile } from "./api";
import { NewBlockPage } from "./NewBlock";

const profile = (over: Partial<SportProfile> = {}): SportProfile => ({
  sessions: 16,
  sessions_per_week: 2,
  recent_sessions_per_week: 2.6,
  minutes_per_week: 95,
  km_per_week: 18,
  baseline_minutes: 90,
  longest_minutes: 70,
  trend: "hausse",
  last_date: "2026-12-20",
  ...over,
});
const analysis = (over: Partial<Analysis> = {}): Analysis => ({
  weeks: 8,
  sports: { run: profile(), swim: profile({ trend: "baisse" }) },
  others: [],
  references: {} as Analysis["references"], // inutilisées par cette page
  ...over,
});

async function show() {
  render(
    <MemoryRouter initialEntries={["/plans/nouveau"]}>
      <Routes>
        <Route path="/plans/nouveau" element={<NewBlockPage />} />
        <Route path="/plans/:id" element={<p>Page du plan</p>} />
      </Routes>
    </MemoryRouter>,
  );
  await screen.findByText("Que voulez-vous améliorer ?");
}

const sport = (name: RegExp) => within(screen.getByRole("group", { name }));
const button = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name });
const sessions = () => sport(/Séances par semaine/).getByText(/^\d+$/).textContent;
const submit = () => userEvent.click(screen.getByRole("button", { name: /Générer mon bloc/ }));

beforeEach(() => {
  vi.spyOn(planApi, "analysis").mockResolvedValue(analysis());
  vi.spyOn(planApi, "createBlock").mockResolvedValue({ id: 12 } as BlockPlan);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

test("par défaut : les sports pratiqués sont maintenus, au nombre de séances actuel", async () => {
  await show();
  expect(
    sport(/Course/)
      .getByText("Maintenir")
      .getAttribute("aria-pressed"),
  ).toBe("true");
  expect(sport(/Vélo/).getByText("Pas au programme").getAttribute("aria-pressed")).toBe("true");
  expect(sessions()).toBe("5");
  expect(screen.getByText(/Actuellement ~5 par semaine/)).toBeTruthy();
  // Les sports pratiqués d'abord.
  const names = screen.getAllByRole("group").map((g) => g.querySelector("legend")?.textContent);
  expect(names.slice(0, 4)).toEqual(["🏃 Course", "🏊 Natation", "🚴 Vélo", "🏋️ Salle"]);
});

test("générer le bloc : envoie les choix, puis ouvre le plan", async () => {
  await show();
  await userEvent.click(sport(/Course/).getByText("Vitesse"));
  expect(sport(/Course/).getByText(/une séance intense par semaine/)).toBeTruthy();
  await userEvent.click(sport(/Natation/).getByText("Pas au programme"));
  await userEvent.click(button("Une séance de moins"));
  await submit();
  expect(planApi.createBlock).toHaveBeenCalledWith({ focus: { run: "vitesse" }, sessions_per_week: 4 });
  expect(await screen.findByText("Page du plan")).toBeTruthy();
});

test("séances : au moins une par sport choisi, 12 au plus", async () => {
  await show();
  for (let i = 0; i < 3; i++) await userEvent.click(button("Une séance de moins"));
  expect(sessions()).toBe("2");
  expect(button("Une séance de moins").disabled).toBe(true);

  await userEvent.click(sport(/Vélo/).getByText("Endurance"));
  expect(sessions()).toBe("3"); // un sport de plus

  for (let i = 0; i < 9; i++) await userEvent.click(button("Une séance de plus"));
  expect(sessions()).toBe("12");
  expect(button("Une séance de plus").disabled).toBe(true);
});

test("aucun sport choisi : pas de bloc à générer", async () => {
  await show();
  await userEvent.click(sport(/Course/).getByText("Pas au programme"));
  await userEvent.click(sport(/Natation/).getByText("Pas au programme"));
  expect(screen.getByRole<HTMLButtonElement>("button", { name: /Générer mon bloc/ }).disabled).toBe(true);
});

test("sans activité récente : invite à importer, 3 séances par défaut", async () => {
  vi.mocked(planApi.analysis).mockResolvedValue(analysis({ sports: {} }));
  await show();
  expect(screen.getByRole("link", { name: "Importez vos activités" }).getAttribute("href")).toBe(
    "/activites",
  );
  expect(sessions()).toBe("3");
  expect(screen.queryByText(/Actuellement/)).toBeNull();
});

test("autres sports : cités, sans séances planifiées", async () => {
  const others = [
    { sport: "hiking", sessions: 2, minutes: 150 },
    { sport: "curling", sessions: 1, minutes: 45 },
  ];
  vi.mocked(planApi.analysis).mockResolvedValue(analysis({ others }));
  await show();
  expect(screen.getByText(/Aussi : Randonnée \(2×, 2h30\), curling \(1×, 45 min\)/)).toBeTruthy();
});

test("génération impossible : l'erreur s'affiche dans le formulaire, qui reste utilisable", async () => {
  vi.mocked(planApi.createBlock).mockRejectedValueOnce(new Error("Charge trop élevée"));
  await show();
  await submit();
  expect((await screen.findByRole("alert")).textContent).toBe("Charge trop élevée");
  await submit();
  expect(await screen.findByText("Page du plan")).toBeTruthy();
});

test("analyse impossible : l'erreur remplace la page", async () => {
  vi.mocked(planApi.analysis).mockRejectedValue(new Error("Serveur injoignable"));
  render(
    <MemoryRouter>
      <NewBlockPage />
    </MemoryRouter>,
  );
  expect((await screen.findByRole("alert")).textContent).toBe("Serveur injoignable");
  expect(screen.queryByText("Que voulez-vous améliorer ?")).toBeNull();
});
