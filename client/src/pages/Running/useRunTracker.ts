import { useEffect, useRef, useState } from "react";
import type { RoutePoint } from "../../types";
import { readFix, measureStep, SIGNAL_TIMEOUT_MS } from "../../utils/gps";

type Center = { lat: number; lng: number };
type Mode = "idle" | "locate" | "gps" | "simulation" | "paused" | "finished";

export function useRunTracker() {
  const [mode, setMode] = useState<Mode>("idle");
  const [isSimulating, setIsSimulating] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [distanceKm, setDistanceKm] = useState(0);
  const [routePoints, setRoutePoints] = useState<RoutePoint[]>([]);
  const [gpsStatus, setGpsStatus] = useState("Map preview");
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [currentCoords, setCurrentCoords] = useState<Center | null>(null);
  const origin = useRef<Center>({ lat: 0, lng: 0 });
  const activeMs = useRef(0);
  const nextSegment = useRef(0);
  const last = useRef<RoutePoint | undefined>(undefined);

  useEffect(() => {
    if (mode !== "locate" && mode !== "gps" && mode !== "simulation") return;
    let cancelled = false;
    let watch: number | undefined;
    let timeout: number | undefined;
    let timer: number | undefined;
    let started: number | undefined;
    let lastSignal = 0;
    let segment = nextSegment.current++;
    const previousMs = activeMs.current;
    const elapsed = () => previousMs + (started == null ? 0 : performance.now() - started);
    function startClock() {
      if (started != null) return;
      started = performance.now();
      timer = window.setInterval(() => setElapsedSeconds(Math.floor(elapsed() / 1000)), 250);
    }
    function record(point: RoutePoint) {
      const meters = measureStep(last.current, point);
      if (meters == null) return false;
      if (meters === 0 && point.segment === last.current?.segment) return true;
      last.current = point;
      setDistanceKm((d) => d + meters / 1000);
      setRoutePoints((points) => [...points, point]);
      setCurrentCoords({ lat: point.latitude, lng: point.longitude });
      return true;
    }
    function signalLost(message: string) {
      if (cancelled) return;
      setGpsAccuracy(null);
      setGpsStatus(message);
      if (mode === "locate" || (started == null && !last.current)) setMode("idle");
      else segment = nextSegment.current++;
    }
    function armTimeout() {
      clearTimeout(timeout);
      timeout = window.setTimeout(
        () =>
          signalLost(
            started == null && !last.current
              ? "No precise fix. Move outdoors and retry."
              : "Signal lost. Waiting for GPS…"
          ),
        SIGNAL_TIMEOUT_MS
      );
    }
    function receive(position: GeolocationPosition) {
      if (cancelled) return;
      const fix = readFix(position, Date.now());
      if (!fix) {
        setGpsAccuracy(null);
        setGpsStatus("Weak or stale signal. Waiting for precise GPS…");
        return;
      }
      if (fix.timestamp <= lastSignal || (last.current && fix.timestamp <= Number(last.current.timestamp)))
        return;
      if (mode === "locate") {
        setCurrentCoords({ lat: fix.latitude, lng: fix.longitude });
        setGpsAccuracy(fix.accuracy);
        setGpsStatus("Location found");
        setMode("idle");
        return;
      }
      if (lastSignal && fix.timestamp - lastSignal > SIGNAL_TIMEOUT_MS) segment = nextSegment.current++;
      const prev = last.current;
      const elapsedMs =
        prev && prev.segment === segment
          ? (prev.elapsedMs ?? 0) + fix.timestamp - Number(prev.timestamp)
          : Math.round(elapsed());
      const point = { ...fix, elapsedMs, segment, pointIndex: (prev?.pointIndex ?? -1) + 1 };
      const accepted = record(point);
      if (!accepted) {
        setGpsAccuracy(null);
        setGpsStatus("GPS jump ignored. Waiting for a stable signal…");
        return;
      }
      lastSignal = fix.timestamp;
      armTimeout();
      startClock();
      setGpsAccuracy(fix.accuracy);
      setGpsStatus("GPS tracking");
    }

    let simulation: number | undefined;
    if (mode === "simulation") {
      startClock();
      const step = () => {
        const elapsedMs = Math.round(elapsed());
        const phase = elapsedMs / 40000;
        const { lat, lng } = origin.current;
        record({
          latitude: lat + 0.00125 * Math.sin(phase),
          longitude: lng + (0.00125 * (1 - Math.cos(phase))) / Math.cos((lat * Math.PI) / 180),
          pointIndex: (last.current?.pointIndex ?? -1) + 1,
          timestamp: Date.now(),
          elapsedMs,
          segment,
        });
      };
      step();
      simulation = window.setInterval(step, 1000);
    } else if (!navigator.geolocation || !window.isSecureContext) {
      signalLost("GPS needs a secure browser with location enabled.");
      setMode(last.current ? "paused" : "idle");
    } else {
      armTimeout();
      watch = navigator.geolocation.watchPosition(
        receive,
        (error) => {
          if (cancelled) return;
          if (error.code === 1) {
            setGpsAccuracy(null);
            setGpsStatus("Location blocked. Allow precise location in browser settings and retry.");
            setMode(last.current ? "paused" : "idle");
          } else {
            setGpsStatus("GPS unavailable. Trying again…");
            setGpsAccuracy(null);
          }
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: SIGNAL_TIMEOUT_MS }
      );
    }
    return () => {
      cancelled = true;
      if (watch != null) navigator.geolocation.clearWatch(watch);
      clearTimeout(timeout);
      clearInterval(timer);
      clearInterval(simulation);
      if (started != null && last.current) activeMs.current = elapsed();
    };
  }, [mode]);

  function reset() {
    last.current = undefined;
    nextSegment.current = 0;
    activeMs.current = 0;
    setMode("idle");
    setIsSimulating(false);
    setDistanceKm(0);
    setElapsedSeconds(0);
    setRoutePoints([]);
    setCurrentCoords(null);
    setGpsAccuracy(null);
    setGpsStatus("Map preview");
  }
  function startGPS(locateOnly = false) {
    reset();
    setCurrentCoords(currentCoords);
    setGpsStatus("Finding precise GPS…");
    setMode(locateOnly ? "locate" : "gps");
  }
  function simulate(center: Center) {
    reset();
    origin.current = center;
    setIsSimulating(true);
    setGpsStatus("Simulated route");
    setMode("simulation");
  }
  function togglePause() {
    setGpsAccuracy(null);
    if (mode === "paused") {
      setGpsStatus(isSimulating ? "Simulated route" : "Finding precise GPS…");
      setMode(isSimulating ? "simulation" : "gps");
    } else {
      setGpsStatus("Run paused");
      setMode("paused");
    }
  }
  function finish() {
    setGpsAccuracy(null);
    setGpsStatus("Run complete");
    setMode("finished");
  }
  return {
    isRunning: mode === "gps" || mode === "simulation" || mode === "paused",
    isPaused: mode === "paused",
    isLocating: mode === "locate",
    isSimulating,
    elapsedSeconds,
    distanceKm,
    routePoints,
    currentCoords,
    gpsStatus,
    gpsAccuracy,
    reset,
    startGPS,
    simulate,
    togglePause,
    finish,
  };
}
