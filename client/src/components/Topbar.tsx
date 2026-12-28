import React, { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Sun, Moon, User, Settings, LogOut, Calendar } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useUnits } from "../context/UnitsContext";
import { Logo } from "./Logo";
import { Avatar } from "./ui";

export const Topbar: React.FC = () => {
  const { user, isDemo, logout } = useAuth();
  const { theme, setTheme, isDark } = useTheme();
  const { units } = useUnits();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleTheme = () => {
    if (theme === "light") setTheme("dark");
    else if (theme === "dark") setTheme("light");
    else setTheme(isDark ? "light" : "dark");
  };

  const [today] = useState(() => new Date());
  const todayFormatted = today.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="sticky top-0 z-20">
      {isDemo && (
        <div className="bg-[var(--bg-raised)] border-b border-[var(--border-default)] px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[var(--text-secondary)]">
            <strong className="text-[var(--accent-text)] font-semibold">Demo mode</strong>
            <span className="hidden sm:inline"> · Sample data for this session</span>
          </span>
          <Link
            to="/register"
            className="inline-flex items-center px-3 py-1 rounded-[8px] bg-[var(--accent)] text-[var(--accent-fg)] font-semibold whitespace-nowrap"
          >
            Create free account
          </Link>
        </div>
      )}

      <header className="bg-[var(--bg-surface)] border-b border-[var(--border-default)] px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link to="/dashboard" className="lg:hidden flex items-center gap-2 shrink-0" aria-label="FitTrack Home">
            <Logo size="sm" showText />
          </Link>
          <div className="hidden lg:flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
            <Calendar size={14} strokeWidth={1.5} className="text-[var(--text-tertiary)]" />
            <span>{todayFormatted}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/settings"
            className="hidden sm:inline-flex items-center px-2.5 h-8 rounded-[8px] bg-[var(--bg-raised)] border border-[var(--border-default)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {units === "imperial" ? "lb · mi" : "kg · km"}
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${isDark ? "light" : "dark"} theme`}
            title={`Switch to ${isDark ? "light" : "dark"} theme`}
            className="w-9 h-9 rounded-[8px] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-raised)] border border-transparent hover:border-[var(--border-default)] cursor-pointer"
          >
            {isDark ? <Sun size={16} strokeWidth={1.5} /> : <Moon size={16} strokeWidth={1.5} />}
          </button>

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen((p) => !p)}
              aria-expanded={dropdownOpen}
              aria-haspopup="menu"
              aria-label="Open user menu"
              className="flex items-center gap-2 p-1 pr-2 rounded-[8px] hover:bg-[var(--bg-raised)] border border-transparent hover:border-[var(--border-default)] cursor-pointer"
            >
              <Avatar name={user?.name} size="sm" />
              <span className="hidden sm:inline text-xs font-medium text-[var(--text-primary)] max-w-[110px] truncate">
                {user?.name?.split(" ")[0] || "Athlete"}
              </span>
            </button>

            {dropdownOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-52 bg-[var(--bg-surface)] border border-[var(--border-hover)] rounded-[12px] py-1.5 z-40 shadow-lg"
              >
                <div className="px-3 py-2 border-b border-[var(--border-default)]">
                  <p className="text-xs font-semibold text-[var(--text-primary)] truncate">{user?.name}</p>
                  <p className="text-[11px] text-[var(--text-secondary)] truncate">{user?.email}</p>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setDropdownOpen(false);
                    navigate("/profile");
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised)] cursor-pointer"
                >
                  <User size={14} strokeWidth={1.5} />
                  <span>Profile</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setDropdownOpen(false);
                    navigate("/settings");
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised)] cursor-pointer"
                >
                  <Settings size={14} strokeWidth={1.5} />
                  <span>Settings</span>
                </button>
                <div className="my-1 border-t border-[var(--border-default)]" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={async () => {
                    setDropdownOpen(false);
                    await logout();
                    navigate("/login");
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[var(--status-error)] hover:bg-[var(--status-error-bg)] cursor-pointer"
                >
                  <LogOut size={14} strokeWidth={1.5} />
                  <span>{isDemo ? "Exit Demo" : "Sign Out"}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
    </div>
  );
};
