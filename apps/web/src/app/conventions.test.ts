import { expect, test } from "vitest";

test("les tests s'appellent *.test.ts(x), pas *.spec.*", () => {
  // Vitest n'exécute que les `*.test.*` (vite.config.ts) : un `*.spec.*` serait ignoré sans bruit.
  const specs = Object.keys(import.meta.glob("../**/*.spec.{ts,tsx}"));
  expect(specs, "Renommer en *.test.ts(x) (docs/design/README.md)").toEqual([]);
});
