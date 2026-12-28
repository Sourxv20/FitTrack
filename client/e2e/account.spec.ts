import { test, expect } from "@playwright/test";
test("account queue syncs exactly once and stays separate from demo", async ({ page, context }) => {
  test.skip(!process.env.FT_E2E_EMAIL, "Requires isolated Postgres");
  await page.goto("/login");
  await page.getByPlaceholder("athlete@fittrack.app").fill(process.env.FT_E2E_EMAIL!);
  await page.locator("input[type=password]").fill(process.env.FT_E2E_PASSWORD!);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText("Plan week")).toBeVisible();
  await page.goto("/gym/workout/custom?exerciseId=bench-press");
  await page.getByLabel("Mark set 1 complete").click();
  await page.getByLabel("Workout title").fill("Offline session");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.getByRole("button", { name: "Finish", exact: true }).click();
  await expect(page.getByText(/Workout stored on device/)).toBeVisible();
  await page.goto("/dashboard");
  await expect(page.getByText(/awaiting sync/)).toBeVisible();
  const sync = page.waitForResponse(
    (resp) => resp.url().endsWith("/workouts/sessions") && resp.request().method() === "POST"
  );
  await context.setOffline(false);
  expect((await sync).status()).toBe(201);
  await expect(page.getByText(/awaiting sync/)).toHaveCount(0);
  const history = await page.request.get("/api/workouts/history");
  expect((await history.json()).data).toHaveLength(1);
  await page.getByText("Plan week").click();
  const saved = page.waitForResponse((res) => res.url().endsWith("/library") && res.request().method() === "PUT");
  await page.getByText("Schedule session").click();
  expect((await saved).ok()).toBeTruthy();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Outdoor run" })).toBeVisible();
  await page.goto("/login");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("button", { name: "Sign out" })).toHaveCount(0);
  await page.getByText("Try demo account").click();
  await expect(page.getByText("Plan week")).toBeVisible();
  await expect(page.getByText("Offline session")).toHaveCount(0);
});
