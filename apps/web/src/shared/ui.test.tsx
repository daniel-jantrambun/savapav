// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { Button, StableLabel } from "./ui";

afterEach(cleanup);

const LABELS = ["Synchroniser Garmin", "Synchro…"];
const button = (shown: number) => (
  <Button>
    <StableLabel labels={LABELS} shown={shown} />
  </Button>
);

test("StableLabel : le bouton contient toujours tous les libellés, donc garde sa taille", () => {
  const { rerender } = render(button(0));
  const content = () => screen.getByRole("button").textContent;
  const before = content();
  rerender(button(1));
  expect(content()).toBe(before);
  // Superposés dans la même case de la grille : le plus long fixe la largeur, sans les additionner.
  for (const label of LABELS) {
    expect([...screen.getByText(label).classList]).toEqual(
      expect.arrayContaining(["col-start-1", "row-start-1"]),
    );
  }
});

test("StableLabel : seul le libellé affiché est visible et lu", () => {
  const { rerender } = render(button(0));
  expect(screen.getByRole("button", { name: "Synchroniser Garmin" })).toBeTruthy();
  expect(screen.getByText("Synchro…").classList.contains("invisible")).toBe(true);

  rerender(button(1));
  expect(screen.getByRole("button", { name: "Synchro…" })).toBeTruthy();
  expect(screen.getByText("Synchro…").classList.contains("invisible")).toBe(false);
  expect(screen.getByText("Synchroniser Garmin").classList.contains("invisible")).toBe(true);
});
