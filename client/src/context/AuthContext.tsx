import React, { createContext, useContext, useState, useEffect } from "react";
import type { User } from "../types";
import { authService } from "../services/authService";
import { switchOwner, transient } from "../services/api";
import { hydrate, sync } from "../services/sync";
import { DEMO_USER } from "../data/demoSeed";
import { useToast } from "./ToastContext";
import { useTheme } from "./ThemeContext";
import { UnitsProvider } from "./UnitsContext";
interface AuthContextType {
  user: User | null;
  isDemo: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  verify: (email: string, code: string) => Promise<void>;
  register: (
    name: string,
    username: string,
    email: string,
    password: string,
    confirmPassword: string,
    code: string
  ) => Promise<void>;
  logout: () => Promise<void>;
  demoLogin: () => Promise<void>;
  updateUser: (u: Partial<User>) => void;
  refreshUser: () => Promise<void>;
}
const AuthContext = createContext<AuthContextType | undefined>(undefined);
const demoKey = "fittrack_demo_session";
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setTheme } = useTheme();
  const { showToast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setLoading] = useState(true);
  const [isDemo, setDemo] = useState(false);
  const generation = React.useRef(0);
  const activate = React.useCallback(
    async (u: User | null, demo = false) => {
      const attempt = ++generation.current;
      switchOwner(demo ? "demo" : u?.id || "guest");
      if (demo) sessionStorage.setItem(demoKey, "1");
      else sessionStorage.removeItem(demoKey);
      if (u && !demo) {
        sessionStorage.setItem("ft-current", JSON.stringify(u));
        await hydrate().catch(() => undefined);
        if (attempt !== generation.current) return;
        void sync();
      } else sessionStorage.removeItem("ft-current");
      if (u?.settings && !demo) {
        setTheme(u.settings.theme);
        localStorage.setItem("fittrack_units", u.settings.units);
      }
      setDemo(demo);
      setUser(u);
      setLoading(false);
    },
    [setTheme]
  );
  useEffect(() => {
    let alive = true;
    const initial = generation.current;
    for (const key of ["fittrack_token", "fittrack_refresh_token", "fittrack_user"])
      localStorage.removeItem(key);
    async function init() {
      try {
        if (sessionStorage.getItem(demoKey) === "1")
          await activate(
            JSON.parse(sessionStorage.getItem("fittrack_demo_user") || "null") || DEMO_USER,
            true
          );
        else {
          const u = await authService.getMe();
          if (alive && generation.current === initial) await activate(u);
        }
      } catch (err) {
        if (alive && generation.current === initial)
          await activate(transient(err) ? JSON.parse(sessionStorage.getItem("ft-current") || "null") : null);
      } finally {
        if (alive) setLoading(false);
      }
    }
    void init();
    const retry = () => void sync();
    const expire = () => void activate(null);
    const warn = () => showToast("Device storage is full. Your draft could not be saved.", "error");
    window.addEventListener("ft-storage-full", warn);
    const interval = setInterval(retry, 30000);
    window.addEventListener("online", retry);
    window.addEventListener("ft-expired", expire);
    return () => {
      alive = false;
      window.removeEventListener("ft-storage-full", warn);
      clearInterval(interval);
      window.removeEventListener("online", retry);
      window.removeEventListener("ft-expired", expire);
    };
  }, [activate, showToast]);
  const updateUser = (changes: Partial<User>) => {
    if (!user) return;
    const next = { ...user, ...changes };
    setUser(next);
    sessionStorage.setItem(isDemo ? "fittrack_demo_user" : "ft-current", JSON.stringify(next));
  };
  return (
    <AuthContext.Provider
      value={{
        user,
        isDemo,
        isLoading,
        login: async (email, password) => activate(await authService.signIn("login", { email, password })),
        verify: async (email, code) =>
          activate(await authService.signIn("verify", { email, code, purpose: "login" })),
        register: async (name, username, email, password, confirmPassword, code) =>
          activate(
            await authService.signIn("register", { name, username, email, password, confirmPassword, code })
          ),
        demoLogin: async () => activate(DEMO_USER, true),
        logout: async () => {
          if (!isDemo) {
            try {
              await authService.logout();
            } catch {
              showToast("Connect to sign out securely.", "error");
              return;
            }
          } else
            for (const k of Object.keys(sessionStorage))
              if (k.startsWith("ft_demo") || k.startsWith("ft:demo:") || k === "fittrack_demo_user")
                sessionStorage.removeItem(k);
          await activate(null);
        },
        refreshUser: async () => {
          if (!isDemo) updateUser(await authService.getMe());
        },
        updateUser,
      }}
    >
      <UnitsProvider key={user?.id || "guest"}>{children}</UnitsProvider>
    </AuthContext.Provider>
  );
}
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("Missing auth provider");
  return ctx;
}
