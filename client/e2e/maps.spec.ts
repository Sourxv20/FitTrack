import { expect, test, type Page } from "@playwright/test";

test.use({ serviceWorkers: "block", viewport: { width: 390, height: 840 } });
test.setTimeout(60000);

async function openTracker(page: Page) {
  await page.goto("/login", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /Instant Demo Login/ }).click();
  await page.waitForURL("**/dashboard");
  await page.goto("/running", { waitUntil: "domcontentloaded" });
  await expect(page.getByLabel("Running map")).toBeVisible();
}

const tile = {
  contentType: "image/svg+xml",
  body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#efe"/></svg>',
};
const provider = /tile\.openstreetmap\.org|server\.arcgisonline\.com/;

test("mobile layer switching, zoom, retry and denied location", async ({ page }) => {
  let offline = true;
  await page.route(provider, (route) => {
    if (offline) return route.abort();
    if (route.request().url().includes("World_Topo_Map/MapServer/tile/16/"))
      return route.fulfill({ status: 404 });
    return route.fulfill(tile);
  });
  await page.addInitScript(() => {
    navigator.geolocation.watchPosition = (_, fail) => {
      setTimeout(() => fail?.({ code: 1 } as GeolocationPositionError), 10);
      return 1;
    };
  });
  await openTracker(page);
  await expect(page.getByText(/tiles failed/)).toBeVisible();
  offline = false;
  await page.getByText("Retry", { exact: true }).click();
  await expect(page.locator(".leaflet-tile-loaded").first()).toBeVisible();
  await page.getByLabel("Map preview location").selectOption("nyc");
  await page.getByTitle("Zoom in").click();
  for (const [label, url] of [
    ["Satellite", "World_Imagery"],
    ["Topo", "World_Topo_Map/MapServer/tile/15/"],
    ["Street", "tile.openstreetmap.org"],
  ]) {
    const button = page.getByRole("button", { name: label, exact: true });
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".leaflet-tile-loaded").first()).toHaveAttribute("src", new RegExp(url));
  }
  await page.getByText("START GPS RUN").click();
  await expect(page.getByText(/Location blocked/)).toBeVisible();
  await expect(page.getByText("START GPS RUN")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
});

test("precise GPS only, pause without bridging and saved routes on every layer", async ({ page }) => {
  await page.route(provider, (route) => route.fulfill(tile));
  await page.addInitScript(() => {
    let active: PositionCallback | undefined;
    navigator.geolocation.watchPosition = (cb, _, opts) => {
      if (!opts?.enableHighAccuracy || opts.maximumAge !== 0) throw new Error("Expected fresh GPS fixes");
      active = cb;
      return 0;
    };
    navigator.geolocation.clearWatch = () => {
      active = undefined;
    };
    window.addEventListener("test-position", (evt) => active?.((evt as CustomEvent).detail));
  });
  await openTracker(page);
  const fix = async (latitude: number, age: number, accuracy = 4) =>
    page.evaluate(
      ({ latitude, age, accuracy }) => {
        window.dispatchEvent(
          new CustomEvent("test-position", {
            detail: { coords: { latitude, longitude: 77.2, accuracy }, timestamp: Date.now() - age },
          })
        );
      },
      { latitude, age, accuracy }
    );
  await page.getByText("Locate Me").click();
  await fix(28.6, 0);
  await expect(page.getByText(/Location found/)).toBeVisible();
  await page.getByText("START GPS RUN").click();
  await fix(28, 0, 120);
  await expect(page.getByText(/Weak or stale/)).toBeVisible();
  await fix(28.6, 5500);
  await expect(page.getByText(/GPS tracking.*4 m/)).toBeVisible();
  await fix(28.60003, 4500);
  await fix(28.60006, 3500);
  await expect(page.getByText("0.01", { exact: true })).toBeVisible();
  await page.getByText("PAUSE RUN").click();
  await fix(30, 3000);
  await page.getByText("RESUME RUN").click();
  await fix(28.601, 2000);
  await fix(28.60103, 1000);
  await expect(page.getByText("0.01", { exact: true })).toBeVisible();
  await page.waitForTimeout(1200);
  await page.getByText("FINISH RUN", { exact: true }).click();
  await page.getByText("Finish Run", { exact: true }).click();
  await expect(page.getByText(/Recorded 5 GPS/)).toBeVisible();
  await page.getByText("Save Run to History").click();
  await page.getByText("View Map Route").first().click();
  const map = page.getByLabel("Saved route map");
  await expect(map).toBeVisible();
  for (const name of ["Satellite", "Topo", "Street"]) {
    const button = page.getByTitle("Switch to " + name + " View").last();
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(map.locator(".leaflet-tile-loaded").first()).toBeVisible();
    await expect(map.locator("path").first()).toHaveAttribute("d", /M.*M/);
  }
});
