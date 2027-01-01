import { readFix, measureStep } from "../src/utils/gps.ts";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  epley1RM,
  calculateVolume,
  paceSecPerKm,
  haversineMeters,
  filterAndMeasureRoute,
  computeRunSplits,
  formatPaceFromSec,
  convertWeight,
  convertDistance,
} from "../src/utils/metrics.ts";

describe("FitTrack metric & GPS calculations", () => {
  it("computes Epley estimated 1RM accurately", () => {
    assert.equal(epley1RM(100, 1), 100);
    assert.equal(epley1RM(100, 5), 116.7);
    assert.equal(epley1RM(82.5, 6), 99);
    assert.equal(epley1RM(0, 8), 0);
  });

  it("computes workout volume over completed sets only", () => {
    const sets = [
      { weightKg: 80, reps: 8, completed: true },
      { weightKg: 82.5, reps: 6, completed: true },
      { weightKg: 100, reps: 10, completed: false },
    ];
    assert.equal(calculateVolume(sets), 80 * 8 + 82.5 * 6);
  });

  it("computes pace in seconds per kilometre", () => {
    assert.equal(paceSecPerKm(5000, 1500), 300);
    assert.equal(formatPaceFromSec(300, "metric"), "5:00 /km");
    assert.equal(paceSecPerKm(0, 100), 0);
  });

  it("filters out inaccurate (>30m) and physically impossible GPS jumps", () => {
    const t0 = 1700000000000;
    const points = [
      { latitude: 28.6129, longitude: 77.2295, accuracy: 8, timestamp: t0, pointIndex: 0 },
      // Poor accuracy (>30m) -> rejected
      { latitude: 28.6135, longitude: 77.2305, accuracy: 48, timestamp: t0 + 5000, pointIndex: 1 },
      // Valid ~111m north in 30s (~3.7 m/s) -> accepted
      { latitude: 28.6139, longitude: 77.2295, accuracy: 10, timestamp: t0 + 30000, pointIndex: 2 },
      // Impossible GPS teleport (+0.05 deg ~5.5 km in 2s) -> rejected
      { latitude: 28.6639, longitude: 77.2295, accuracy: 5, timestamp: t0 + 32000, pointIndex: 3 },
      // Valid ~111m further north in 30s -> accepted
      { latitude: 28.6149, longitude: 77.2295, accuracy: 12, timestamp: t0 + 60000, pointIndex: 4 },
    ];

    const res = filterAndMeasureRoute(points);
    assert.equal(res.acceptedPoints.length, 3);
    const expected =
      haversineMeters(28.6129, 77.2295, 28.6139, 77.2295) + haversineMeters(28.6139, 77.2295, 28.6149, 77.2295);
    assert.ok(Math.abs(res.distanceMeters - expected) < 0.2);
  });

  it("computes per-kilometre splits and unit conversions", () => {
    assert.equal(convertWeight(100, "imperial"), 220.5);
    assert.equal(convertDistance(10, "imperial"), 6.21);

    const t0 = 1700000000000;
    // Create ~2.1 km straight north (~0.019 deg lat) over 630s
    const pts = Array.from({ length: 22 }).map((_, i) => ({
      latitude: 28.6 + i * 0.0009,
      longitude: 77.2,
      accuracy: 5,
      timestamp: t0 + i * 30000,
      pointIndex: i,
    }));
    const splits = computeRunSplits(pts, 630, 2.1, "metric");
    assert.ok(splits.length >= 2);
    assert.equal(splits[0].splitNumber, 1);
  });
});

it("uses recorded times for unequal kilometre splits", () => {
  const pts = Array.from({ length: 21 }, (_, i) => ({
    latitude: (i * 100.01 * 180) / (6371000 * Math.PI),
    longitude: 0,
    pointIndex: i,
    timestamp: 1700000000000 + (i <= 10 ? i * 24000 : 240000 + (i - 10) * 36000),
  }));
  assert.deepEqual(
    computeRunSplits(pts, 600, 2).map((s) => s.paceFormatted),
    ["4:00 /km", "6:00 /km"]
  );
});

describe("Live GPS", () => {
  it("ignores stale, imprecise and invalid browser coordinates", () => {
    const fix = (latitude = 28, accuracy = 6, timestamp = 20000) =>
      readFix({ timestamp, coords: { latitude, longitude: 77, accuracy } } as GeolocationPosition, 20000);
    assert.equal(fix(28, 31), null);
    assert.equal(fix(28, 5, 9999), null);
    assert.equal(fix(-95), null);
    assert.equal(fix(12, NaN), null);
    assert.equal(fix()?.accuracy, 6);
  });

  it("filters noise and jumps, retaining sub-5m strides and splitting pauses", () => {
    const p = { latitude: 28, longitude: 77, timestamp: 10000, accuracy: 5, pointIndex: 0, segment: 1 };
    const step = (delta: number, timestamp = 11000, segment = 1) =>
      measureStep(p, { ...p, latitude: p.latitude + delta, timestamp, segment, pointIndex: 1 });
    assert.equal(step(0.00001), 0);
    assert.equal(step(0.0001), null);
    assert.equal(step(0.00003, 9999), null);
    assert.equal(step(0.05, 16000, 2), 0);
    const meters = step(0.00003)!;
    assert.ok(meters > 3.3 && meters < 3.4);
  });
});
