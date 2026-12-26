// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Toaster, toast } from "../../shared/toast";
import { accountsApi } from "../accounts";
import { ActivitiesPage } from "./Activities";
import { type Activity, activitiesApi, type LoadPoint } from "./api";

// Carte d'un autre domaine, avec ses propres appels.
vi.mock("../performance", () => ({ PerformanceCard: () => null }));

const activity = (i: number): Activity => ({
  id: `a${i}`,
  sport: "running",
  sub_sport: null,
  category: "run",
  start_time: "2026-12-20T09:30:00",
  duration_s: 600,
  distance_m: 2000,
  elevation_gain_m: null,
  avg_hr: null,
  max_hr: null,
  avg_power: null,
  hidden: false,
  multisport: null,
});
const activities = (count: number, from = 0) => Array.from({ length: count }, (_, i) => activity(from + i));
const point = (tsb: number): LoadPoint => ({ day: "2026-12-26", load: 50, ctl: 40, atl: 40 - tsb, tsb });

beforeEach(() => {
  // jsdom ne gère pas les fenêtres modales : on ne simule que l'ouverture et la fermeture.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  vi.spyOn(activitiesApi, "activities").mockResolvedValue([]);
  vi.spyOn(activitiesApi, "load").mockResolvedValue([]);
  vi.spyOn(activitiesApi, "garminSyncAllStatus").mockResolvedValue({ phase: null, running: false });
  vi.spyOn(activitiesApi, "importStatus").mockResolvedValue({ running: false });
  vi.spyOn(accountsApi, "garminStatus").mockResolvedValue({ connected: true });
});
afterEach(() => {
  act(toast.clear);
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

async function clickSync() {
  await userEvent.click(await screen.findByRole("button", { name: "Synchroniser Garmin" }));
}

function show() {
  render(
    <MemoryRouter>
      <ActivitiesPage />
      <Toaster />
    </MemoryRouter>,
  );
}

test("synchro Garmin : le résultat s'affiche dans un toast", async () => {
  vi.spyOn(activitiesApi, "garminSync").mockResolvedValue({ imported: 3, skipped: 0 });
  show();
  await clickSync();
  const message = await screen.findByText("Synchro Garmin terminée : 3 activité(s) à jour.");
  expect(screen.getByRole("list", { name: "Notifications" }).contains(message)).toBe(true);
});

test("synchro Garmin : une nouvelle tentative efface l'erreur précédente", async () => {
  const sync = vi.spyOn(activitiesApi, "garminSync").mockRejectedValueOnce(new Error("Garmin ne répond pas"));
  show();
  await clickSync();
  expect((await screen.findByRole("alert")).textContent).toContain("Garmin ne répond pas");

  sync.mockResolvedValueOnce({ imported: 0, skipped: 0 });
  await clickSync();
  await screen.findByText(/Synchro Garmin terminée/);
  expect(screen.queryByRole("alert")).toBeNull();
});

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

test("synchro complète : confirmée, suivie, puis la liste est rechargée", async () => {
  vi.useFakeTimers();
  vi.spyOn(activitiesApi, "garminSyncAll").mockResolvedValue({ phase: "connexion", running: true });
  show();
  await wait(0);
  fireEvent.click(screen.getByRole("button", { name: "Tout synchroniser" }));
  const dialog = screen.getByText("Synchroniser tout l'historique Garmin ?").closest("dialog") as HTMLElement;
  fireEvent.click(within(dialog).getByText("Tout synchroniser"));
  await wait(0);
  expect(within(dialog).queryByRole("button")).toBeNull(); // fermée
  expect(screen.getByText("Connexion à Garmin…")).toBeTruthy();
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Synchroniser Garmin" }).disabled).toBe(true);

  const status = vi.mocked(activitiesApi.garminSyncAllStatus);
  status.mockResolvedValue({
    phase: "telechargement",
    running: true,
    found: 10,
    to_download: 8,
    downloaded: 2,
  });
  await wait(3000);
  expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("2");
  expect(activitiesApi.activities).toHaveBeenCalledTimes(1);

  status.mockResolvedValue({ phase: "termine", running: false, found: 10, downloaded: 8, imported: 8 });
  await wait(3000);
  expect(screen.getByText("Synchronisation complète terminée")).toBeTruthy();
  expect(activitiesApi.activities).toHaveBeenCalledTimes(2);
  const calls = status.mock.calls.length;
  await wait(9000);
  expect(status.mock.calls.length).toBe(calls); // le suivi s'arrête
});

test("import d'un fichier : suivi, puis résultat dans un toast et liste rechargée", async () => {
  vi.useFakeTimers();
  vi.spyOn(activitiesApi, "importFile").mockResolvedValue({ running: true, files: 0, imported: 0 });
  show();
  await wait(0);
  const file = new File(["x"], "export.zip");
  fireEvent.change(screen.getByLabelText(/Importer un fichier/), { target: { files: [file] } });
  await wait(0);
  expect(activitiesApi.importFile).toHaveBeenCalledWith(file);
  expect(screen.getByText(/Import en cours/)).toBeTruthy();

  vi.mocked(activitiesApi.importStatus).mockResolvedValue({ running: false, imported: 4, skipped: 1 });
  await wait(2000);
  expect(screen.getByText("4 activité(s) importée(s), 1 fichier(s) ignoré(s).")).toBeTruthy();
  expect(screen.queryByText(/Import en cours/)).toBeNull();
  expect(activitiesApi.activities).toHaveBeenCalledTimes(2);
});

test("dernières activités : 50 par page, la suite à la demande", async () => {
  const list = vi.mocked(activitiesApi.activities).mockResolvedValueOnce(activities(51));
  show();
  const more = await screen.findByRole("button", { name: "Afficher plus d'activités" });
  expect(document.querySelectorAll('a[href^="/activites/"]')).toHaveLength(50);

  list.mockResolvedValueOnce(activities(3, 50));
  await userEvent.click(more);
  expect(list).toHaveBeenLastCalledWith(51, undefined, 50, false);
  expect(document.querySelectorAll('a[href^="/activites/"]')).toHaveLength(53);
  expect(screen.queryByRole("button", { name: "Afficher plus d'activités" })).toBeNull();
});

test.each([
  [6, "+6", "Frais"],
  [-10, "-10", "Équilibré"],
  [-30, "-30", "En charge"],
  [-31, "-31", "Fatigue élevée"],
])("fraîcheur %i : %s, %s", async (tsb, value, label) => {
  vi.mocked(activitiesApi.load).mockResolvedValue([point(tsb)]);
  show();
  expect(await screen.findByText(value)).toBeTruthy();
  expect(screen.getByText(label)).toBeTruthy();
});

test("compte Garmin non connecté : lien vers le profil", async () => {
  vi.mocked(accountsApi.garminStatus).mockResolvedValue({ connected: false });
  show();
  const link = await screen.findByRole("link", { name: "Connecter Garmin" });
  expect(link.getAttribute("href")).toBe("/profil");
  expect(screen.queryByRole("button", { name: "Synchroniser Garmin" })).toBeNull();
});

test("chargement impossible : l'erreur reste dans la page", async () => {
  vi.mocked(activitiesApi.load).mockRejectedValue(new Error("Serveur injoignable"));
  show();
  const alert = await screen.findByRole("alert");
  expect(alert.textContent).toBe("Serveur injoignable");
  expect(screen.getByRole("list", { name: "Notifications" }).contains(alert)).toBe(false);
});
