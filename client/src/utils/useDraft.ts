import { useEffect, useRef } from "react";
export function useDraft<T>(
  active: boolean,
  value: Omit<T, "startedAt" | "updatedAt"> & { elapsedSeconds: number },
  save: (draft: T) => Promise<void>
) {
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);
  useEffect(() => {
    if (!active) return;
    const persist = () => {
      const now = Date.now();
      void save({
        ...latest.current,
        updatedAt: now,
        startedAt: now - latest.current.elapsedSeconds * 1000,
      } as T);
    };
    const interval = setInterval(persist, 2500);
    window.addEventListener("pagehide", persist);
    document.addEventListener("visibilitychange", persist);
    return () => {
      clearInterval(interval);
      window.removeEventListener("pagehide", persist);
      document.removeEventListener("visibilitychange", persist);
    };
  }, [active, save]);
}
