import { useReducer, useEffect } from "react";
import { pendingCount, sync, conflicts, resolve } from "../services/sync";
export function SyncStatus() {
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    window.addEventListener("ft-sync", refresh);
    return () => window.removeEventListener("ft-sync", refresh);
  }, []);
  const count = pendingCount();
  if (!count) return null;
  return (
    <div role="status" className="ft-panel text-sm space-y-2">
      <span>{count} changes saved on this device, awaiting sync. </span>
      <button className="ft-link" onClick={() => void sync()}>
        Retry now
      </button>
      {conflicts().map((key) => (
        <div key={key} className="flex gap-4 flex-wrap">
          Another device changed {key.replace("ft_", "")}.
          <button className="ft-link" onClick={() => void resolve(key, true)}>
            Keep this device’s version
          </button>
          <button className="ft-link" onClick={() => void resolve(key, false)}>
            Use cloud version
          </button>
        </div>
      ))}
    </div>
  );
}
