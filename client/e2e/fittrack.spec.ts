import { test, expect } from "@playwright/test";

for (const width of [1440, 390]) {
  test("introduction, login and dashboard at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 940 });
    await page.route("**/api/auth/me", (r) => r.fulfill({ status: 401, json: {} }));
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /train smarter/i })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(950);
    await page.screenshot({ path: "test-results/intro" + width + ".png" });
    await expect(page.locator("header a[href='/login']")).toBeInViewport();
    await page.locator("header a[href='/login']").click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText("Password Login")).toBeVisible();
    await page.waitForTimeout(600);
    await page.screenshot({ path: "test-results/login" + width + ".png" });
    await page.getByRole("button", { name: /Instant Demo Login/ }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText("Gym Sessions", { exact: true }).first()).toBeVisible();
    await page.waitForTimeout(500);
    await page.screenshot({ path: "test-results/dashboard" + width + ".png" });
  });
}
test("intro email is passed to login without appearing in the URL", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.getByPlaceholder(/email address to start/).fill("athlete@example.com");
  await page.getByRole("button", { name: "Continue to Login" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByLabel("Email or Username", { exact: true })).toHaveValue("athlete@example.com");
  await page.getByRole("button", { name: "Quick Email" }).click();
  await expect(page.getByPlaceholder("athlete@fittrack.com")).toHaveValue("athlete@example.com");
});
test("mobile feature links and training previews", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.getByRole("link", { name: /GPS running Trace/ }).click();
  await expect(page.getByText("Outdoor GPS Route Tracker")).toBeVisible();
  await page.getByRole("button", { name: "Pause Simulation" }).click();
  await expect(page.getByText("Resume Route")).toBeVisible();
  await page.getByRole("button", { name: "Yo-Yo test" }).click();
  await page.getByText("Start Beep Test").click();
  await expect(page.getByText("Halt Shuttle")).toBeVisible();
  await page.getByRole("button", { name: "Strength training" }).click();
  await page.getByRole("button", { name: "Increase weight" }).click();
  await expect(page.getByText("85.0", { exact: false }).first()).toBeVisible();
  await page.getByRole("button", { name: "Month 03" }).click();
  await expect(page.getByText("Choose the next goal")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
