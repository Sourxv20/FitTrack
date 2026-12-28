import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Dumbbell, Footprints, Check, AlertTriangle, Info, ArrowLeft } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
} from "recharts";
import {
  Button,
  Input,
  Select,
  SegmentedControl,
  Tabs,
  Toggle,
  Stepper,
  Sheet,
  Tooltip,
  SkeletonCard,
  SkeletonRow,
  EmptyState,
  ErrorState,
  OfflineBanner,
  StatTile,
  ProgressRing,
  Sparkline,
  ChartWrapper,
  chartAxisProps,
  chartGridProps,
  chartTooltipStyle,
  ListRow,
  DataTable,
  CalendarHeatmap,
  Avatar,
  Badge,
} from "../../components/ui";
import { Logo } from "../../components/Logo";
import { useTheme } from "../../context/ThemeContext";
import { useToast } from "../../context/ToastContext";

const sampleChartData = [
  { day: "Mon", gym: 48, run: 0 },
  { day: "Tue", gym: 0, run: 34 },
  { day: "Wed", gym: 52, run: 0 },
  { day: "Thu", gym: 0, run: 41 },
  { day: "Fri", gym: 56, run: 18 },
  { day: "Sat", gym: 0, run: 64 },
  { day: "Sun", gym: 35, run: 0 },
];

const sampleTableData = [
  { set: 1, prev: "80 kg × 8", weight: "82.5 kg", reps: 8, status: "Done" },
  { set: 2, prev: "82.5 kg × 7", weight: "82.5 kg", reps: 8, status: "PR" },
  { set: 3, prev: "82.5 kg × 6", weight: "85.0 kg", reps: 6, status: "Pending" },
];

