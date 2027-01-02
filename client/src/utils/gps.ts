import type { RoutePoint } from "../types";
import { haversineMeters } from "./metrics.ts";

export const MAX_ACCURACY_METERS = 30;
export const SIGNAL_TIMEOUT_MS = 15000;

export function readFix(position: GeolocationPosition, now: number) {
  const fix = readPosition(position, now);
  return fix && fix.accuracy <= MAX_ACCURACY_METERS ? fix : null;
}

export function readPosition(position: Pick<GeolocationPosition, "coords" | "timestamp">, now: number) {
  const { latitude, longitude, accuracy, altitude, speed } = position.coords;
  const timestamp = Math.round(position.timestamp);
  if (
    ![latitude, longitude, accuracy, timestamp].every(Number.isFinite) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180 ||
    accuracy < 0 ||
    now - timestamp > 10000 ||
    timestamp > now + 1000
  )
    return null;
  return {
    latitude,
    longitude,
    accuracy: Math.max(1, accuracy),
    timestamp,
    altitude: Number.isFinite(altitude) ? altitude : null,
    speed: speed != null && Number.isFinite(speed) && speed >= 0 ? speed : null,
  };
}

// Compare against the last recorded point so small steps accumulate beyond the noise floor.
export function measureStep(last: RoutePoint | undefined, point: RoutePoint) {
  if (!last) return 0;
  const dt = Number(point.timestamp) - Number(last.timestamp);
  if (dt <= 0) return null;
  if (point.segment !== last.segment) return 0;
  const meters = haversineMeters(last.latitude, last.longitude, point.latitude, point.longitude);
  const noise = Math.max(1.5, Math.max(last.accuracy ?? 0, point.accuracy ?? 0) * 0.35);
  if (meters < noise) return 0;
  if (meters * 1000 > 9.5 * dt) return null;
  return meters;
}
