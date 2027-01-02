import { useEffect, useRef, useState } from "react";
import type { RoutePoint } from "../../types";
import { readPosition, MAX_ACCURACY_METERS, measureStep, SIGNAL_TIMEOUT_MS } from "../../utils/gps";
import { nativeGPS, watchNative } from "./nativeGPS";

type Center = { lat: number; lng: number };
type Mode = "idle" | "locate" | "gps" | "simulation" | "paused" | "finished";

function useScreenLock(enabled: boolean) {
  const [awake, setAwake] = useState(false);
  useEffect(() => {
    if (!enabled || !navigator.wakeLock) return;
    let lock: WakeLockSentinel | undefined;
    let closed = false;
    async function request() {
      if (document.hidden || closed || (lock && !lock.released)) return;
      try {
        const current = await navigator.wakeLock.request("screen");
        if (closed || document.hidden) {
          await current.release();
          return;
        }
        lock = current;
        setAwake(true);
        current.addEventListener("release", () => {
          if (!closed && lock === current) setAwake(false);
        });
      } catch {
        if (!closed) setAwake(false);
      }
    }
    void request();
    document.addEventListener("visibilitychange", request);
    return () => {
      closed = true;
      document.removeEventListener("visibilitychange", request);
      void lock?.release().catch(() => {});
      setAwake(false);
    };
  }, [enabled]);
  return awake;
}

