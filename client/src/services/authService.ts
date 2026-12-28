import { api } from "./api";
import type { User } from "../types";
export const authService = {
  getMe: async () => (await api.get<{ data: User }>("/auth/me")).data,
  logout: () => api.post("/auth/logout"),
  send: (email: string, purpose: "login" | "register" | "reset") =>
    api.post<{ local: boolean }>("/auth/code", { email, purpose }),
  signIn: async (path: string, data: unknown) =>
    (await api.post<{ data: { user: User } }>("/auth/" + path, data)).data.user,
  reset: (email: string, code: string, password: string) =>
    api.post("/auth/verify", { email, code, password, purpose: "reset" }),
};
