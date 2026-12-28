import { haversineMeters, route, type Point } from "./route.js";
export const calculateHaversineDistance = (a: number, b: number, c: number, d: number) =>
  haversineMeters(a, b, c, d) / 1000;
export const calculateFilteredRouteDistance = (points: Point[]) => route(points).distanceMeters / 1000;
