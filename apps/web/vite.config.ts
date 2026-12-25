import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // En dev, l'API FastAPI tourne sur :8000 (uvicorn) ; même origine pour le cookie de session.
    proxy: { "/api": "http://localhost:8000" },
  },
  test: {
    // Convention : `*.test.ts(x)` à côté du fichier testé (src/app/conventions.test.ts refuse les `*.spec.*`).
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
