// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Toaster, toast } from "./toast";

beforeEach(() => {
  vi.useFakeTimers();
  render(<Toaster />);
});
afterEach(() => {
  act(toast.clear);
  cleanup();
  vi.useRealTimers();
});

const shown = () => screen.queryAllByRole("listitem").concat(screen.queryAllByRole("alert"));
const texts = () => shown().map((item) => item.textContent?.replace(/^[■✓]|✕$/g, ""));
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

test("un succès disparaît seul, une erreur reste jusqu'à ce qu'on la ferme", () => {
  act(() => {
    toast.success("Profil enregistré.");
    toast.error("Garmin ne répond pas");
  });
  expect(texts()).toEqual(["Profil enregistré.", "Garmin ne répond pas"]);

  wait(5000);
  expect(texts()).toEqual(["Garmin ne répond pas"]);
  wait(60_000);
  expect(texts()).toEqual(["Garmin ne répond pas"]);

  fireEvent.click(screen.getByRole("button", { name: "Fermer" }));
  expect(shown()).toEqual([]);
});

test("un message long reste le temps de le lire", () => {
  act(() => toast.success("a".repeat(100)));
  wait(7900);
  expect(shown()).toHaveLength(1);
  wait(100);
  expect(shown()).toHaveLength(0);
});

test("le survol suspend la disparition", () => {
  act(() => toast.success("Profil enregistré."));
  fireEvent.pointerEnter(screen.getByRole("listitem"));
  wait(60_000);
  expect(shown()).toHaveLength(1);
  fireEvent.pointerLeave(screen.getByRole("listitem"));
  wait(5000);
  expect(shown()).toHaveLength(0);
});

test("le même message ne s'empile pas, trois toasts au plus", () => {
  act(() => {
    toast.error("a");
    toast.error("a");
  });
  expect(texts()).toEqual(["a"]);
  act(() => {
    toast.error("b");
    toast.error("c");
    toast.error("d");
  });
  expect(texts()).toEqual(["b", "c", "d"]);
});

test("la zone de notifications existe avant les messages, pour les lecteurs d'écran", () => {
  expect(screen.getByRole("list", { name: "Notifications" }).getAttribute("aria-live")).toBe("polite");
  act(() => toast.error("Garmin ne répond pas"));
  expect(screen.getByRole("alert").textContent).toContain("Garmin ne répond pas");
});
