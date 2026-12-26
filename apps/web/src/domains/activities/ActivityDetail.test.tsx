// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Toaster, toast } from "../../shared/toast";
import { ActivityDetailPage } from "./ActivityDetail";
import { type ActivityDetail, activitiesApi } from "./api";

const RUN: ActivityDetail = {
  id: "a1",
  sport: "running",
  sub_sport: null,
  category: "run",
  start_time: "2026-12-20T09:30:00",
  duration_s: 600,
  distance_m: 2000,
  elevation_gain_m: 35,
  avg_hr: 150,
  max_hr: 172,
  avg_power: null,
  hidden: false,
  multisport: null,
  streams: {
    t: [0, 300, 600],
    distance: [0, null, 2000],
    speed: [3.2, 0.1, 3.5],
    hr: [120, 150, 172],
    cadence: [160, 165, 170],
  },
  splits: [
    { distance_m: 1000, duration_s: 310, avg_hr: 145 },
    { distance_m: 1000, duration_s: 290, avg_hr: null },
  ],
  hr_zones: [
    { zone: 1, low: null, high: 130, seconds: 150 },
    { zone: 2, low: 130, high: null, seconds: 450 },
  ],
};

// jsdom ne calcule pas la mise en page : une largeur fixe, sans quoi les graphes ne se dessinent pas.
class FixedWidthObserver {
  private callback: ResizeObserverCallback;
  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
  }
  observe() {
    this.callback(
      [{ contentRect: { width: 600 } } as ResizeObserverEntry],
      this as unknown as ResizeObserver,
    );
  }
  unobserve() {}
  disconnect() {}
}

beforeEach(() => vi.stubGlobal("ResizeObserver", FixedWidthObserver));
afterEach(() => {
  act(toast.clear);
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function show(changes: Partial<ActivityDetail> = {}) {
  vi.spyOn(activitiesApi, "activity").mockResolvedValue({ ...RUN, ...changes });
  render(
    <MemoryRouter initialEntries={["/activites/a1"]}>
      <Routes>
        <Route path="/activites/:activityId" element={<ActivityDetailPage />} />
      </Routes>
      <Toaster />
    </MemoryRouter>,
  );
  await screen.findByRole("heading", { level: 1 });
}

const tile = (label: string) => screen.getByText(label, { selector: "dt" }).nextElementSibling?.textContent;
const charts = () => screen.getAllByRole("img").map((chart) => chart.getAttribute("aria-label"));

test("course : chiffres clés, courbes, kilomètres et zones", async () => {
  await show();
  expect(tile("Durée")).toBe("10:00");
  expect(tile("Allure moyenne")).toBe("5:00/km");
  expect(tile("FC moy. / max")).toBe("150 / 172 bpm");
  expect(tile("Dénivelé +")).toBe("35 m");
  expect(charts()).toEqual([
    "Allure (/km, plus haut = plus rapide)",
    "Fréquence cardiaque (bpm)",
    "Cadence (pas/min)",
  ]);
  const rows = within(screen.getByRole("table")).getAllByRole("row");
  expect(rows.map((row) => [...row.children].map((cell) => cell.textContent))).toEqual([
    ["Km", "Temps", "Allure", "Comparaison", "FC"],
    ["1", "5:10", "5:10/km", "", "145"],
    ["2", "4:50", "4:50/km", "", "—"],
  ]);
  expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual([
    "Z1 < 1302:30 25 %",
    "Z2 ≥ 1307:30 75 %",
  ]);
});

test("vélo : vitesses et tranches de 5 km", async () => {
  await show({ category: "bike", sport: "cycling", avg_power: 180 });
  expect(tile("Vitesse moyenne")).toBe("12 km/h");
  expect(tile("Puissance moy.")).toBe("180 W");
  expect(charts()).toEqual(["Vitesse (km/h)", "Fréquence cardiaque (bpm)", "Cadence (tr/min)"]);
  expect(screen.getByText("Par tranche de 5 km")).toBeTruthy();
});

test("natation en bassin : longueurs, sans dénivelé", async () => {
  await show({
    category: "swim",
    sport: "swimming",
    distance_m: 50,
    pool_length_m: 25,
    lengths: [30, 32],
    streams: null,
    splits: [],
  });
  expect(tile("Bassin")).toBe("25 m");
  expect(tile("Distance")).toBe("50 m");
  expect(screen.queryByText("Dénivelé +")).toBeNull();
  expect(screen.getByText("Bassin de 25 m · 2 longueurs")).toBeTruthy();
  expect(charts()).toEqual(["Allure par longueur (/100 m)"]);
});

test("salle : ni allure, ni courbes, et la raison de leur absence", async () => {
  await show({
    category: "gym",
    sport: "training",
    streams: null,
    splits: [],
    unavailable: "fichier absent",
  });
  expect(screen.queryByText("Allure moyenne")).toBeNull();
  expect(screen.queryByRole("img")).toBeNull();
  expect(screen.getByText("Courbes indisponibles : fichier absent.")).toBeTruthy();
});

test("multisport : liens vers les autres disciplines", async () => {
  const parts = [
    { id: "a0", category: "swim" as const },
    { id: "a1", category: "run" as const },
  ];
  await show({ multisport: { kind: "aquathlon", position: 2, count: 2, parts } });
  const nav = within(screen.getByRole("navigation", { name: "Disciplines de la séance" }));
  expect(nav.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["/activites/a0"]);
  expect(nav.getByText(/Course/).getAttribute("aria-current")).toBe("page");
});

test("cacher l'activité : enregistré, ou erreur dans un toast sans cocher la case", async () => {
  const save = vi
    .spyOn(activitiesApi, "setActivityHidden")
    .mockRejectedValueOnce(new Error("Serveur injoignable"));
  await show();
  const box = screen.getByRole<HTMLInputElement>("checkbox", { name: "Cacher cette activité" });

  await userEvent.click(box);
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(box.checked).toBe(false);

  save.mockResolvedValueOnce({ hidden: true });
  await userEvent.click(box);
  expect(save).toHaveBeenLastCalledWith("a1", true);
  expect(box.checked).toBe(true);
  expect(screen.queryByRole("alert")).toBeNull();
});

test("activité introuvable : message d'erreur", async () => {
  vi.spyOn(activitiesApi, "activity").mockRejectedValue(new Error("Introuvable"));
  render(
    <MemoryRouter initialEntries={["/activites/a1"]}>
      <Routes>
        <Route path="/activites/:activityId" element={<ActivityDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
  expect(await screen.findByRole("alert")).toBeTruthy();
});
