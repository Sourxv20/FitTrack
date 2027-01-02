import { test, expect } from "@playwright/test";
import { FULL_EXERCISE_CATALOG } from "../src/data/exerciseCatalog";
import { motions, movementCues, type MotionId } from "../src/components/motion/profiles";
import { pose, timing, len, sub } from "../src/components/motion/pose";

test("every exercise has a finite articulated model with consistent arm lengths", () => {
  expect(Object.keys(motions).sort()).toEqual(FULL_EXERCISE_CATALOG.map((e) => e.id).sort());
  for (const id of Object.keys(motions) as MotionId[]) {
    expect(movementCues(id), id).toHaveLength(2);
    const unique = new Set<string>();
    for (let i = 0; i <= 24; i++) {
      const p = pose(id, i / 24);
      const ok = p.parts.every(
        (x) => [...x.a, ...x.b, x.r, x.width].every(Number.isFinite) && x.r > 0 && x.width > 0
      );
      if (!ok) throw new Error("Invalid geometry for " + id);
      for (let j = 0; j < 2; j++) {
        if (
          Math.abs(len(sub(p.elbows[j], p.shoulders[j])) - 32) > 0.01 ||
          Math.abs(len(sub(p.hands[j], p.elbows[j])) - 32) > 0.01
        )
          throw new Error("Arm length changed in " + id);
      }
      unique.add(JSON.stringify([p.hands, p.feet, p.S, p.knees, p.parts.map((v) => v.a)]));
    }
    if (!timing(id, 0).hold) expect(unique.size, id).toBeGreaterThan(3);
  }
});
test("floor contacts, lift paths and prescribed pauses", () => {
  for (const t of [0, 0.125, 0.25, 0.5, 0.75, 0.875, 1]) {
    for (const id of [
      "barbell-squat",
      "front-squat",
      "goblet-squat",
      "smith-squat",
      "paused-barbell-squat",
      "barbell-deadlift",
      "romanian-deadlift",
    ] as const) {
      const p = pose(id, t);
      const start = pose(id, 0);
      for (const side of [0,1]) expect(len(sub(p.feet[side], start.feet[side])), id).toBeLessThan(1e-6);
    }
    expect(pose("romanian-deadlift", t).hands[0][0]).toBeCloseTo(14, 1);
    expect(pose("plank", t).elbows[0][1]).toBeCloseTo(5, 1);
    expect(pose("side-plank", t).elbows[0][1]).toBeCloseTo(5, 1);
    expect(pose("push-ups", t).hands[0][1]).toBeCloseTo(5, 1);
    expect(pose("pull-ups", t).hands[0][1]).toBeCloseTo(219, 1);
  }
  expect(pose("barbell-squat", 0.5).H[1]).toBeLessThan(60);
  expect(pose("barbell-deadlift", 0).hands[0][1]).toBeCloseTo(21, 0);
  expect(pose("bench-press", 0.5).hands[0][1]).toBeLessThan(pose("bench-press", 0).hands[0][1] - 40);
  expect(pose("leg-press", 0.5).feet[0][1]).toBeLessThan(pose("leg-press", 0).feet[0][1] - 20);
  expect(pose("dead-bug", 0.25).feet[0][1]).toBeLessThan(pose("dead-bug", 0.25).feet[1][1]);
  for (const [id, start, end] of [
    ["tempo-bench-press", 3, 4],
    ["paused-barbell-squat", 1.7, 4.7],
  ] as const) {
    const { duration } = timing(id, 0);
    for (const second of [start + 0.01, (start + end) / 2, end - 0.01])
      expect(timing(id, second / duration).label).toBe("Pause");
  }
});
test("motion controls, reduced motion and exercise changes work on a phone viewport", async ({ page }) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/login", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /Instant Demo Login/ }).click();
  await page.waitForURL("**/dashboard");
  await page.goto("/gym", { waitUntil: "domcontentloaded" });
  await page.getByPlaceholder(/Search exercise/).fill("Barbell Back Squat");
  await page.getByText("View Technique", { exact: true }).first().click();
  const player = page.getByRole("region", { name: /movement demonstration/ });
  await expect(player).toBeVisible();
  const canvas = player.locator("canvas");
  const start = await canvas.screenshot();
  const slider = player.getByRole("slider");
  await slider.fill("500");
  expect(await canvas.screenshot()).not.toEqual(start);
  await player.getByTitle("Change viewing angle").click();
  await expect(player.getByText("Side", { exact: true })).toBeVisible();
  await player.getByLabel("Playback speed").click();
  await expect(player.getByLabel("Playback speed")).toHaveText("0.5×");
  await player.getByLabel("Restart motion").click();
  await expect(slider).toHaveValue("0");
  await player.getByLabel("Play motion").click();
  await expect(slider).not.toHaveValue("0");
  await player.getByLabel("Pause motion").click();
  await page.getByLabel("Close modal").click();
  await page.goto("/gym/workout/monday", { waitUntil: "domcontentloaded" });
  await expect(player).toHaveAccessibleName(/Barbell Bench Press/);
  await page.getByTitle("Next exercise").click();
  await expect(player).not.toHaveAccessibleName(/Barbell Bench Press/);
  expect(errors).toEqual([]);
});
