import { api, scope, scoped, transient, ApiError } from "./api";
type Pending = { url: string; value: any };
type Item = { key: string; revision: number; value: unknown };
export const notify = () => window.dispatchEvent(new Event("ft-sync"));
export const readLocal = <T>(k: string, initial: T): T => {
  const raw = (scope() === "demo" ? sessionStorage : localStorage).getItem(scoped(k));
  return raw ? JSON.parse(raw) : initial;
};
export function writeLocal(k: string, value: unknown) {
  (scope() === "demo" ? sessionStorage : localStorage).setItem(scoped(k), JSON.stringify(value));
}
const queue = () => readLocal<Pending[]>("queue", []);
export function mergePending<T extends { clientId?: string }>(url: string, history: T[]): T[] {
  const pending = queue()
    .filter((e) => e.url === url)
    .map((e) => e.value);
  return [...pending, ...history.filter((h) => !pending.some((p) => p.clientId === h.clientId))];
}
export async function upload<T extends { id: string; clientId?: string }>(url: string, activity: T) {
  const value = { ...activity, clientId: crypto.randomUUID(), pending: true };
  const owner = scope();
  try {
    return (await api.post<{ data: T }>(url, value)).data;
  } catch (err) {
    if (!transient(err) || owner !== scope()) throw err;
    writeLocal("queue", [{ url, value }, ...queue()]);
    notify();
    return value;
  }
}
const dirty = () => readLocal<string[]>("dirty", []);
export const pendingCount = () => dirty().length + queue().length;
const active = () => !["guest", "demo"].includes(scope());
export function saveLibrary(key: string, value: unknown) {
  writeLocal(key, value);
  if (!active()) return;
  writeLocal("dirty", Array.from(new Set([...dirty(), key])));
  notify();
  void sync();
}
export async function hydrate() {
  if (!active()) return;
  const owner = scope();
  const { data } = await api.get<{ data: Item[] }>("/library");
  if (owner !== scope()) return;
  for (const row of data) {
    if (dirty().includes(row.key)) continue;
    writeLocal(row.key, row.value);
    writeLocal("rev:" + row.key, row.revision);
  }
}
const running = new Set<string>();
export async function sync() {
  const owner = scope();
  if (!active() || running.has(owner) || !navigator.onLine) return;
  running.add(owner);
  try {
    for (const e of queue().reverse()) {
      if (scope() !== owner) return;
      try {
        const saved = await api.post<{ data: { id: string; clientId: string } }>(e.url, e.value);
        if (scope() !== owner) return;
        const key =
          e.url === "/runs"
            ? "fittrack_saved_runs"
            : e.url === "/yoyo-tests"
              ? "fittrack_saved_yoyo_tests"
              : "ft_local_workouts";
        writeLocal(key, [
          saved.data,
          ...readLocal<{ id: string; clientId?: string }[]>(key, []).filter(
            (r) => r.id !== saved.data.id && r.clientId !== saved.data.clientId
          ),
        ]);
        writeLocal(
          "queue",
          queue().filter((p) => p.value.clientId !== e.value.clientId)
        );
      } catch {
        continue;
      }
    }
    for (const key of dirty()) {
      if (scope() !== owner) return;
      if (readLocal("conflict:" + key, false)) continue;
      const value = readLocal(key, null);
      try {
        const { revision } = await api.put<{ revision: number }>("/library", {
          key,
          value,
          revision: readLocal("rev:" + key, 0),
        });
        if (scope() !== owner) return;
        writeLocal("rev:" + key, revision);
        if (JSON.stringify(readLocal(key, null)) === JSON.stringify(value))
          writeLocal(
            "dirty",
            dirty().filter((k) => k !== key)
          );
        writeLocal("conflict:" + key, false);
      } catch (e) {
        if (scope() === owner && e instanceof ApiError && e.status === 409) writeLocal("conflict:" + key, true);
      }
    }
  } finally {
    running.delete(owner);
    notify();
  }
}
export const conflicts = () => dirty().filter((k) => readLocal("conflict:" + k, false));
export async function resolve(key: string, keepLocal: boolean) {
  const { data } = await api.get<{ data: Item[] }>("/library");
  const row = data.find((r) => r.key === key);
  if (!row) return;
  writeLocal("rev:" + key, row.revision);
  if (!keepLocal) {
    writeLocal(key, row.value);
    writeLocal(
      "dirty",
      dirty().filter((k) => k !== key)
    );
  }
  writeLocal("conflict:" + key, false);
  await sync();
  window.location.reload();
}
