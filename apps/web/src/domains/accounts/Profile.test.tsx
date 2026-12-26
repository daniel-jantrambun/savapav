// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Toaster, toast } from "../../shared/toast";
import { accountsApi, type User } from "./api";
import { AuthProvider, useAuth } from "./auth";
import { ProfilePage } from "./Profile";

const alice = (over: Partial<User> = {}): User => ({
  id: 1,
  username: "alice",
  display_name: "Alice",
  hr_rest: 50,
  hr_max: 185,
  is_admin: true,
  api_key: null,
  ...over,
});

function Page() {
  const { user } = useAuth();
  return user ? <ProfilePage /> : <p>Déconnecté</p>;
}
async function show(user = alice()) {
  vi.spyOn(accountsApi, "me").mockResolvedValue(user);
  render(
    <AuthProvider>
      <Page />
      <Toaster />
    </AuthProvider>,
  );
  await screen.findByText("Profil");
}
const card = (title: string) =>
  within(screen.getByRole("heading", { name: title, level: 2 }).closest("section") as HTMLElement);
const garmin = () => card("Garmin Connect");
const click = (scope: ReturnType<typeof within>, name: string | RegExp) =>
  userEvent.click(scope.getByRole("button", { name }));

beforeEach(() => {
  // jsdom ne gère pas les fenêtres modales : on ne simule que l'ouverture et la fermeture.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  vi.spyOn(accountsApi, "garminStatus").mockResolvedValue({ connected: false });
});
afterEach(() => {
  act(toast.clear);
  cleanup();
  vi.restoreAllMocks();
});

test("profil : enregistre le nom et les fréquences cardiaques", async () => {
  const update = vi.spyOn(accountsApi, "updateMe").mockRejectedValueOnce(new Error("Refusé"));
  update.mockResolvedValue(alice({ hr_max: 190 }));
  await show();
  await screen.findByText(/^Votre mot de passe Garmin/);
  const max = card("Profil").getByLabelText(/^FC max/);
  await userEvent.clear(max);
  await userEvent.type(max, "190");
  await click(card("Profil"), "Enregistrer");
  expect(await screen.findByText("Refusé")).toBeTruthy();
  await click(card("Profil"), "Enregistrer");
  expect(await screen.findByText("Profil enregistré.")).toBeTruthy();
  expect(update).toHaveBeenLastCalledWith({ display_name: "Alice", hr_rest: 50, hr_max: 190 });
});

test("API key : réservée aux administrateurs", async () => {
  await show(alice({ is_admin: false }));
  expect(screen.queryByRole("heading", { name: "API Key" })).toBeNull();
});

test("API key : la première s'affiche, la suivante demande confirmation", async () => {
  const regenerate = vi.spyOn(accountsApi, "regenerateApiKey");
  regenerate
    .mockResolvedValueOnce(alice({ api_key: "cle-1" }))
    .mockResolvedValue(alice({ api_key: "cle-2" }));
  await show();
  await click(card("API Key"), /^Générer une API key/);
  const field = () => card("API Key").getByLabelText<HTMLInputElement>("API Key");
  expect(await screen.findByText("Nouvelle API key générée.")).toBeTruthy();
  expect([field().value, field().type]).toEqual(["cle-1", "text"]);
  await click(card("API Key"), /Cacher/);
  expect(field().type).toBe("password");

  await click(card("API Key"), /^Générer une nouvelle clé/);
  expect(regenerate).toHaveBeenCalledTimes(1);
  await click(card("API Key"), "Générer");
  await vi.waitFor(() => expect(field().value).toBe("cle-2"));
  expect(field().type).toBe("text");
});

test("Garmin : connexion directe", async () => {
  const connect = vi
    .spyOn(accountsApi, "garminConnect")
    .mockRejectedValueOnce(new Error("Connexion refusée"));
  connect.mockResolvedValue({ status: "connected" });
  await show();
  await userEvent.type(await garmin().findByLabelText("Email Garmin"), " a@b.c");
  await userEvent.type(garmin().getByLabelText("Mot de passe Garmin"), "secret");
  await click(garmin(), /^Connecter mon compte/);
  expect(await screen.findByText("Connexion refusée")).toBeTruthy();
  vi.mocked(accountsApi.garminStatus).mockResolvedValue({ connected: true });
  await click(garmin(), /^Connecter mon compte/);
  expect(await screen.findByText(/^Compte Garmin connecté/)).toBeTruthy();
  expect(connect).toHaveBeenLastCalledWith("a@b.c", "secret");
  expect(garmin().getByRole("button", { name: "Déconnecter Garmin" })).toBeTruthy();
});

test("Garmin : code de vérification, annulable", async () => {
  vi.spyOn(accountsApi, "garminConnect").mockResolvedValue({ status: "needs_mfa" });
  const mfa = vi.spyOn(accountsApi, "garminMfa").mockRejectedValueOnce(new Error("Code faux"));
  mfa.mockResolvedValue({ status: "connected" });
  await show();
  await userEvent.type(await garmin().findByLabelText("Email Garmin"), "a@b.c");
  await userEvent.type(garmin().getByLabelText("Mot de passe Garmin"), "secret");
  await click(garmin(), /^Connecter mon compte/);
  await garmin().findByLabelText("Code de vérification");
  await click(garmin(), "Annuler");
  // L'email reste, le mot de passe a été effacé une fois envoyé.
  expect(garmin().getByLabelText<HTMLInputElement>("Email Garmin").value).toBe("a@b.c");
  expect(garmin().getByLabelText<HTMLInputElement>("Mot de passe Garmin").value).toBe("");

  await userEvent.type(garmin().getByLabelText("Mot de passe Garmin"), "secret");
  await click(garmin(), /^Connecter mon compte/);
  await userEvent.type(await garmin().findByLabelText("Code de vérification"), "123 ");
  await click(garmin(), /^Valider/);
  expect(await screen.findByText("Code faux")).toBeTruthy();
  vi.mocked(accountsApi.garminStatus).mockResolvedValue({ connected: true });
  await click(garmin(), /^Valider/);
  expect(await garmin().findByText(/Connecté/)).toBeTruthy();
  expect(mfa).toHaveBeenLastCalledWith("123");
});

test("Garmin : compte connecté, dernière erreur et déconnexion", async () => {
  vi.mocked(accountsApi.garminStatus).mockResolvedValue({
    connected: true,
    last_sync_at: "2026-12-20T10:00:00",
    last_error: "jetons expirés",
  });
  const disconnect = vi.spyOn(accountsApi, "garminDisconnect").mockResolvedValue(undefined);
  await show();
  expect(await garmin().findByText(/dernière synchro le 20\/12\/2026/)).toBeTruthy();
  expect(garmin().getByRole("alert").textContent).toContain("jetons expirés");
  vi.mocked(accountsApi.garminStatus).mockResolvedValue({ connected: false });
  await click(garmin(), "Déconnecter Garmin");
  expect(await garmin().findByLabelText("Email Garmin")).toBeTruthy();
  expect(disconnect).toHaveBeenCalled();
});

test("Garmin : état illisible", async () => {
  vi.mocked(accountsApi.garminStatus).mockRejectedValue(new Error("Serveur injoignable"));
  await show();
  expect((await screen.findByRole("alert")).textContent).toBe("Serveur injoignable");
});
