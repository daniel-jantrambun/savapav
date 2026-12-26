// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { activitiesApi, type CategoryStats, type Stats, type WeekStat } from "./api";
import { GraphsPage } from "./Graphs";

const week = (start: string, over: Partial<WeekStat> = {}): WeekStat => ({
  start,
  sessions: 2,
  minutes: 90,
  km: 15,
  speed_m_s: 3,
  avg_hr: 150,
  ...over,
});
const category = (over: Partial<WeekStat> = {}, bucket: "week" | "month" = "week"): CategoryStats => ({
  bucket,
  weeks: [week("2026-12-07", over), week("2026-12-14", { ...over, sessions: 1 })],
  total: { sessions: 3, minutes: 180, km: 30, speed_m_s: 3, avg_hr: 150, ...over },
});
const stats = (categories: Stats["categories"]): Stats => ({ weeks: 26, categories });

function Search() {
  return <output data-testid="url">{useLocation().search}</output>;
}

async function show(search = "") {
  render(
    <MemoryRouter initialEntries={[`/graphes${search}`]}>
      <GraphsPage />
      <Search />
    </MemoryRouter>,
  );
  await screen.findByText("Type d'activité");
}

const url = () => new URLSearchParams(screen.getByTestId("url").textContent ?? "");
const pressed = (name: string | RegExp) => screen.getByRole("button", { name }).getAttribute("aria-pressed");
const saved = () => JSON.parse(localStorage.getItem("savapav.graphs") ?? "{}");

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.spyOn(activitiesApi, "stats").mockResolvedValue(
    stats({ run: category(), bike: category({ speed_m_s: 8 }) }),
  );
  vi.spyOn(activitiesApi, "activitiesCat").mockResolvedValue([]);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test("sans choix : premier sport disponible, sur 6 mois", async () => {
  await show();
  expect(pressed(/Course/)).toBe("true");
  expect(pressed("6 mois")).toBe("true");
  expect(activitiesApi.stats).toHaveBeenCalledWith(26, false, "auto");
  expect(activitiesApi.activitiesCat).toHaveBeenCalledWith(5000, "run", 26, false);
  expect(screen.queryByText("Regroupement")).toBeNull(); // proposé à partir d'un an
});

test("choisir un sport, une période et un regroupement : URL, mémoire du navigateur et requêtes", async () => {
  await show();
  await userEvent.click(screen.getByRole("button", { name: /Vélo/ }));
  await userEvent.click(screen.getByRole("button", { name: "1 an" }));
  await userEvent.click(screen.getByRole("button", { name: "Par mois" }));
  expect(Object.fromEntries(url())).toEqual({ type: "bike", periode: "52", par: "mois" });
  expect(saved()).toEqual({ type: "bike", periode: "52", par: "mois" });
  expect(activitiesApi.stats).toHaveBeenLastCalledWith(52, false, "month");
  expect(activitiesApi.activitiesCat).toHaveBeenLastCalledWith(5000, "bike", 52, false);
});

test("choix mémorisés repris, sauf si l'URL les précise", async () => {
  localStorage.setItem("savapav.graphs", JSON.stringify({ type: "bike", periode: "104", par: "semaine" }));
  await show("?periode=52");
  expect(pressed(/Vélo/)).toBe("true");
  expect(activitiesApi.stats).toHaveBeenCalledWith(52, false, "week");
});

test("sport mémorisé sans activité sur la période : ignoré ; dans l'URL : suivi", async () => {
  localStorage.setItem("savapav.graphs", JSON.stringify({ type: "swim" }));
  await show();
  expect(pressed(/Course/)).toBe("true");
  cleanup();
  await show("?type=swim");
  expect(screen.getByText(/Aucune activité sur cette période/)).toBeTruthy();
});

test("période de l'URL : libre à partir de 4 semaines, sinon 6 mois", async () => {
  await show("?periode=30");
  expect(screen.getByRole("heading", { name: "Course · 30 sem." })).toBeTruthy();
  cleanup();
  await show("?periode=2");
  expect(activitiesApi.stats).toHaveBeenLastCalledWith(26, false, "auto");
});

test("regroupement mémorisé : sans effet sous un an", async () => {
  await show("?periode=12&par=mois");
  expect(activitiesApi.stats).toHaveBeenCalledWith(12, false, "auto");
});

test.each([
  ["run", "Allure moyenne par semaine (/km, plus haut = plus rapide)"],
  ["swim", "Allure moyenne par semaine (/100 m, plus haut = plus rapide)"],
  ["bike", "Vitesse moyenne par semaine (km/h)"],
] as const)("%s : graphes de distance, %s et FC", async (cat, label) => {
  vi.mocked(activitiesApi.stats).mockResolvedValue(stats({ [cat]: category() }));
  await show();
  const names = screen.getAllByRole("img").map((svg) => svg.getAttribute("aria-label"));
  expect(names).toEqual(["Distance par semaine (km)", label, "FC moyenne par semaine (bpm)"]);
});

test("renforcement : durée seule, sans distance, allure ni FC", async () => {
  vi.mocked(activitiesApi.stats).mockResolvedValue(
    stats({ gym: category({ km: 5, speed_m_s: null, avg_hr: null }, "month") }),
  );
  await show();
  const names = screen.getAllByRole("img").map((svg) => svg.getAttribute("aria-label"));
  expect(names).toEqual(["Durée par mois"]);
  expect(screen.queryByText("Distance")).toBeNull();
});

test("survol d'une barre : semaine, séances et distance", async () => {
  await show();
  const columns = screen.getAllByRole("img")[0].querySelectorAll("rect");
  fireEvent.pointerEnter(columns[1]);
  expect(screen.getByText("Semaine du 14 déc.")).toBeTruthy();
  expect(screen.getByText(/^1 séance ·/)).toBeTruthy();
});

test("afficher les activités cachées : tout est rechargé avec elles", async () => {
  await show();
  await userEvent.click(screen.getByLabelText("Afficher les activités cachées"));
  expect(activitiesApi.stats).toHaveBeenLastCalledWith(26, true, "auto");
  expect(activitiesApi.activitiesCat).toHaveBeenLastCalledWith(5000, "run", 26, true);
});

test("chargement impossible : l'erreur remplace la page", async () => {
  vi.mocked(activitiesApi.stats).mockRejectedValue(new Error("Serveur injoignable"));
  render(
    <MemoryRouter>
      <GraphsPage />
    </MemoryRouter>,
  );
  expect((await screen.findByRole("alert")).textContent).toBe("Serveur injoignable");
});
