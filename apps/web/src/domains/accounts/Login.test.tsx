// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ApiError } from "../../shared/api";
import { accountsApi, type User } from "./api";
import { AuthProvider, useAuth } from "./auth";
import { LoginPage } from "./Login";
import { SetupPage } from "./Setup";

const alice = { id: 1, username: "alice", display_name: "Alice" } as User;

function Page() {
  const { user, loading, needsSetup } = useAuth();
  if (loading) return null;
  if (user) return <p>Bonjour {user.display_name}</p>;
  return needsSetup ? <SetupPage /> : <LoginPage />;
}
const show = () =>
  render(
    <AuthProvider>
      <Page />
    </AuthProvider>,
  );
const button = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name });
const fill = async (fields: Record<string, string>) => {
  for (const [label, value] of Object.entries(fields)) {
    await userEvent.clear(screen.getByLabelText(new RegExp(`^${label}`)));
    await userEvent.type(screen.getByLabelText(new RegExp(`^${label}`)), value);
  }
};

beforeEach(() => {
  vi.spyOn(accountsApi, "me").mockRejectedValue(new ApiError(401, "Non connecté"));
  vi.spyOn(accountsApi, "setupStatus").mockResolvedValue({ needs_setup: false });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

test("connexion : un refus s'affiche et permet de réessayer", async () => {
  const login = vi.spyOn(accountsApi, "login").mockRejectedValueOnce(new Error("Identifiants invalides"));
  login.mockResolvedValue(alice);
  show();
  await screen.findByText(/Connectez-vous/);
  await fill({ "Nom d'utilisateur": " alice ", "Mot de passe": "secret" });
  await userEvent.click(button("Se connecter"));
  expect((await screen.findByRole("alert")).textContent).toBe("Identifiants invalides");
  expect(button("Se connecter").disabled).toBe(false);
  await userEvent.click(button("Se connecter"));
  expect(await screen.findByText("Bonjour Alice")).toBeTruthy();
  expect(login).toHaveBeenLastCalledWith("alice", "secret");
});

test("premier lancement : crée le compte administrateur", async () => {
  vi.mocked(accountsApi.setupStatus).mockResolvedValue({ needs_setup: true });
  const setup = vi.spyOn(accountsApi, "setup").mockRejectedValueOnce(new Error("Déjà initialisée"));
  setup.mockResolvedValue(alice);
  show();
  await screen.findByText(/Bienvenue/);
  await fill({ "Nom d'utilisateur": "alice ", "Mot de passe": "un long secret", Confirmation: "autre" });
  await userEvent.click(button("Créer le compte administrateur"));
  expect(screen.getByRole("alert").textContent).toBe("Les deux mots de passe ne correspondent pas");
  expect(setup).not.toHaveBeenCalled();

  await fill({ Confirmation: "un long secret" });
  await userEvent.click(button("Créer le compte administrateur"));
  expect((await screen.findByRole("alert")).textContent).toBe("Déjà initialisée");
  expect(setup).toHaveBeenLastCalledWith({
    username: "alice",
    password: "un long secret",
    display_name: undefined,
  });
  await fill({ Prénom: "Alice" });
  await userEvent.click(button("Créer le compte administrateur"));
  expect(await screen.findByText("Bonjour Alice")).toBeTruthy();
  expect(setup.mock.lastCall?.[0].display_name).toBe("Alice");
});
