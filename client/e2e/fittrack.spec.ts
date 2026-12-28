import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.route("**/api/auth/me", (route) => route.fulfill({ status: 401, json: { message: "Sign in" } }));
  page.on("pageerror", (error) => console.error(error.message));
  await page.goto("/login");
  await page.getByRole("button", { name: "Try demo account" }).click();
  await expect(page.getByText("Plan week")).toBeVisible();
});
test("schedule a run and review reports", async ({ page }) => {
  await page.screenshot({ path: "test-results/dashboard.png" });
  await page.getByText("Plan week").click();
  await page.getByText("Schedule session").click();
  await expect(page.getByRole("heading", { name: "Outdoor run" })).toBeVisible();
  await page.goto("/progress");
  await page.getByText("Monthly report", { exact: true }).click();
  await expect(page.getByText("Monthly training report")).toBeVisible();
});
test("workout draft survives refresh", async ({ page }) => {
  await page.goto("/gym");
  await page.getByRole("button", { name: "Start routine" }).first().click();
  await page.getByLabel("Workout title").fill("Saved workout");
  await page.getByLabel("Mark set 1 complete").first().click();
  await page.waitForTimeout(3000);
  await page.goto("/gym");
  await page.getByText("Resume workout", { exact: true }).click();
  await expect(page.getByLabel("Workout title")).toHaveValue("Saved workout");
  await page.getByRole("button", { name: "Finish", exact: true }).click();
  await expect(page.getByText("Workout saved.", { exact: true })).toBeVisible();
});
test("mobile interval run, draft and offline shell", async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/running");
  await page.getByText("Simulate Test Run").waitFor();
  await page.screenshot({ path: "test-results/running.png", fullPage: true });
  await page.getByText("Field tests", { exact: true }).click();
  await page.getByLabel("Test protocol").selectOption("Sprint");
  await expect(page.getByLabel("Sprint distance (m)")).toBeVisible();
  await page.getByText("GPS Run", { exact: true }).click();
  await page.getByRole("radio", { name: "Intervals" }).click();
  await page.getByText("Simulate Test Run").click();
  await page.waitForTimeout(3600);
  await page.reload();
  await page.getByText("Resume run", { exact: true }).click();
  await page.waitForTimeout(2400);
  await page.getByText("Finish & Save Run").click();
  await expect(page.getByText("Share run card")).toBeVisible();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.goto("/dashboard");
  await expect(page.getByText("Plan week")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