export function useRunTracker() {
  const [mode, setMode] = useState<Mode>("idle");
  const [isSimulating, setIsSimulating] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [distanceKm, setDistanceKm] = useState(0);
  const [routePoints, setRoutePoints] = useState<RoutePoint[]>([]);
  const [gpsStatus, setGpsStatus] = useState("Map preview");
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [currentCoords, setCurrentCoords] = useState<Center | null>(null);
  const [hadGap, setHadGap] = useState(false);
  const [keepAwake, setKeepAwake] = useState(true);
  const awake = useScreenLock(!nativeGPS && mode === "gps" && keepAwake);
  const origin = useRef<Center>({ lat: 0, lng: 0 });
  const activeMs = useRef(0);
  const nextSegment = useRef(0);
  const last = useRef<RoutePoint | undefined>(undefined);
  const interacted = useRef(false);

  // Only auto-follow when the user already granted browser permission.
  useEffect(() => {
    if (nativeGPS || !navigator.permissions) return;
    let closed = false;
    void navigator.permissions
      .query({ name: "geolocation" })
      .then((permission) => {
        if (!closed && !interacted.current && permission.state === "granted") {
          setGpsStatus("Finding your location…");
          setMode("locate");
        }
      })
      .catch(() => {
        /* Safari can require an explicit user gesture. */
      });
    return () => {
      closed = true;
    };
  }, []);

  useEffect(() => {
    if (mode !== "locate" && mode !== "gps" && mode !== "simulation") return;
    let cancelled = false;
    let timeout: number | undefined;
    let timer: number | undefined;
    let started: number | undefined;
    let lastSignal = 0;
    let segment = nextSegment.current++;
    const previousMs = activeMs.current;
    const sessionStart = Date.now();
    // Wall time includes sleep on devices where a monotonic timer freezes at lock.
    const elapsed = () => previousMs + (started == null ? 0 : Math.max(0, Date.now() - started));
    function tick() {
      setElapsedSeconds(Math.floor(elapsed() / 1000));
    }
    function startClock(at = Date.now()) {
      if (started != null) return;
      started = Math.min(Date.now(), Math.max(sessionStart, at));
      tick();
      timer = window.setInterval(tick, 500);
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
    function gap() {
      if (mode === "gps" && last.current && last.current.segment === segment) {
        setHadGap(true);
        segment = nextSegment.current++;
      }
    }
    function fatal(code: number) {
      if (cancelled) return;
      setGpsStatus(
        code === 1
          ? "Location blocked. Allow precise location in your phone and browser settings, then retry."
          : code === 3
            ? "Recording stopped on the phone."
            : "Location unavailable. Enable GPS and retry."
      );
      setGpsAccuracy(null);
      setMode(last.current ? "paused" : "idle");
    }
    function armTimeout() {
      clearTimeout(timeout);
      timeout = window.setTimeout(() => {
        // Native samples can be queued while the WebView sleeps. Check their timestamps on delivery.
        if (cancelled || document.hidden) return;
        setGpsStatus(
          last.current ? "Waiting for fresh GPS…" : "Still searching. Enable precise location or move outdoors."
        );
        if (!nativeGPS) restart();
      }, SIGNAL_TIMEOUT_MS);
    }

    function receive(position: Pick<GeolocationPosition, "coords" | "timestamp">) {
      if (cancelled) return;
      const now = Date.now();
      const buffered =
        nativeGPS && mode === "gps" && position.timestamp >= sessionStart && position.timestamp <= now;
      const fix = readPosition(position, buffered ? position.timestamp : now);
      if (!fix) return;
      if (fix.timestamp <= lastSignal || (last.current && fix.timestamp <= Number(last.current.timestamp)))
        return;
      const precise = fix.accuracy <= MAX_ACCURACY_METERS;
      if (mode === "locate" || !precise) {
        // Show a coarse estimate without mixing it into the measured route.
        if (!last.current || mode === "locate") {
          setCurrentCoords({ lat: fix.latitude, lng: fix.longitude });
          setGpsAccuracy(fix.accuracy);
        }
        setGpsStatus(
          !precise ? "Approximate location. Enable precise GPS to record." : "Location found · Live"
        );
        armTimeout();
        return;
      }
      if (lastSignal && fix.timestamp - lastSignal > SIGNAL_TIMEOUT_MS) gap();
      const prev = last.current;
      const elapsedMs =
        prev && prev.segment === segment
          ? (prev.elapsedMs ?? 0) + fix.timestamp - Number(prev.timestamp)
          : previousMs + Math.max(0, fix.timestamp - (started ?? fix.timestamp));
      const point = { ...fix, elapsedMs, segment, pointIndex: (prev?.pointIndex ?? -1) + 1 };
      if (!record(point)) {
        setGpsStatus("GPS jump ignored. Waiting for a stable signal…");
        return;
      }
      // The live marker follows valid sub-threshold motion even when distance is unchanged.
      setCurrentCoords({ lat: fix.latitude, lng: fix.longitude });
      lastSignal = fix.timestamp;
      armTimeout();
      startClock(fix.timestamp);
      setGpsAccuracy(fix.accuracy);
      setGpsStatus("GPS tracking");
    }

    let watch: number | undefined;
    let generation = 0;
    function restart() {
      if (cancelled || document.hidden || nativeGPS) return;
      const token = ++generation;
      if (watch != null) navigator.geolocation.clearWatch(watch);
      armTimeout();
      watch = navigator.geolocation.watchPosition(
        (position) => {
          if (token === generation) receive(position);
        },
        (error) => {
          if (cancelled || token !== generation) return;
          if (error.code === 1) fatal(1);
          else setGpsStatus("GPS unavailable. Trying again…");
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: SIGNAL_TIMEOUT_MS }
      );
    }
    function visibility() {
      if (document.hidden) {
        clearTimeout(timeout);
        return;
      }
      if (started != null) tick();
      if (!nativeGPS) {
        if (lastSignal && Date.now() - lastSignal > SIGNAL_TIMEOUT_MS) gap();
        setGpsStatus("Refreshing location…");
        restart();
      } else armTimeout();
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
    }
    let stopNative: (() => void) | undefined;
    if (mode !== "simulation") {
      if (nativeGPS) {
        armTimeout();
        stopNative = watchNative(mode === "gps", receive, fatal);
      } else if (!navigator.geolocation || !window.isSecureContext) fatal(2);
      else restart();
      document.addEventListener("visibilitychange", visibility);
    }
    return () => {
      cancelled = true;
      ++generation;
      document.removeEventListener("visibilitychange", visibility);
      if (watch != null) navigator.geolocation.clearWatch(watch);
      stopNative?.();
      clearTimeout(timeout);
      clearInterval(timer);
      clearInterval(simulation);
      if (started != null && last.current) activeMs.current = elapsed();
    };
  }, [mode]);

  function reset() {
    interacted.current = true;
    setHadGap(false);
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
    setGpsAccuracy(gpsAccuracy);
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
    hadGap,
    keepAwake,
    setKeepAwake,
    awake,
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
