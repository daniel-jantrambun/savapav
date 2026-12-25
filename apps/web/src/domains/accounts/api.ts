import { request } from "../../shared/api";

export type User = {
  id: number;
  username: string;
  display_name: string;
  hr_rest: number;
  hr_max: number;
  is_admin: boolean;
  api_key: string | null;
};

export type NewUser = { username: string; password: string; display_name?: string; is_admin?: boolean };

export type Account = {
  id: number;
  username: string;
  display_name: string;
  is_admin: boolean;
  created_at: string;
  garmin_connected: boolean;
  last_sync_at: string | null;
  garmin_error: string | null;
  activities: number;
  plans: number;
};

export type GarminStatus = {
  connected: boolean;
  connected_at?: string;
  last_sync_at?: string | null;
  last_error?: string | null;
};

export const accountsApi = {
  setupStatus: () => request<{ needs_setup: boolean }>("GET", "/setup"),
  setup: (account: NewUser) => request<User>("POST", "/setup", account),
  login: (username: string, password: string) => request<User>("POST", "/login", { username, password }),
  logout: () => request<void>("POST", "/logout"),
  me: () => request<User>("GET", "/me"),
  updateMe: (fields: Partial<Pick<User, "display_name" | "hr_rest" | "hr_max">>) =>
    request<User>("PATCH", "/me", fields),
  changePassword: (current_password: string, new_password: string) =>
    request<void>("POST", "/me/password", { current_password, new_password }),
  // La clé est générée par le serveur ; l'ancienne cesse aussitôt de fonctionner.
  regenerateApiKey: () => request<User>("PATCH", "/me/apikey"),
  garminStatus: () => request<GarminStatus>("GET", "/me/garmin"),
  garminConnect: (email: string, password: string) =>
    request<{ status: "connected" | "needs_mfa" }>("POST", "/me/garmin", { email, password }),
  garminMfa: (code: string) => request<{ status: "connected" }>("POST", "/me/garmin/mfa", { code }),
  garminDisconnect: () => request<void>("DELETE", "/me/garmin"),
  accounts: () => request<Account[]>("GET", "/admin/users"),
  createAccount: (account: NewUser) => request<User>("POST", "/admin/users", account),
  deleteAccount: (id: number) => request<void>("DELETE", `/admin/users/${id}`),
  resetPassword: (id: number, new_password: string) =>
    request<void>("POST", `/admin/users/${id}/password`, { new_password }),
  // Ici et non dans activities, qui importe déjà accounts : seule la page Profil efface les activités.
  deleteActivities: () => request<{ deleted: number }>("DELETE", "/activities"),
};
