import { RoutePoint, WorkoutSet, Run } from "../types";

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
export function calculateVolume(
  sets: Array<{ weightKg: number; reps: number; completed?: boolean }>
): number {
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

export function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Filter raw GPS points: accept only accuracy <= 30m and physically possible speed (<= 9.5 m/s ~ 34.2 km/h).
 */
export function filterAndMeasureRoute(points: RoutePoint[]): {
  acceptedPoints: RoutePoint[];
  distanceMeters: number;
} {
  if (!points || points.length === 0) {
    return { acceptedPoints: [], distanceMeters: 0 };
  }

  const acceptedPoints: RoutePoint[] = [];
  let distanceMeters = 0;

  for (const pt of points) {
    if (pt.accuracy != null && pt.accuracy > 30) {
      continue;
    }

    if (acceptedPoints.length === 0) {
      acceptedPoints.push(pt);
      continue;
    }

    const prev = acceptedPoints[acceptedPoints.length - 1];
    const segMeters = haversineMeters(prev.latitude, prev.longitude, pt.latitude, pt.longitude);

    const tPrev = prev.timestamp ? new Date(prev.timestamp).getTime() : 0;
    const tCurr = pt.timestamp ? new Date(pt.timestamp).getTime() : 0;
    const dtSec = tPrev && tCurr ? (tCurr - tPrev) / 1000 : 0;

    if (dtSec > 0) {
      const impliedMps = segMeters / dtSec;
      if (impliedMps > 9.5) {
        // Ignore physically impossible GPS teleport
        continue;
      }
    }

    distanceMeters += segMeters;
    acceptedPoints.push(pt);
  }

  return {
    acceptedPoints,
    distanceMeters: Math.round(distanceMeters * 10) / 10
  };
}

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
        elapsedSeconds: totalSeconds
      }
    ];
  }

  const splits: RunSplit[] = [];
  let accumMeters = 0;
  let splitStartDist = 0;
  let splitStartSec = 0;
  const totalMeasured = filterAndMeasureRoute(points).distanceMeters || totalDistanceKm * 1000;

  let covered = 0;
  for (let i = 1; i < points.length; i++) {
    const seg = haversineMeters(
      points[i - 1].latitude,
      points[i - 1].longitude,
      points[i].latitude,
      points[i].longitude
    );
    accumMeters += seg;
    covered += seg;

    const fraction = totalMeasured > 0 ? covered / totalMeasured : i / (points.length - 1);
    const estElapsed = Math.round(fraction * totalSeconds);

    if (accumMeters - splitStartDist >= splitTargetMeters) {
      const splitDist = accumMeters - splitStartDist;
      const splitTime = Math.max(1, estElapsed - splitStartSec);
      const secPerKm = paceSecPerKm(splitDist, splitTime);
      splits.push({
        splitNumber: splits.length + 1,
        distanceLabel: `1.00 ${unitLabel}`,
        paceSecPerKm: secPerKm,
        paceFormatted: formatPaceFromSec(secPerKm, units),
        elapsedSeconds: estElapsed
      });
      splitStartDist = accumMeters;
      splitStartSec = estElapsed;
    }
  }

  const remainingMeters = accumMeters - splitStartDist;
  if (remainingMeters >= 80 || splits.length === 0) {
    const splitTime = Math.max(1, totalSeconds - splitStartSec);
    const distUsed = Math.max(remainingMeters, totalDistanceKm * 1000 - splitStartDist, 100);
    const secPerKm = paceSecPerKm(distUsed, splitTime);
    const shownDist =
      units === "imperial" ? distUsed / 1609.34 : distUsed / 1000;
    splits.push({
      splitNumber: splits.length + 1,
      distanceLabel: `${shownDist.toFixed(2)} ${unitLabel}`,
      paceSecPerKm: secPerKm,
      paceFormatted: formatPaceFromSec(secPerKm, units),
      elapsedSeconds: totalSeconds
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
  fastest5kSec: number | null;
  fastest10kSec: number | null;
  longestKm: number;
} {
  let fastest1kSec: number | null = null;
  let fastest5kSec: number | null = null;
  let fastest10kSec: number | null = null;
  let longestKm = 0;

  for (const r of runs) {
    if (r.distanceKm > longestKm) longestKm = r.distanceKm;
    if (r.distanceKm <= 0 || r.durationSeconds <= 0) continue;
    const secPerKm = r.durationSeconds / r.distanceKm;
    if (r.distanceKm >= 1.0) {
      const est = Math.round(secPerKm * 1.0);
      if (fastest1kSec === null || est < fastest1kSec) fastest1kSec = est;
    }
    if (r.distanceKm >= 5.0) {
      const est = Math.round(secPerKm * 5.0);
      if (fastest5kSec === null || est < fastest5kSec) fastest5kSec = est;
    }
    if (r.distanceKm >= 10.0) {
      const est = Math.round(secPerKm * 10.0);
      if (fastest10kSec === null || est < fastest10kSec) fastest10kSec = est;
    }
  }

  return { fastest1kSec, fastest5kSec, fastest10kSec, longestKm };
}
