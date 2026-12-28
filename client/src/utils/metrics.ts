import type { RoutePoint, WorkoutSet, Run } from "../types";

/**
 * Epley estimated one-rep max.
 * Returns weight directly for 1-rep sets.
 */
export function epley1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

/**
 * Compute total lifted volume in kg across completed sets.
 */
export function calculateVolume(sets: Array<{ weightKg: number; reps: number; completed?: boolean }>): number {
  return Math.round(
    sets.reduce((sum, s) => {
      if (s.completed === false) return sum;
      return sum + Math.max(0, s.weightKg) * Math.max(0, s.reps);
    }, 0)
  );
}

/**
 * Compute pace in seconds per kilometre from distance in metres and duration in seconds.
 */
export function paceSecPerKm(meters: number, seconds: number): number {
  if (meters <= 0 || seconds <= 0) return 0;
  return seconds / (meters / 1000);
}

import { route, haversineMeters, timeAt, bestSegments, records } from "../../../server/src/utils/route.ts";
export { haversineMeters, bestSegments, records };
export const filterAndMeasureRoute = (points: RoutePoint[]) => route(points);
export interface RunSplit {
  splitNumber: number;
  distanceLabel: string;
  paceSecPerKm: number;
  paceFormatted: string;
  elapsedSeconds: number;
}

export function computeRunSplits(
  points: RoutePoint[],
  totalSeconds: number,
  totalDistanceKm: number,
  units: "metric" | "imperial" = "metric"
): RunSplit[] {
  const splitTargetMeters = units === "imperial" ? 1609.34 : 1000;
  const unitLabel = units === "imperial" ? "mi" : "km";

  if (!points || points.length < 2 || totalDistanceKm <= 0 || totalSeconds <= 0) {
    if (totalDistanceKm <= 0 || totalSeconds <= 0) return [];
    const avgPace = paceSecPerKm(totalDistanceKm * 1000, totalSeconds);
    return [
      {
        splitNumber: 1,
        distanceLabel: `${convertDistance(totalDistanceKm, units).toFixed(2)} ${unitLabel}`,
        paceSecPerKm: avgPace,
        paceFormatted: formatPaceFromSec(avgPace, units),
        elapsedSeconds: totalSeconds,
      },
    ];
  }

  const { samples, timed } = route(points);
  if (!timed) return computeRunSplits([], totalSeconds, totalDistanceKm, units);
  const end = samples[samples.length - 1].d;
  const splits: RunSplit[] = [];
  for (let start = 0; start < end; start += splitTargetMeters) {
    const finish = Math.min(start + splitTargetMeters, end);
    if (finish - start < 1 && start > 0) break;
    const elapsed = timeAt(samples, finish);
    const pace = paceSecPerKm(finish - start, elapsed - timeAt(samples, start));
    splits.push({
      splitNumber: splits.length + 1,
      distanceLabel: ((finish - start) / splitTargetMeters).toFixed(2) + " " + unitLabel,
      paceSecPerKm: pace,
      paceFormatted: formatPaceFromSec(pace, units),
      elapsedSeconds: Math.round(elapsed),
    });
  }
  return splits;
}

export function formatPaceFromSec(secPerKm: number, units: "metric" | "imperial" = "metric"): string {
  if (!secPerKm || !Number.isFinite(secPerKm) || secPerKm <= 0) {
    return units === "imperial" ? "--:-- /mi" : "--:-- /km";
  }
  const adjusted = units === "imperial" ? secPerKm * 1.60934 : secPerKm;
  const mins = Math.floor(adjusted / 60);
  const secs = Math.round(adjusted % 60);
  const normalizedMins = secs === 60 ? mins + 1 : mins;
  const normalizedSecs = secs === 60 ? 0 : secs;
  return `${normalizedMins}:${String(normalizedSecs).padStart(2, "0")} /${units === "imperial" ? "mi" : "km"}`;
}

export function convertWeight(kg: number, units: "metric" | "imperial"): number {
  if (units === "imperial") return Math.round(kg * 2.20462 * 10) / 10;
  return Math.round(kg * 10) / 10;
}

export function toKg(displayWeight: number, units: "metric" | "imperial"): number {
  if (units === "imperial") return Math.round((displayWeight / 2.20462) * 10) / 10;
  return displayWeight;
}

export function formatWeight(kg: number, units: "metric" | "imperial" = "metric"): string {
  const val = convertWeight(kg, units);
  return `${val.toLocaleString()} ${units === "imperial" ? "lb" : "kg"}`;
}

export function convertDistance(km: number, units: "metric" | "imperial"): number {
  if (units === "imperial") return Math.round(km * 0.621371 * 100) / 100;
  return Math.round(km * 100) / 100;
}

export function formatDistance(km: number, units: "metric" | "imperial" = "metric"): string {
  const val = convertDistance(km, units);
  return `${val.toFixed(2)} ${units === "imperial" ? "mi" : "km"}`;
}

export function computeTopSetSummary(sets: WorkoutSet[]): string {
  if (!sets || sets.length === 0) return "No sets logged";
  let best = sets[0];
  let best1RM = epley1RM(best.weightKg, best.reps);
  for (const s of sets) {
    const score = epley1RM(s.weightKg, s.reps);
    if (score > best1RM) {
      best1RM = score;
      best = s;
    }
  }
  const exName = best.exercise?.name || "Top Set";
  return `${exName} ${best.weightKg} kg × ${best.reps}`;
}

export function computeBestRunDistances(runs: Run[]): {
  fastest1kSec: number | null;
  fastest3kSec: number | null;
  halfSec: number | null;
  fastest5kSec: number | null;
  fastest10kSec: number | null;
  longestKm: number;
} {
  const best: Record<number, number> = {};
  let longestKm = 0;
  for (const r of runs) {
    if (r.simulated || r.notes?.includes("(simulated)")) continue;
    longestKm = Math.max(longestKm, r.distanceKm);
    const times = r.bests ?? bestSegments(r.routePoints || []);
    for (const distance of records) {
      const time = times[distance] ?? (r.distanceKm === distance ? r.durationSeconds : null);
      if (time && (!best[distance] || best[distance] > time)) best[distance] = time;
    }
  }
  return {
    fastest1kSec: best[1] ?? null,
    fastest3kSec: best[3] ?? null,
    fastest5kSec: best[5] ?? null,
    fastest10kSec: best[10] ?? null,
    halfSec: best[21.0975] ?? null,
    longestKm,
  };
}
