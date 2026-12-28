import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import { useUnits } from "../../context/UnitsContext";
import { useToast } from "../../context/ToastContext";
import { settingsService } from "../../services/workoutService";
import { convertDistance, convertWeight, toKg } from "../../utils/metrics";
import { Button, Input, SegmentedControl, Toggle } from "../../components/ui";

export const Settings: React.FC = () => {
  const { theme, setTheme } = useTheme();
  const { units, setUnits, goals, setGoals, weightUnit, distUnit } = useUnits();
  const { showToast } = useToast();

  const [notifications, setNotifications] = useState<boolean>(true);
  const [weeklyWorkouts, setWeeklyWorkouts] = useState<string>(String(goals.weeklyWorkoutsTarget));
  const [weeklyRunDist, setWeeklyRunDist] = useState<string>(
    String(Math.round(convertDistance(goals.weeklyRunKmTarget, units)))
  );
  const [targetWeight, setTargetWeight] = useState<string>(String(convertWeight(goals.targetWeightKg, units)));
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    const load = async () => {
      try {
        const s = await settingsService.getSettings();
        if (s.units) setUnits(s.units);
        if (s.notifications !== undefined) setNotifications(s.notifications);
        if (s.theme) setTheme(s.theme);
      } catch {
        // local settings already loaded
      }
    };
    load();
  }, [setTheme, setUnits]);

  const handleUnitChange = (nextUnits: "metric" | "imperial") => {
    setUnits(nextUnits);
    setWeeklyRunDist(String(Math.round(convertDistance(goals.weeklyRunKmTarget, nextUnits))));
    setTargetWeight(String(convertWeight(goals.targetWeightKg, nextUnits)));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const distNum = parseFloat(weeklyRunDist) || 25;
      const runKm = units === "imperial" ? Math.round((distNum / 0.621371) * 10) / 10 : distNum;
      const wKg = toKg(parseFloat(targetWeight) || 72, units);

      setGoals({
        weeklyWorkoutsTarget: Math.max(1, parseInt(weeklyWorkouts, 10) || 4),
        weeklyRunKmTarget: Math.max(1, runKm),
        targetWeightKg: Math.max(30, wKg),
      });

      await settingsService.updateSettings({
        theme,
        units,
        notifications,
      });
      showToast("Preferences saved.", "success");
    } catch (err: any) {
      showToast(err?.message || "Failed to save preferences.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-3xl">
      <div>
        <p className="text-xs font-medium text-[var(--accent-text)] uppercase tracking-wider">Preferences</p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">Settings</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Configure appearance, units, weekly training targets, and privacy controls.
        </p>
      </div>

      {/* Appearance */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold">Theme</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Choose Dark, Light, or follow your operating system preference.
          </p>
        </div>
        <SegmentedControl
          ariaLabel="Application theme"
          value={theme}
          onChange={setTheme}
          options={[
            { value: "dark", label: "Dark" },
            { value: "light", label: "Light" },
            { value: "system", label: "System" },
          ]}
        />
      </section>

      {/* Units */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold">Measurement Units</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Applies across Dashboard, Gym sets, Running splits, and Progress charts.
          </p>
        </div>
        <SegmentedControl
          ariaLabel="Measurement units"
          value={units}
          onChange={handleUnitChange}
          options={[
            { value: "metric", label: "Metric (kg, km)" },
            { value: "imperial", label: "Imperial (lb, mi)" },
          ]}
        />
      </section>

      {/* Weekly Goals */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold">Weekly Goals</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Used by Dashboard rings and the Progress body weight goal line.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="Workouts / Week"
            type="number"
            min="1"
            max="14"
            value={weeklyWorkouts}
            onChange={(e) => setWeeklyWorkouts(e.target.value)}
          />
          <Input
            label={`Run Distance (${distUnit} / wk)`}
            type="number"
            min="1"
            step="1"
            value={weeklyRunDist}
            onChange={(e) => setWeeklyRunDist(e.target.value)}
          />
          <Input
            label={`Target Weight (${weightUnit})`}
            type="number"
            step="0.5"
            value={targetWeight}
            onChange={(e) => setTargetWeight(e.target.value)}
          />
        </div>
      </section>

      {/* Notifications & Geolocation Privacy */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-6 space-y-5">
        <Toggle
          checked={notifications}
          onChange={setNotifications}
          label="Rest Timer & Session Alerts"
          description="Play sound or vibrate when your gym rest timer completes"
        />

        <div className="pt-4 border-t border-[var(--border-default)] flex items-start gap-3">
          <ShieldCheck size={18} strokeWidth={1.5} className="text-[var(--status-success)] shrink-0 mt-0.5" />
          <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
            <strong className="text-[var(--text-primary)] font-semibold">Location Privacy: </strong>
            Browser geolocation is requested only when starting a run or locating your position. Coordinates
            remain inside your account.{" "}
            <Link to="/privacy" className="text-[var(--accent-text)] hover:underline font-medium">
              Read Privacy Policy
            </Link>
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        <Button type="submit" variant="primary" size="lg" loading={saving}>
          Save Preferences
        </Button>
      </div>
    </form>
  );
};