export const DesignSystem: React.FC = () => {
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [segment, setSegment] = useState<"7d" | "30d" | "90d">("7d");
  const [tab, setTab] = useState<"overview" | "sets" | "splits">("overview");
  const [toggleOn, setToggleOn] = useState(true);
  const [reps, setReps] = useState(8);
  const [weight, setWeight] = useState(82.5);
  const [modalOpen, setModalOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  const [now] = useState(Date.now);
  const heatmapSample = Array.from({ length: 84 }).map((_, i) => {
    const dt = new Date(now);
    dt.setDate(dt.getDate() - (83 - i));
    const iso = dt.toISOString().slice(0, 10);
    return {
      date: iso,
      gymCount: i % 3 === 0 ? 1 : 0,
      runCount: i % 4 === 0 ? 1 : 0,
    };
  });

  return (
    <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)]">
      <header className="sticky top-0 z-20 bg-[var(--bg-surface)] border-b border-[var(--border-default)] px-4 sm:px-8 py-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeft size={14} strokeWidth={1.5} />
              Back
            </Link>
            <Logo size="sm" showText />
            <Badge variant="accent">Design System</Badge>
          </div>

          <SegmentedControl
            ariaLabel="Theme switcher"
            value={theme}
            onChange={setTheme}
            options={[
              { value: "dark", label: "Dark" },
              { value: "light", label: "Light" },
              { value: "system", label: "System" },
            ]}
          />
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 space-y-12">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">FitTrack Design System</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-2 max-w-2xl">
            Surface-driven dark and light themes, strict 4 px spacing, three radii (8, 12, 16 px), one electric
            accent, and dedicated Gym and Running domain colours.
          </p>
        </div>

        {/* Tokens */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold">Color & Surface Tokens</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {[
              { name: "Base", bg: "var(--bg-base)", hex: "#0A0E17 / #F4F6FA" },
              { name: "Surface", bg: "var(--bg-surface)", hex: "#0F1522 / #FFFFFF" },
              { name: "Raised", bg: "var(--bg-raised)", hex: "#151C2C / #E9EEF5" },
              { name: "Accent", bg: "var(--accent)", hex: "#C6FF3D" },
              { name: "Gym", bg: "var(--gym)", hex: "#7C9CFF" },
              { name: "Running", bg: "var(--run)", hex: "#FF7A45" },
            ].map((swatch) => (
              <div
                key={swatch.name}
                className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-3 space-y-2"
              >
                <div
                  className="h-12 w-full rounded-[8px] border border-[var(--border-default)]"
                  style={{ backgroundColor: swatch.bg }}
                />
                <div>
                  <div className="text-sm font-medium">{swatch.name}</div>
                  <div className="text-xs text-[var(--text-secondary)] tabular">{swatch.hex}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Type Scale & Radii */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-6 space-y-3">
            <h2 className="text-xl font-semibold">Typography Scale</h2>
            <div className="space-y-2 tabular">
              <div className="text-[64px] font-bold font-metric leading-none">64 px Metric</div>
              <div className="text-[48px] font-bold font-metric leading-none">48 px Hero</div>
              <div className="text-[32px] font-bold leading-tight">32 px Display</div>
              <div className="text-[24px] font-semibold leading-tight">24 px Heading</div>
              <div className="text-[20px] font-semibold">20 px Section</div>
              <div className="text-[16px]">16 px Body Primary</div>
              <div className="text-[14px] text-[var(--text-secondary)]">14 px Body Standard</div>
              <div className="text-[12px] text-[var(--text-tertiary)]">12 px Label / Caption</div>
            </div>
          </div>

          <div className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-6 space-y-4">
            <h2 className="text-xl font-semibold">Radii & Spacing (4 px scale)</h2>
            <div className="grid grid-cols-3 gap-3">
              <div className="p-4 bg-[var(--bg-raised)] border border-[var(--border-default)] rounded-[8px]">
                <div className="text-sm font-medium">8 px</div>
                <div className="text-xs text-[var(--text-secondary)]">Controls & inputs</div>
              </div>
              <div className="p-4 bg-[var(--bg-raised)] border border-[var(--border-default)] rounded-[12px]">
                <div className="text-sm font-medium">12 px</div>
                <div className="text-xs text-[var(--text-secondary)]">Cards & tables</div>
              </div>
              <div className="p-4 bg-[var(--bg-raised)] border border-[var(--border-default)] rounded-[16px]">
                <div className="text-sm font-medium">16 px</div>
                <div className="text-xs text-[var(--text-secondary)]">Modals & sheets</div>
              </div>
            </div>
            <div className="space-y-2 pt-2">
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 px
              </div>
              <div className="flex items-end gap-2">
                {[4, 8, 12, 16, 24, 32, 48, 64].map((px) => (
                  <div key={px} className="flex flex-col items-center gap-1">
                    <div className="bg-[var(--accent)] rounded-[8px]" style={{ width: 12, height: px }} />
                    <span className="text-[11px] tabular text-[var(--text-tertiary)]">{px}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Buttons */}
        <section className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-6 space-y-4">
          <h2 className="text-xl font-semibold">Buttons (All Variants & States)</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {(["primary", "secondary", "ghost", "destructive"] as const).map((variant) => (
              <div
                key={variant}
                className="space-y-2 p-3 bg-[var(--bg-base)] rounded-[8px] border border-[var(--border-default)]"
              >
                <div className="text-xs font-medium uppercase text-[var(--text-secondary)]">{variant}</div>
                <Button variant={variant} fullWidth>
                  Default
                </Button>
                <Button variant={variant} loading fullWidth>
                  Loading
                </Button>
                <Button variant={variant} disabled fullWidth>
                  Disabled
                </Button>
              </div>
            ))}
          </div>
        </section>

        {/* Form Controls */}
        <section className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-6 space-y-6">
          <h2 className="text-xl font-semibold">Inputs, Select, Controls & Steppers</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input label="Default Input" placeholder="athlete@fittrack.com" helper="Enter your training email" />
            <Input label="Error State" defaultValue="bad-email" error="Please enter a valid email address." />
            <Input label="Disabled State" defaultValue="Read-only value" disabled />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <Select
              label="Measurement Units"
              options={[
                { value: "metric", label: "Metric (kg, km)" },
                { value: "imperial", label: "Imperial (lb, mi)" },
              ]}
            />
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[var(--text-secondary)]">
                Weight & Reps Steppers
              </span>
              <div className="flex flex-wrap gap-2">
                <Stepper value={weight} onChange={setWeight} step={2.5} min={0} label="Weight" unit="kg" />
                <Stepper value={reps} onChange={setReps} step={1} min={1} label="Reps" unit="reps" />
              </div>
            </div>
            <Toggle
              checked={toggleOn}
              onChange={setToggleOn}
              label="Auto Rest Timer"
              description="Starts 90s clock on set check"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[var(--border-default)]">
            <SegmentedControl
              ariaLabel="Range selector"
              value={segment}
              onChange={setSegment}
              options={[
                { value: "7d", label: "7 Days" },
                { value: "30d", label: "30 Days" },
                { value: "90d", label: "90 Days" },
              ]}
            />
            <Tabs
              activeId={tab}
              onChange={setTab}
              items={[
                { id: "overview", label: "Overview" },
                { id: "sets", label: "Sets", count: 14 },
                { id: "splits", label: "Splits", count: 5 },
              ]}
            />
          </div>
        </section>

        {/* Badges, Avatars, Tooltips, Overlays */}
        <section className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-6 space-y-4">
          <h2 className="text-xl font-semibold">Badges, Avatars, Tooltips, Modals & Toasts</h2>
          <div className="flex flex-wrap items-center gap-2">
            <Badge>Default</Badge>
            <Badge variant="accent">PR Set</Badge>
            <Badge variant="gym" icon={<Dumbbell size={12} strokeWidth={1.5} />}>
              Gym
            </Badge>
            <Badge variant="run" icon={<Footprints size={12} strokeWidth={1.5} />}>
              Running
            </Badge>
            <Badge variant="success" icon={<Check size={12} strokeWidth={1.5} />}>
              GPS Locked
            </Badge>
            <Badge variant="warning" icon={<AlertTriangle size={12} strokeWidth={1.5} />}>
              Weak Signal
            </Badge>
            <Badge variant="error" icon={<Info size={12} strokeWidth={1.5} />}>
              Error
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Avatar name="Sourav Pandey" size="sm" />
            <Avatar name="Sourav Pandey" size="md" />
            <Avatar name="Sourav Pandey" size="lg" />
            <Tooltip content="Epley 1RM: w * (1 + reps / 30)">
              <Button variant="secondary" size="sm">
                Hover or focus tooltip
              </Button>
            </Tooltip>
            <Button variant="secondary" size="sm" onClick={() => setModalOpen(true)}>
              Open Modal
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setSheetOpen(true)}>
              Open Bottom Sheet
            </Button>
            <Button variant="primary" size="sm" onClick={() => showToast("Set 2 logged: 82.5 kg × 8", "success")}>
              Trigger Toast
            </Button>
          </div>
        </section>

        {/* Data Visualization & Stat Tiles */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold">Metrics, Progress Rings, Charts & Heatmap</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatTile
              label="Weekly Tonnage"
              value="18,420"
              unit="kg"
              delta="+8.4% vs last wk"
              deltaPositive
              domain="gym"
            />
            <StatTile
              label="Run Distance"
              value="24.6"
              unit="km"
              delta="+3.1 km vs last wk"
              deltaPositive
              domain="run"
            />
            <StatTile label="Avg Pace" value="5:04" unit="/km" delta="-6 sec/km faster" deltaPositive />
            <div className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-4 flex items-center justify-between">
              <div>
                <div className="text-xs font-medium text-[var(--text-secondary)]">Bench e1RM Trend</div>
                <div className="text-2xl font-bold font-metric tabular mt-1">104.5 kg</div>
              </div>
              <Sparkline data={[92, 95, 97.5, 98, 101.5, 104.5]} color="var(--gym)" />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <ChartWrapper
              title="Weekly Activity"
              subtitle="Active minutes by discipline"
              className="lg:col-span-2"
            >
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sampleChartData}>
                    <CartesianGrid {...chartGridProps} />
                    <XAxis dataKey="day" {...chartAxisProps} />
                    <YAxis {...chartAxisProps} />
                    <RechartsTooltip contentStyle={chartTooltipStyle} />
                    <Bar dataKey="gym" name="Gym (min)" fill="var(--gym)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="run" name="Running (min)" fill="var(--run)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartWrapper>

            <div className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-6 flex items-center justify-around">
              <ProgressRing value={3} max={4} label="Workouts" sublabel="3 / 4" color="var(--gym)" />
              <ProgressRing
                value={24.6}
                max={30}
                label="Run Distance"
                sublabel="24.6 / 30 km"
                color="var(--run)"
              />
            </div>
          </div>

          <CalendarHeatmap days={heatmapSample} weeks={12} streak={6} />
        </section>

        {/* Lists, Tables & States */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold">Tables, List Rows, Loading, Empty, Error & Offline States</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <DataTable
              caption="Sample sets table"
              rowKey={(r) => String(r.set)}
              data={sampleTableData}
              columns={[
                { key: "set", header: "Set", render: (r) => r.set },
                { key: "prev", header: "Previous", render: (r) => r.prev },
                { key: "weight", header: "Load", render: (r) => r.weight },
                { key: "reps", header: "Reps", render: (r) => r.reps },
                {
                  key: "status",
                  header: "Status",
                  align: "right",
                  render: (r) => (
                    <Badge variant={r.status === "PR" ? "accent" : r.status === "Done" ? "success" : "default"}>
                      {r.status}
                    </Badge>
                  ),
                },
              ]}
            />

            <div className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] overflow-hidden">
              <ListRow
                leading={<Dumbbell size={18} strokeWidth={1.5} className="text-[var(--gym-text)]" />}
                title="Upper Push A"
                subtitle="45 min • 11,240 kg • Bench 85 kg × 6"
                trailing={<Badge variant="gym">Gym</Badge>}
              />
              <ListRow
                leading={<Footprints size={18} strokeWidth={1.5} className="text-[var(--run-text)]" />}
                title="Morning Tempo Run"
                subtitle="5.24 km • 26:48 • 5:07 /km"
                trailing={<Badge variant="run">Run</Badge>}
              />
              <SkeletonRow />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SkeletonCard />
            <EmptyState
              icon={<Dumbbell size={18} strokeWidth={1.5} />}
              title="No workouts logged this week"
              description="Start a template or empty session to track sets, volume, and personal records."
              actionLabel="Start Workout"
              onAction={() => showToast("Action clicked", "info")}
            />
          </div>

          <ErrorState
            message="Could not reach the server to sync sessions."
            onRetry={() => showToast("Retrying...", "info")}
          />
          <OfflineBanner visible />
        </section>
      </main>

      <Sheet
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Centered Modal"
        subtitle="Uses 16 px radius and backdrop blur"
      >
        <p className="text-sm text-[var(--text-secondary)]">
          Modals portal directly to document.body so fixed navigation never overlaps them.
        </p>
      </Sheet>

      <Sheet isOpen={sheetOpen} onClose={() => setSheetOpen(false)} variant="bottom" title="Quick Start">
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" leftIcon={<Dumbbell size={16} strokeWidth={1.5} />}>
            Start Workout
          </Button>
          <Button variant="secondary" leftIcon={<Footprints size={16} strokeWidth={1.5} />}>
            Start Run
          </Button>
        </div>
      </Sheet>
    </div>
  );
};
