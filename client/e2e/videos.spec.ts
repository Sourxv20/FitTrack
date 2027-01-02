import { test, expect } from "@playwright/test";
import { FULL_EXERCISE_CATALOG } from "../src/data/exerciseCatalog";
import { defaultWorkoutPlans } from "../src/data/defaultGymData";
import { getExerciseDemo } from "../src/data/exerciseDemos";
import videos from "../src/data/exerciseVideos.json" with { type: "json" };

test("every catalog entry and workout plan resolves to its own YouTube demo", () => {
  const byId = new Map(FULL_EXERCISE_CATALOG.map((ex) => [ex.id, ex]));
  expect(byId.size).toBe(FULL_EXERCISE_CATALOG.length);
  expect(Object.keys(videos).sort()).toEqual([...byId.keys()].sort());
  const exercisesByVideo = new Map<string, string>();
  for (const ex of FULL_EXERCISE_CATALOG) {
    const demo = getExerciseDemo(ex);
    expect(demo?.id, ex.name).toMatch(/^[\w-]{11}$/);
    expect(demo?.channel).toBeTruthy();
    expect(ex.videoUrl).toBe("https://www.youtube.com/embed/" + demo!.id);
    const previous = exercisesByVideo.get(demo!.id);
    if (previous) expect(previous).toBe(ex.name);
    exercisesByVideo.set(demo!.id, ex.name);
  }
  for (const plan of defaultWorkoutPlans)
    for (const step of plan.exercises) {
      expect(byId.has(step.exerciseId)).toBe(true);
      expect(getExerciseDemo({ ...step.exercise, videoUrl: null })).toEqual(
        getExerciseDemo(byId.get(step.exerciseId)!)
      );
    }
  expect(getExerciseDemo({ id: "custom", videoUrl: "https://youtu.be/rT7DgCr-3pg" })?.id).toBe("rT7DgCr-3pg");
  expect(
    getExerciseDemo({ id: "custom", videoUrl: "https://youtube.com.example.org/embed/rT7DgCr-3pg" })
  ).toBeUndefined();
});

test("video tab in the gym and workout loads the selected exercise on mobile", async ({ page }) => {
  test.setTimeout(50000);
  await page.setViewportSize({ width: 390, height: 840 });
  await page.route("https://www.youtube.com/embed/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<p>Demo</p>" })
  );
  await page.goto("/login", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /Instant Demo Login/ }).click();
  await page.waitForURL("**/dashboard");
  await page.goto("/gym", { waitUntil: "domcontentloaded" });
  await page.getByPlaceholder(/Search exercise/).fill("Wide-Grip Seated Cable Row");
  await page.getByRole("button", { name: "View Technique" }).click();
  const video = page.getByRole("button", { name: "Video Demo" });
  const iframe = page.locator("iframe[title$='video demonstration']");
  async function check(id: string) {
    const clip = getExerciseDemo({ id })!;
    await expect(iframe).toBeVisible();
    await expect(iframe).toHaveAttribute(
      "src",
      "https://www.youtube.com/embed/" + clip.id + "?playsinline=1&rel=0"
    );
    await expect(page.getByRole("link", { name: "Watch on YouTube" })).toHaveAttribute(
      "href",
      "https://www.youtube.com/watch?v=" + clip.id
    );
    await expect(page.getByText(clip.channel!, { exact: true })).toBeVisible();
  }
  await expect(iframe).toHaveCount(0);
  await video.click();
  await check("wide-grip-cable-row");
  await page.getByRole("button", { name: "Biomechanical Motion" }).click();
  await expect(iframe).toHaveCount(0);
  await page.goto("/gym/workout/monday", { waitUntil: "domcontentloaded" });
  await video.click();
  const plan = defaultWorkoutPlans.find((p) => p.id === "monday")!;
  await check(plan.exercises[0].exerciseId);
  await page.getByTitle("Next exercise").click();
  await check(plan.exercises[1].exerciseId);
  await page.getByRole("button", { name: "Animation", exact: true }).click();
  await expect(iframe).toHaveCount(0);
});
