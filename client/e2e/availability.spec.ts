import { test, expect } from "@playwright/test";
test("a delayed account check does not interrupt demo login",async ({page})=>{
  let finish!:()=>void;
  const waiting = new Promise<void>(resolve=>{finish=resolve});
  await page.route("**/api/auth/me",async r=>{
    await waiting;
    await r.fulfill({status:401,json:{}});
  });
  await page.goto("/login",{waitUntil:"domcontentloaded"});
  await page.getByRole("button",{name:/Instant Demo Login/}).click();
  await expect(page.getByText("Gym Sessions",{exact:true})).toBeVisible();
  const reply=page.waitForResponse("**/api/auth/me");
  finish();
  await reply;
  await page.reload({waitUntil:"domcontentloaded"});
  await expect(page.getByText("Gym Sessions",{exact:true})).toBeVisible();
});
