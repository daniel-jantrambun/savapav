// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, test } from "vitest";
import { ActivityList } from "./ActivityList";
import type { Activity } from "./api";

const activity = (over: Partial<Activity>): Activity => ({
  id: "a1",
  sport: "running",
  sub_sport: null,
  category: "run",
  start_time: "2026-12-20T09:30:00",
  duration_s: 3000,
  distance_m: 10000,
  elevation_gain_m: null,
  avg_hr: 150.4,
  max_hr: null,
  avg_power: null,
  hidden: false,
  multisport: null,
  ...over,
});
const show = (activities: Activity[]) =>
  render(
    <MemoryRouter>
      <ActivityList activities={activities} />
    </MemoryRouter>,
  );
afterEach(cleanup);

test("liste vide", () => {
  show([]);
  expect(screen.getByText("Aucune activité.")).toBeTruthy();
});

test("chaque activité : lien, distance, allure et fréquence cardiaque si elles existent", () => {
  show([
    activity({ id: "fit:1", hidden: true }),
    activity({ id: "2", category: "gym", sport: "training", distance_m: null }),
    activity({ id: "3", category: "gym", sport: "training", distance_m: 100, avg_hr: null }),
    activity({
      id: "4",
      category: "swim",
      sport: "swimming",
      avg_hr: null,
      distance_m: 1500,
      multisport: { kind: "triathlon", position: 1, count: 3, parts: [] },
    }),
  ]);
  const links = screen.getAllByRole("link");
  expect(links[0].getAttribute("href")).toBe("/activites/fit%3A1");
  expect(links[0].textContent).toContain("Cachée");
  expect(links[0].textContent).toContain("10 km · 50:00");
  expect(links[0].textContent).toContain("5:00/km · 150 bpm");
  expect(links[1].textContent).toContain("50:00150 bpm");
  expect(links[3].textContent).toMatch(/Triathlon 1\/3/);
});
