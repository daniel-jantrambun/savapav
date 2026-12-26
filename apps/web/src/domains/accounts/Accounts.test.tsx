// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Toaster, toast } from "../../shared/toast";
import { AccountsPage } from "./Accounts";
import { type Account, accountsApi, type User } from "./api";

vi.mock("./auth", () => ({ useUser: () => ({ id: 1 }) }));

const account = (over: Partial<Account>): Account => ({
  id: 1,
  username: "alice",
  display_name: "Alice",
  is_admin: true,
  created_at: "2026-01-01",
  garmin_connected: false,
  last_sync_at: null,
  garmin_error: null,
  activities: 1,
  plans: 0,
  ...over,
});
const bob = account({
  id: 2,
  username: "bob",
  display_name: "Bob",
  is_admin: false,
  garmin_connected: true,
  last_sync_at: "2026-12-20T10:00:00",
  activities: 3,
  plans: 2,
});

async function show() {
  render(
    <>
      <AccountsPage />
      <Toaster />
    </>,
  );
  await screen.findByText("Bob");
}
const row = () => within(screen.getByText(/@bob/).closest("li") as HTMLElement);
const click = (name: string) => userEvent.click(row().getByRole("button", { name }));

beforeEach(() => {
  vi.spyOn(accountsApi, "accounts").mockResolvedValue([account({}), bob]);
});
afterEach(() => {
  act(toast.clear);
  cleanup();
  vi.restoreAllMocks();
});

test("liste : état de chaque compte, sans action sur le sien", async () => {
  vi.mocked(accountsApi.accounts).mockResolvedValue([
    account({}),
    bob,
    account({ id: 3, display_name: "Carole", garmin_connected: true }),
    account({ id: 4, display_name: "David", garmin_connected: true, garmin_error: "jetons expirés" }),
  ]);
  await show();
  expect(screen.getByText("Comptes (4)")).toBeTruthy();
  const states = screen.getAllByText(/^Garmin :/).map((p) => p.textContent);
  expect(states).toEqual([
    "Garmin : non connecté",
    "Garmin : synchro le 20/12/2026",
    "Garmin : connecté",
    "Garmin : ⚠ dernière synchro en échec",
  ]);
  const mine = within(screen.getByText("(vous)").closest("li") as HTMLElement);
  expect(mine.queryByRole("button")).toBeNull();
  expect(mine.getByText(/1 activité · 0 plan$/)).toBeTruthy();
  expect(row().getByText(/3 activités · 2 plans$/)).toBeTruthy();
});

test("chargement impossible : l'erreur s'affiche", async () => {
  vi.mocked(accountsApi.accounts).mockRejectedValue(new Error("Serveur injoignable"));
  render(<AccountsPage />);
  expect((await screen.findByRole("alert")).textContent).toBe("Serveur injoignable");
});

test("réinitialiser un mot de passe : un refus garde la saisie", async () => {
  const reset = vi.spyOn(accountsApi, "resetPassword").mockRejectedValueOnce(new Error("Refusé"));
  reset.mockResolvedValue(undefined);
  await show();
  await click("Mot de passe");
  await userEvent.type(row().getByRole("textbox"), "nouveau secret");
  await click("Enregistrer");
  expect(await screen.findByText("Refusé")).toBeTruthy();
  expect(row().getByRole<HTMLInputElement>("textbox").value).toBe("nouveau secret");
  await click("Enregistrer");
  expect(await screen.findByText(/^Mot de passe de Bob modifié/)).toBeTruthy();
  expect(reset).toHaveBeenLastCalledWith(2, "nouveau secret");
  expect(row().queryByRole("textbox")).toBeNull();
  expect(accountsApi.accounts).toHaveBeenCalledTimes(2); // liste rechargée
  await click("Mot de passe");
  expect(row().getByRole<HTMLInputElement>("textbox").value).toBe("");
});

test("annuler la réinitialisation garde la saisie pour la suite", async () => {
  await show();
  await click("Mot de passe");
  await userEvent.type(row().getByRole("textbox"), "abc");
  await click("Annuler");
  await click("Mot de passe");
  expect(row().getByRole<HTMLInputElement>("textbox").value).toBe("abc");
});

test("supprimer un compte : après confirmation", async () => {
  const remove = vi.spyOn(accountsApi, "deleteAccount").mockResolvedValue(undefined);
  await show();
  await click("Supprimer");
  await click("Annuler");
  expect(remove).not.toHaveBeenCalled();
  await click("Supprimer");
  await userEvent.click(row().getByRole("button", { name: /^Supprimer définitivement/ }));
  expect(await screen.findByText("Compte de Bob supprimé.")).toBeTruthy();
  expect(remove).toHaveBeenCalledWith(2);
});

test("créer un compte : vide le formulaire, sauf en cas de refus", async () => {
  const create = vi.spyOn(accountsApi, "createAccount").mockRejectedValueOnce(new Error("Déjà pris"));
  create.mockResolvedValue({ username: "zoe", display_name: "Zoé" } as User);
  await show();
  const input = (label: RegExp) => screen.getByLabelText<HTMLInputElement>(label);
  await userEvent.type(input(/^Prénom/), "Zoé");
  await userEvent.type(input(/^Nom d'utilisateur/), " zoe");
  await userEvent.type(input(/^Mot de passe/), "un long secret");
  await userEvent.click(input(/^Administrateur/));
  await userEvent.click(screen.getByRole("button", { name: /^Créer le compte/ }));
  expect(await screen.findByText("Déjà pris")).toBeTruthy();
  expect(input(/^Prénom/).value).toBe("Zoé");
  await userEvent.click(screen.getByRole("button", { name: /^Créer le compte/ }));
  expect(await screen.findByText(/^Compte de Zoé créé.*\(zoe\)/)).toBeTruthy();
  expect(create).toHaveBeenLastCalledWith({
    username: "zoe",
    password: "un long secret",
    display_name: "Zoé",
    is_admin: true,
  });
  expect([input(/^Prénom/).value, input(/^Nom d'utilisateur/).value, input(/^Mot de passe/).value]).toEqual([
    "",
    "",
    "",
  ]);
  expect(input(/^Administrateur/).checked).toBe(false);
});
