import { test, expect } from "@playwright/test";
test("classic gym, GPS, Yo-Yo IR1, progress and profile screens", async ({page})=>{
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on("pageerror", e=>errors.push(e.message));
  await page.goto("/login",{waitUntil:"domcontentloaded"});
  await page.getByRole("button",{name:/Instant Demo Login/}).click();
  await expect(page.getByText("Gym Sessions",{exact:true})).toBeVisible();
  for(const [url, title] of [
    ["/gym","Workout Plans & Exercises"],
    ["/running","Real GPS Running Tracker"],
    ["/progress","Progress & Performance"],
    ["/profile","ATHLETE PROFILE"],
    ["/settings","Application Settings"]
  ]){
    await page.goto(url,{waitUntil:"domcontentloaded"});
    await expect(page.getByText(title,{exact:true}).first()).toBeVisible();
    if (url==="/running") {
      await page.getByRole("button",{name:/Yo-Yo Test/}).first().click();
      await expect(page.getByText("Yo-Yo Intermittent Recovery Test",{exact:true})).toBeVisible();
    }
  }
  expect(errors).toEqual([]);
});
