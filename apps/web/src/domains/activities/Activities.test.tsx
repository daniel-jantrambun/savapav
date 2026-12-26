// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Toaster, toast } from "../../shared/toast";
import { accountsApi } from "../accounts";
import { ActivitiesPage } from "./Activities";
import { activitiesApi } from "./api";

// Carte d'un autre domaine, avec ses propres appels.
vi.mock("../performance", () => ({ PerformanceCard: () => null }));

beforeEach(() => {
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
