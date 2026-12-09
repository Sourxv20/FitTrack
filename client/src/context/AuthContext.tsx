import React, { createContext, useContext, useState, useEffect } from "react";
import { User } from "../types";
import { authService } from "../services/authService";
import { DEMO_USER } from "../data/demoSeed";

interface AuthContextType {
  user: User | null;
  token: string | null;
  isDemo: boolean;
  isLoading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  loginWithEmailOnly: (email: string) => Promise<void>;
  demoLogin: () => Promise<void>;
  register: (name: string, username: string, email: string, password: string, confirmPassword: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (updatedUser: Partial<User>) => void;
  refreshUser: () => Promise<void>;
}

const DEMO_SESSION_KEY = "fittrack_demo_session";
const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDemo, setIsDemo] = useState<boolean>(() => {
    return sessionStorage.getItem(DEMO_SESSION_KEY) === "1";
  });

  const [user, setUser] = useState<User | null>(() => {
    if (sessionStorage.getItem(DEMO_SESSION_KEY) === "1") {
      const demoSaved = sessionStorage.getItem("fittrack_demo_user");
      return demoSaved ? JSON.parse(demoSaved) : DEMO_USER;
    }
    const saved = localStorage.getItem("fittrack_user");
    return saved ? JSON.parse(saved) : null;
  });

  const [token, setToken] = useState<string | null>(() => {
    if (sessionStorage.getItem(DEMO_SESSION_KEY) === "1") {
      return "demo_session_token";
    }
    return localStorage.getItem("fittrack_token");
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const initializeAuth = async () => {
      if (sessionStorage.getItem(DEMO_SESSION_KEY) === "1") {
        setIsDemo(true);
        const demoSaved = sessionStorage.getItem("fittrack_demo_user");
        setUser(demoSaved ? JSON.parse(demoSaved) : DEMO_USER);
        setToken("demo_session_token");
        setIsLoading(false);
        return;
      }

      const storedToken = localStorage.getItem("fittrack_token");
      if (storedToken) {
        try {
          const fetchedUser = await authService.getMe();
          setUser(fetchedUser);
        } catch {
          setUser(null);
          setToken(null);
        }
      }
      setIsLoading(false);
    };

    initializeAuth();
  }, []);

  const clearDemoState = () => {
    sessionStorage.removeItem(DEMO_SESSION_KEY);
    sessionStorage.removeItem("fittrack_demo_user");
    setIsDemo(false);
  };

  const login = async (identifier: string, password: string) => {
    clearDemoState();
    const data = await authService.login(identifier, password);
    setUser(data.user);
    setToken(data.accessToken);
  };

  const loginWithEmailOnly = async (email: string) => {
    clearDemoState();
    const data = await authService.loginWithEmailOnly(email);
    setUser(data.user);
    setToken(data.accessToken);
  };

  const demoLogin = async () => {
    // Isolated session-scoped demo user: never modifies shared backend data
    sessionStorage.setItem(DEMO_SESSION_KEY, "1");
    sessionStorage.setItem("fittrack_demo_user", JSON.stringify(DEMO_USER));
    setIsDemo(true);
    setUser(DEMO_USER);
    setToken("demo_session_token");
  };

  const register = async (
    name: string,
    username: string,
    email: string,
    password: string,
    confirmPassword: string
  ) => {
    clearDemoState();
    const data = await authService.register(name, username, email, password, confirmPassword);
    setUser(data.user);
    setToken(data.accessToken);
  };

  const logout = async () => {
    if (isDemo) {
      clearDemoState();
      setUser(null);
      setToken(null);
      return;
    }
    await authService.logout();
    setUser(null);
    setToken(null);
  };

  const updateUser = (updatedUser: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return null;
      const merged = { ...prev, ...updatedUser };
      if (isDemo) {
        sessionStorage.setItem("fittrack_demo_user", JSON.stringify(merged));
      } else {
        localStorage.setItem("fittrack_user", JSON.stringify(merged));
      }
      return merged;
    });
  };

  const refreshUser = async () => {
    if (isDemo) return;
    try {
      const data = await authService.getMe();
      setUser(data);
    } catch {
      // ignore
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isDemo,
        isLoading,
        login,
        loginWithEmailOnly,
        demoLogin,
        register,
        logout,
        updateUser,
        refreshUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
