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
  await expect(page.getByText(/Approximate location/)).toBeVisible();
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

test("granted location follows changing fixes and reconnects after a hidden browser tab", async ({
  page,
  context,
}) => {
  await page.route(provider, (route) => route.fulfill(tile));
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 28.61, longitude: 77.23, accuracy: 130 });
  await openTracker(page);
  await expect(page.getByText(/Approximate location/)).toBeVisible();
  await expect(page.locator(".leaflet-overlay-pane path").last()).toBeVisible();
  await context.setGeolocation({ latitude: 28.611, longitude: 77.23, accuracy: 5 });
  await expect(page.getByText(/Location found.*5 m/)).toBeVisible();
  await page.getByText("START GPS RUN").click();
  await expect(page.getByText(/GPS tracking/)).toBeVisible();
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { value: true, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    const before = Date.now();
    Date.now = () => before + 22000;
    Object.defineProperty(document, "hidden", { value: false, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.getByText(/GPS was interrupted/)).toBeVisible();
  await page.getByTitle("Reset run").click();
  await expect(page.getByText("Locate Me")).toBeVisible();
});

for (const platform of ["Android", "iPhone"]) {
  test(
    platform + " replays background samples in order and stops native tracking on pause and finish",
    async ({ page }) => {
      await page.route(provider, (route) => route.fulfill(tile));
      await page.addInitScript((platform) => {
        let active = "";
        let timestamp = 0;
        const pending: object[] = [];
        const push = (n: number) =>
          pending.push({
            latitude: 28.6 + n * 0.00003,
            longitude: 77.2,
            accuracy: 4,
            timestamp: timestamp + 1000 * n,
          });
        const channel = {
          onmessage: null as ((e: { data: string }) => void) | null,
          postMessage(value: string) {
            const [cmd, id] = value.split(":");
            if (cmd === "start") {
              active = id;
              timestamp = Date.now();
              push(0);
              document.documentElement.dataset.gps = "started";
            }
            if (cmd === "stop" && active === id) {
              document.documentElement.dataset.gps = "stopped";
              active = "";
            }
            if (cmd === "read") {
              const batch = { id, points: pending.splice(0), error: id === active ? 0 : 3 };
              if (platform === "Android") channel.onmessage?.({ data: JSON.stringify(batch) });
              else return Promise.resolve(batch);
            }
          },
        };
        Object.assign(
          window,
          platform === "Android"
            ? { FitTrackGPS: channel }
            : { webkit: { messageHandlers: { FitTrackGPS: channel } } }
        );
        window.addEventListener("background-route", () => {
          Object.defineProperty(document, "hidden", { value: true, configurable: true });
          document.dispatchEvent(new Event("visibilitychange"));
          for (let i = 1; i <= 20; i++) push(i);
          const now = Date.now;
          Date.now = () => now() + 21000;
          Object.defineProperty(document, "hidden", { value: false, configurable: true });
          document.dispatchEvent(new Event("visibilitychange"));
        });
      }, platform);
      await openTracker(page);
      await page.getByText("START GPS RUN").click();
      await expect(page.getByText(/GPS tracking/)).toBeVisible();
      await page.evaluate(() => window.dispatchEvent(new Event("background-route")));
      await expect(page.getByText("0.07", { exact: true })).toBeVisible();
      await expect(page.getByText(/GPS was interrupted/)).toHaveCount(0);
      await page.getByText("PAUSE RUN").click();
      await expect(page.locator("html")).toHaveAttribute("data-gps", "stopped");
      await page.getByText("RESUME RUN").click();
      await expect(page.locator("html")).toHaveAttribute("data-gps", "started");
      await page.getByText("FINISH RUN", { exact: true }).click();
      await page.getByText("Finish Run", { exact: true }).click();
      await expect(page.locator("html")).toHaveAttribute("data-gps", "stopped");
    }
  );
}
