// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, test, vi } from "vitest";
import { App } from "./App";

const auth = vi.hoisted(() => ({ value: {} }));
vi.mock("../domains/accounts", () => ({
  useAuth: () => auth.value,
  AccountsPage: () => <p>Page Comptes</p>,
  LoginPage: () => <p>Page Connexion</p>,
  ProfilePage: () => <p>Page Profil</p>,
  SetupPage: () => <p>Page Installation</p>,
}));
vi.mock("../domains/activities", () => ({
  ActivitiesPage: () => <p>Page Activités</p>,
  ActivityDetailPage: () => <p>Page Activité</p>,
  GraphsPage: () => <p>Page Graphes</p>,
}));
vi.mock("../domains/plan", () => ({
  NewBlockPage: () => <p>Page Nouveau bloc</p>,
  NewPlanPage: () => <p>Page Course</p>,
  PlanPage: () => <p>Page Plan</p>,
}));

function show(path: string, { is_admin = true, ...over } = {}) {
  auth.value = { user: { display_name: "Alice", is_admin }, loading: false, needsSetup: false, ...over };
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}
afterEach(cleanup);

test.each([
  ["/", "Plan"],
  ["/plans/nouveau", "Nouveau bloc"],
  ["/plans/course", "Course"],
  ["/plans/3", "Plan"],
  ["/activites", "Activités"],
  ["/activites/a1", "Activité"],
  ["/graphes", "Graphes"],
  ["/profil", "Profil"],
  ["/comptes", "Comptes"],
  ["/inconnue", "Plan"],
])("%s ouvre la page %s", (path, page) => {
  show(path);
  expect(screen.getByText(`Page ${page}`)).toBeTruthy();
});

test("les comptes sont réservés aux administrateurs", () => {
  show("/comptes", { is_admin: false });
  expect(screen.getByText("Page Plan")).toBeTruthy();
  for (const nav of screen.getAllByRole("navigation")) {
    expect(within(nav).getAllByRole("link")).toHaveLength(4);
  }
});

test("sans utilisateur : chargement, connexion ou installation", () => {
  show("/", { user: null, loading: true } as object);
  expect(screen.getByText("Chargement…")).toBeTruthy();
  cleanup();
  show("/", { user: null } as object);
  expect(screen.getByText("Page Connexion")).toBeTruthy();
  cleanup();
  show("/", { user: null, needsSetup: true } as object);
  expect(screen.getByText("Page Installation")).toBeTruthy();
});
