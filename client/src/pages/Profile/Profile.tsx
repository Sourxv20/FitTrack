import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Download, Trash2, AlertTriangle } from "lucide-react";
import { profileService } from "../../services/workoutService";
import { useAuth } from "../../context/AuthContext";
import { useUnits } from "../../context/UnitsContext";
import { useToast } from "../../context/ToastContext";
import { convertWeight, toKg } from "../../utils/metrics";
import { Button, Input, Select, Avatar, StatTile, Sheet } from "../../components/ui";

export const Profile: React.FC = () => {
  const { user, isDemo, updateUser, logout } = useAuth();
  const { units, weightUnit } = useUnits();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [heightCm, setHeightCm] = useState("175");
  const [weightDisplay, setWeightDisplay] = useState("74");
  const [fitnessGoal, setFitnessGoal] = useState("Build muscle");
  const [runningGoal, setRunningGoal] = useState("5K Run");
  const [bio, setBio] = useState("");

  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name || "");
    setUsername(user.username || "");
    setHeightCm(String(user.profile?.height || 175));
    const kg = user.profile?.weight || 74;
    setWeightDisplay(String(convertWeight(kg, units)));
    setFitnessGoal(user.profile?.fitnessGoal || "Build muscle");
    setRunningGoal(user.profile?.runningGoal || "5K Run");
    setBio(user.profile?.bio || "");
  }, [user, units]);

  const biometrics = useMemo(() => {
    const h = parseFloat(heightCm) || 175;
    const wKg = toKg(parseFloat(weightDisplay) || 74, units);
    const hM = h / 100;
    const bmi = hM > 0 ? Number((wKg / (hM * hM)).toFixed(1)) : 0;
    const bmr = Math.round(10 * wKg + 6.25 * h - 5 * 26 + 5);
    return { bmi, bmr };
  }, [heightCm, weightDisplay, units]);

  const memberSince = useMemo(() => {
    if (!user?.createdAt) return "Recently joined";
    const dt = new Date(user.createdAt);
    if (Number.isNaN(dt.getTime())) return "Recently joined";
    return dt.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  }, [user?.createdAt]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanU = username.trim().replace(/^@/, "").toLowerCase();
      const updated = await profileService.updateProfile({
        name: name.trim(),
        username: cleanU,
        height: parseFloat(heightCm) || null,
        weight: toKg(parseFloat(weightDisplay) || 74, units),
        fitnessGoal,
        runningGoal,
        bio,
      });
      updateUser(updated);
      showToast("Profile updated.", "success");
    } catch (err: any) {
      showToast(err?.message || "Failed to update profile.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (deleteConfirmText !== "DELETE") return;
    setDeleting(true);
    try {
      await profileService.deleteAccount();
      await logout();
      showToast("Account removed.", "info");
      navigate("/register");
    } catch (err: any) {
      showToast(err?.message || "Failed to delete account.", "error");
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <p className="text-xs font-medium text-[var(--accent-text)] uppercase tracking-wider">Athlete</p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">Profile</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Manage your identity, biometrics, and data exports.
        </p>
      </div>

      {/* Athlete Summary */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={user?.name} size="lg" />
          <div>
            <h2 className="text-lg font-semibold">{user?.name || "Athlete"}</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              @{user?.username || "athlete"} · {user?.email} · Member since {memberSince}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:w-64">
          <StatTile label="BMI" value={biometrics.bmi} />
          <StatTile label="Est. BMR" value={biometrics.bmr} unit="kcal" />
        </div>
      </div>

      {/* Edit Form */}
      <form
        onSubmit={handleSave}
        className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-6 space-y-4"
      >
        <h2 className="text-base font-semibold">Profile Details</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Username" value={username} onChange={(e) => setUsername(e.target.value)} required />
          <Input
            label="Height (cm)"
            type="number"
            value={heightCm}
            onChange={(e) => setHeightCm(e.target.value)}
          />
          <Input
            label={`Weight (${weightUnit})`}
            type="number"
            step="0.1"
            value={weightDisplay}
            onChange={(e) => setWeightDisplay(e.target.value)}
          />
          <Select
            label="Primary Strength Goal"
            value={fitnessGoal}
            onChange={(e) => setFitnessGoal(e.target.value)}
            options={[
              { value: "Build muscle", label: "Build muscle" },
              { value: "Improve strength", label: "Improve strength" },
              { value: "General fitness", label: "General fitness" },
              { value: "Fat loss", label: "Fat loss" },
            ]}
          />
          <Input label="Running Goal" value={runningGoal} onChange={(e) => setRunningGoal(e.target.value)} />
        </div>
        <Input
          label="Bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Training focus or split..."
        />

        <div className="flex justify-end pt-2">
          <Button type="submit" variant="primary" loading={saving}>
            Save Profile
          </Button>
        </div>
      </form>

      {/* Secure Data Export */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold">Data Export</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Download your workouts and GPS tracks cleanly without exposing session credentials in URLs.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              profileService
                .exportData("csv")
                .then(() => showToast("Downloaded CSV.", "success"))
                .catch(() => showToast("Export unavailable. Check your connection.", "error"))
            }
            leftIcon={<Download size={14} strokeWidth={1.5} />}
          >
            Export CSV
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              profileService
                .exportData("json")
                .then(() => showToast("Downloaded JSON.", "success"))
                .catch(() => showToast("Export unavailable. Check your connection.", "error"))
            }
            leftIcon={<Download size={14} strokeWidth={1.5} />}
          >
            Export JSON
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              profileService
                .exportData("gpx")
                .then(() => showToast("Downloaded GPX.", "success"))
                .catch(() => showToast("Export unavailable. Check your connection.", "error"))
            }
            leftIcon={<Download size={14} strokeWidth={1.5} />}
          >
            Export GPX Runs
          </Button>
        </div>
      </section>

      {/* Danger Zone */}
      <section className="bg-[var(--bg-surface)] border border-[var(--status-error)]/30 rounded-[12px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[var(--status-error)]">
            {isDemo ? "Reset Demo Session" : "Delete Account"}
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            {isDemo
              ? "Clear demo session state and return to registration."
              : "Permanently remove your profile, workout history, and runs."}
          </p>
        </div>
        <Button
          variant="destructive"
          size="sm"
          onClick={() => setDeleteOpen(true)}
          leftIcon={<Trash2 size={14} strokeWidth={1.5} />}
        >
          {isDemo ? "Reset Demo" : "Delete Account"}
        </Button>
      </section>

      <Sheet
        isOpen={deleteOpen}
        onClose={() => {
          setDeleteOpen(false);
          setDeleteConfirmText("");
        }}
        title="Confirm Account Deletion"
        subtitle="This action cannot be undone."
      >
        <div className="space-y-4">
          <div className="p-3 rounded-[8px] bg-[var(--status-error-bg)] text-[var(--status-error)] text-xs flex items-start gap-2">
            <AlertTriangle size={16} strokeWidth={1.5} className="shrink-0 mt-0.5" />
            <span>Type DELETE below to confirm permanent removal.</span>
          </div>
          <Input
            label="Confirmation"
            placeholder="Type DELETE"
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              loading={deleting}
              disabled={deleteConfirmText !== "DELETE"}
              onClick={handleDelete}
            >
              Confirm Delete
            </Button>
          </div>
        </div>
      </Sheet>
    </div>
  );
};
