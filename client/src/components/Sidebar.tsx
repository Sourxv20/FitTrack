import React from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Dumbbell,
  Footprints,
  TrendingUp,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  Palette
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Logo } from "./Logo";
import { Avatar } from "./ui";

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

const navItems = [
  { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { name: "Gym", path: "/gym", icon: Dumbbell },
  { name: "Running", path: "/running", icon: Footprints },
  { name: "Progress", path: "/progress", icon: TrendingUp },
  { name: "Settings", path: "/settings", icon: Settings }
];

export const Sidebar: React.FC<SidebarProps> = ({ collapsed, onToggleCollapse }) => {
  const { user, logout } = useAuth();

  return (
    <aside
      aria-label="Primary navigation"
      className={`hidden lg:flex flex-col justify-between shrink-0 h-screen sticky top-0 bg-[var(--bg-surface)] border-r border-[var(--border-default)] transition-[width] duration-200 select-none ${
        collapsed ? "w-[72px]" : "w-60"
      }`}
    >
      <div className="p-3 space-y-6">
        <div className={`flex items-center ${collapsed ? "justify-center" : "justify-between px-2"} pt-1`}>
          <NavLink to="/dashboard" className="flex items-center gap-2.5 focus-visible:outline-2" aria-label="FitTrack Dashboard">
            <Logo size="sm" showText={!collapsed} />
          </NavLink>
          {!collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-raised)] cursor-pointer"
            >
              <PanelLeftClose size={16} strokeWidth={1.5} />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              className="w-9 h-9 rounded-[8px] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-raised)] cursor-pointer"
            >
              <PanelLeftOpen size={16} strokeWidth={1.5} />
            </button>
          </div>
        )}

        <nav className="space-y-1" aria-label="Main sections">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                title={collapsed ? item.name : undefined}
                className={({ isActive }) =>
                  `flex items-center ${
                    collapsed ? "justify-center px-0" : "gap-3 px-3"
                  } h-10 rounded-[8px] text-sm font-medium border ${
                    isActive
                      ? "bg-[var(--accent)] text-[var(--accent-fg)] border-transparent font-semibold"
                      : "text-[var(--text-secondary)] border-transparent hover:text-[var(--text-primary)] hover:bg-[var(--bg-raised)]"
                  }`
                }
              >
                <Icon size={18} strokeWidth={1.5} className="shrink-0" />
                {!collapsed && <span className="truncate">{item.name}</span>}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="p-3 border-t border-[var(--border-default)] space-y-2">
        <NavLink
          to="/design-system"
          title={collapsed ? "Design System" : undefined}
          className={({ isActive }) =>
            `flex items-center ${
              collapsed ? "justify-center px-0" : "gap-3 px-3"
            } h-9 rounded-[8px] text-xs font-medium ${
              isActive
                ? "bg-[var(--bg-raised)] text-[var(--text-primary)]"
                : "text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-raised)]"
            }`
          }
        >
          <Palette size={16} strokeWidth={1.5} className="shrink-0" />
          {!collapsed && <span>Design System</span>}
        </NavLink>

        <div className={`flex items-center ${collapsed ? "justify-center flex-col gap-2" : "justify-between gap-2"} pt-1`}>
          <NavLink
            to="/profile"
            title={user?.name || "Profile"}
            className="flex items-center gap-2.5 p-1.5 rounded-[8px] hover:bg-[var(--bg-raised)] min-w-0 flex-1"
          >
            <Avatar name={user?.name} size="sm" />
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                  {user?.name || "Athlete"}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] truncate">
                  @{user?.username || "athlete"}
                </div>
              </div>
            )}
          </NavLink>

          <button
            type="button"
            onClick={logout}
            aria-label="Sign out"
            title="Sign out"
            className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--status-error)] hover:bg-[var(--status-error-bg)] cursor-pointer shrink-0"
          >
            <LogOut size={16} strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </aside>
  );
};
