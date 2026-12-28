import { QueryClient } from "@tanstack/react-query";
export const cache = new QueryClient({
  defaultOptions: { queries: { networkMode: "always", retry: false, staleTime: 15000 } },
});
export const API_BASE_URL = import.meta.env.PROD
  ? "/api"
  : import.meta.env.VITE_API_URL?.replace(/\/$/, "").replace(/(?:\/api)?$/, "/api") || "/api";
let owner = "guest";
export function scope() {
  return owner;
}
export function switchOwner(id: string) {
  cache.clear();
  owner = id;
}
export const scoped = (key: string) => "ft:" + owner + ":" + key;
export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
export function transient(e: unknown) {
  return e instanceof ApiError && (!e.status || e.status >= 500 || e.status === 429);
}
export function headers() {
  return {
    "Content-Type": "application/json",
    "X-FitTrack": "1",
    ...(["guest", "demo"].includes(owner) ? {} : { "X-FitTrack-User": owner }),
  };
}
export async function request<T>(endpoint: string, method = "GET", data?: unknown): Promise<T> {
  const user = owner;
  let response: Response;
  try {
    response = await fetch(API_BASE_URL + endpoint, {
      credentials: "include",
      method,
      headers: headers(),
      body: data === undefined ? undefined : JSON.stringify(data),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new ApiError(0, "Connection interrupted. Try again when online.");
  }
  if (user !== owner) throw new ApiError(409, "Account changed");
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    if (response.status === 401 && !endpoint.startsWith("/auth/"))
      window.dispatchEvent(new Event("ft-expired"));
    throw new ApiError(
      response.ok ? 502 : response.status,
      response.status >= 500
        ? "Cloud service temporarily unavailable. Please try again later."
        : body?.errors?.[0]?.message ||
            body?.message ||
            (response.status === 429 ? "Too many requests. Please wait." : "Server unavailable.")
    );
  }
  if (method !== "GET") void cache.invalidateQueries();
  return body;
}
export const api = {
  get: <T>(url: string) =>
    url.startsWith("/auth/") || url === "/library"
      ? request<T>(url)
      : cache.fetchQuery<T>({ queryKey: [owner, url], queryFn: () => request<T>(url) }),
  post: <T>(url: string, data?: unknown) => request<T>(url, "POST", data),
  put: <T>(url: string, data?: unknown) => request<T>(url, "PUT", data),
  delete: <T>(url: string) => request<T>(url, "DELETE"),
};
