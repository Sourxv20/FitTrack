import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRunSchema } from "../src/validators/runValidators.js";
import { route, bestSegments } from "../src/utils/route.js";
const points = Array.from({ length: 21 }, (_, i) => ({
  latitude: (i * 100.01 * 180) / (6371000 * Math.PI),
  longitude: 0,
  accuracy: 5,
  pointIndex: i,
  timestamp: 1700000000000 + (i <= 10 ? i * 24000 : 240000 + (i - 10) * 36000),
}));
const run = {
  clientId: randomUUID(),
  durationSeconds: 600,
  distanceKm: 2,
  caloriesBurned: 120,
  avgPace: "5:00 /km",
  routePoints: points,
};
test("GPS timestamps, pause boundaries and true fastest segments", () => {
  const validated = createRunSchema.parse(run);
  assert.equal(validated.routePoints[0].timestamp?.getTime(), points[0].timestamp);
  assert.equal(bestSegments(points)[1], 240);
  const split = points.map((p, i) => ({
    ...p,
    segment: i < 10 ? 0 : 1,
    latitude: p.latitude + (i < 10 ? 0 : 1),
  }));
  assert.ok(Math.abs(route(split).distanceMeters - 1900) < 1);
  assert.throws(() => createRunSchema.parse({ ...run, routePoints: [{ ...points[0], timestamp: "bad" }] }));
});
test(
  "verified registration, session revocation, private data and offline retries",
  { skip: process.env.FT_TEST_DATABASE !== "1" },
  async () => {
    if (!/^postgresql:\/\/[^/]*@(127\.0\.0\.1|localhost):\d+\//.test(process.env.DATABASE_URL || ""))
      throw new Error("Local test database required");
    process.env.NODE_ENV = "test";
    process.env.RESEND_API_KEY = "";
    process.env.MAIL_FROM = "";
    const { default: app } = await import("../src/index.js");
    const { prisma } = await import("../src/config/prisma.js");
    const listener = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => listener.once("listening", resolve));
    const port = (listener.address() as { port: number }).port;
    const name = "test" + randomUUID().slice(0, 8),
      email = name + "@example.org";
    const password = "test-" + randomUUID();
    let cookie = "";
    const call = (path: string, data?: unknown, method = data ? "POST" : "GET") =>
      fetch("http://127.0.0.1:" + port + "/api" + path, {
        method,
        headers: { "content-type": "application/json", "x-fittrack": "1", cookie },
        body: data ? JSON.stringify(data) : undefined,
      });
    const info = console.info;
    let code = "";
    console.info = (...args: unknown[]) => {
      if (args[0] === "[local code]") code = String(args.at(-1));
    };
    try {
      assert.deepEqual(await (await call("/ready")).json(), { accounts: true, codes: true });
      assert.equal((await call("/auth/me")).status, 401);
      assert.equal((await call("/auth/code", { email, purpose: "register" })).status, 200);
      const payload = { name, username: name, password, confirmPassword: password, email, code };
      const res = await call("/auth/register", payload);
      assert.equal(res.status, 201);
      assert.match(res.headers.get("set-cookie") || "", /HttpOnly/);
      cookie = res.headers.get("set-cookie")!.split(";")[0];
      assert.equal((await call("/auth/register", payload)).status, 400);
      assert.equal((await call("/auth/me")).status, 200);
      assert.equal((await call("/runs", run)).status, 201);
      assert.equal((await call("/runs", run)).status, 200);
      const list = (await (await call("/runs")).json()) as any;
      assert.equal(list.data.length, 1);
      assert.equal(list.data[0].bests["1"], 240);
      const workout = {
        clientId: randomUUID(),
        title: "Custom routine",
        durationSeconds: 120,
        exercisesCompletedCount: 1,
        caloriesBurned: 0,
        sets: [
          {
            exerciseId: "custom-1",
            exercise: { name: "Carry", category: "Core" },
            weightKg: 5,
            reps: 4,
            effort: 7,
            setType: "drop",
            setNumber: 1,
          },
        ],
      };
      assert.equal((await call("/workouts/sessions", workout)).status, 201);
      assert.equal((await call("/workouts/sessions", workout)).status, 200);
      const item = {
        key: "calendar",
        value: { "2026-01-01": { path: "/running", name: "Outdoor run", detail: "GPS" } },
        revision: 0,
      };
      assert.equal((await call("/library", item, "PUT")).status, 200);
      assert.equal((await call("/library", item, "PUT")).status, 409);
      const exported = await (await call("/profile/export")).text();
      assert.doesNotMatch(exported, /passwordHash/);
      assert.match(exported, /Carry/);
      await call("/auth/logout", {});
      assert.equal((await call("/auth/me")).status, 401);
      const login = await call("/auth/login", { email: name, password });
      assert.equal(login.status, 200);
      cookie = login.headers.get("set-cookie")!.split(";")[0];
      await call("/auth/code", { email, purpose: "reset" });
      assert.equal(
        (await call("/auth/verify", { email, purpose: "reset", code, password: "change-" + password })).status,
        200
      );
      assert.equal((await call("/auth/me")).status, 401);
      assert.equal((await call("/auth/login", { email, password })).status, 401);
    } finally {
      console.info = info;
      listener.close();
      await prisma.user.deleteMany({ where: { email } });
      await prisma.$disconnect();
    }
  }
);
