import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Dumbbell,
  Footprints,
  TrendingUp,
  Plus,
  Settings,
  ArrowRight
} from "lucide-react";
import { Sheet } from "./ui";

export const BottomNav: React.FC = () => {
  const [startSheetOpen, setStartSheetOpen] = useState(false);
  const navigate = useNavigate();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex flex-col items-center justify-center min-w-[48px] min-h-[44px] px-1.5 py-1 rounded-[8px] text-[11px] font-medium ${
      isActive
        ? "text-[var(--accent-text)] font-semibold"
        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
    }`;

  return (
    <>
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[var(--blur-overlay)] backdrop-blur-xl border-t border-[var(--border-default)] px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] flex items-center justify-around"
      >
        <NavLink to="/dashboard" className={navLinkClass}>
          <LayoutDashboard size={19} strokeWidth={1.5} />
          <span className="mt-0.5">Home</span>
        </NavLink>

        <NavLink to="/gym" className={navLinkClass}>
          <Dumbbell size={19} strokeWidth={1.5} />
          <span className="mt-0.5">Gym</span>
        </NavLink>

        <button
          type="button"
          onClick={() => setStartSheetOpen(true)}
          aria-label="Start workout or run"
          className="flex flex-col items-center justify-center min-w-[52px] min-h-[44px] px-3 py-1 rounded-[8px] bg-[var(--accent)] text-[var(--accent-fg)] font-semibold text-[11px] cursor-pointer"
        >
          <Plus size={19} strokeWidth={2} />
          <span>Start</span>
        </button>

        <NavLink to="/running" className={navLinkClass}>
          <Footprints size={19} strokeWidth={1.5} />
          <span className="mt-0.5">Run</span>
        </NavLink>

        <NavLink to="/progress" className={navLinkClass}>
          <TrendingUp size={19} strokeWidth={1.5} />
          <span className="mt-0.5">Progress</span>
        </NavLink>
      </nav>

      <Sheet
        isOpen={startSheetOpen}
        onClose={() => setStartSheetOpen(false)}
        variant="bottom"
        title="Start Activity"
        subtitle="Choose a training discipline to begin"
      >
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => {
              setStartSheetOpen(false);
              navigate("/gym/workout/empty");
            }}
            className="w-full flex items-center justify-between p-4 rounded-[12px] bg-[var(--bg-raised)] border border-[var(--border-default)] hover:border-[var(--gym)] text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[8px] bg-[var(--gym-muted)] text-[var(--gym-text)] flex items-center justify-center">
                <Dumbbell size={20} strokeWidth={1.5} />
              </div>
              <div>
                <div className="text-sm font-semibold text-[var(--text-primary)]">Start workout</div>
                <div className="text-xs text-[var(--text-secondary)]">Empty session or choose from routines</div>
              </div>
            </div>
            <ArrowRight size={16} strokeWidth={1.5} className="text-[var(--text-secondary)]" />
          </button>

          <button
            type="button"
            onClick={() => {
              setStartSheetOpen(false);
              navigate("/running");
            }}
            className="w-full flex items-center justify-between p-4 rounded-[12px] bg-[var(--bg-raised)] border border-[var(--border-default)] hover:border-[var(--run)] text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[8px] bg-[var(--run-muted)] text-[var(--run-text)] flex items-center justify-center">
                <Footprints size={20} strokeWidth={1.5} />
              </div>
              <div>
                <div className="text-sm font-semibold text-[var(--text-primary)]">Start run</div>
                <div className="text-xs text-[var(--text-secondary)]">GPS route tracking, splits, or Yo-Yo IR1</div>
              </div>
            </div>
            <ArrowRight size={16} strokeWidth={1.5} className="text-[var(--text-secondary)]" />
          </button>

          <button
            type="button"
            onClick={() => {
              setStartSheetOpen(false);
              navigate("/settings");
            }}
            className="w-full flex items-center justify-between px-4 py-3 rounded-[8px] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-raised)] cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Settings size={14} strokeWidth={1.5} />
              Units, theme & goals
            </span>
            <ArrowRight size={14} strokeWidth={1.5} />
          </button>
        </div>
      </Sheet>
    </>
  );
};
