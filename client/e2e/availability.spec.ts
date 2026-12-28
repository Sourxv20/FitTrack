import { test, expect } from "@playwright/test";
test("a slow cloud startup cannot interrupt demo mode", async ({ page }) => {
  await page.route("**/api/ready", (r) =>
    r.fulfill({ status: 503, json: { accounts: false, codes: false } })
  );
  let finish!: () => void;
  const waiting = new Promise<void>((resolve) => {
    finish = resolve;
  });
  await page.route("**/api/auth/me", async (r) => {
    await waiting;
    await r.fulfill({ status: 401, json: { message: "Sign in" } });
  });
  await page.goto("/login");
  await expect(page.getByText(/Accounts and cloud sync/)).toBeVisible();
  await page.getByRole("button", { name: "Try demo account" }).click();
  await expect(page.getByText("Plan week")).toBeVisible();
  const reply = page.waitForResponse("**/api/auth/me");
  finish();
  await reply;
  await page.getByText("Plan week").click();
  await expect(page.getByText("Schedule session")).toBeVisible();
});
