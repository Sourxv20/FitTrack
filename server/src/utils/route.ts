export interface Point {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  timestamp?: string | Date | number | null;
  segment?: number;
  elapsedMs?: number | null;
}
export function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number) {
  const r = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * r) / 2) ** 2 +
    Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lon2 - lon1) * r) / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(Math.min(1, a)));
}
export function route<T extends Point>(points: T[]) {
  const acceptedPoints: T[] = [];
  const samples = [{ d: 0, t: 0 }];
  let d = 0,
    t = 0,
    timed = true;
  for (const p of points) {
    if ((p.accuracy ?? 0) > 30) continue;
    const last = acceptedPoints.at(-1);
    if (last && (last.segment ?? 0) === (p.segment ?? 0)) {
      const meters = haversineMeters(last.latitude, last.longitude, p.latitude, p.longitude);
      const ms =
        p.elapsedMs != null && last.elapsedMs != null
          ? p.elapsedMs - last.elapsedMs
          : p.timestamp != null && last.timestamp != null
            ? new Date(p.timestamp).getTime() - new Date(last.timestamp).getTime()
            : NaN;
      if (meters < 1 || ms <= 0 || (meters * 1000) / ms > 9.5) continue;
      if (!Number.isFinite(ms)) timed = false;
      d += meters;
      t += Number.isFinite(ms) ? ms / 1000 : 0;
      samples.push({ d, t });
    }
    acceptedPoints.push(p);
  }
  return { acceptedPoints, distanceMeters: Math.round(d * 10) / 10, samples, timed: timed && t > 0 };
}
export function timeAt(samples: { d: number; t: number }[], distance: number) {
  let lo = 0,
    hi = samples.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].d < distance) lo = mid;
    else hi = mid;
  }
  const a = samples[lo],
    b = samples[hi];
  return a.t + (b.t - a.t) * Math.max(0, Math.min(1, (distance - a.d) / (b.d - a.d || 1)));
}
export const records = [1, 3, 5, 10, 21.0975];
export function bestSegments(points: Point[]) {
  const { samples, timed } = route(points);
  const result: Record<string, number> = {};
  if (!timed) return result;
  const end = samples[samples.length - 1].d;
  for (const km of records) {
    const length = km * 1000;
    if (end + 0.001 < length) continue;
    let best = Infinity;
    for (const { d, t } of samples) {
      if (d + length <= end + 0.001) best = Math.min(best, timeAt(samples, d + length) - t);
      if (d >= length) best = Math.min(best, t - timeAt(samples, d - length));
    }
    if (Number.isFinite(best)) result[km] = Math.round(best);
  }
  return result;
}
