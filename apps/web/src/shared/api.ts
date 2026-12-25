// Client HTTP de l'API FastAPI (même origine : le cookie de session suit automatiquement).
// Les types et les appels de chaque domaine sont dans son dossier (domains/*/api.ts).

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

// Appelé sur une réponse 401 : l'application renvoie vers l'écran de connexion.
let onUnauthorized = () => {};
export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler;
}

export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const init: RequestInit = { method, credentials: "same-origin" };
  if (body instanceof FormData) {
    init.body = body;
  } else if (body !== undefined) {
    init.body = JSON.stringify(body);
    init.headers = { "Content-Type": "application/json" };
  }
  const response = await fetch(`/api${path}`, init);
  if (!response.ok) {
    if (response.status === 401 && path !== "/login") onUnauthorized();
    let message = `Erreur ${response.status}`;
    try {
      const data = await response.json();
      if (typeof data.detail === "string") message = data.detail;
      else if (Array.isArray(data.detail)) message = "Valeurs invalides, vérifiez le formulaire";
    } catch {
      // réponse sans JSON : on garde le message générique
    }
    throw new ApiError(response.status, message);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}
