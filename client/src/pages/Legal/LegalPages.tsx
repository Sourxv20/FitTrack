import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Logo } from "../../components/Logo";

export const Privacy: React.FC = () => (
  <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)]">
    <header className="border-b border-[var(--border-default)] px-4 sm:px-6 h-16 flex items-center justify-between max-w-4xl mx-auto">
      <Link to="/" aria-label="FitTrack Home">
        <Logo size="sm" showText />
      </Link>
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft size={14} strokeWidth={1.5} /> Back to home
      </Link>
    </header>
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--status-success)] bg-[var(--status-success-bg)] px-3 py-1 rounded-[8px]">
        <ShieldCheck size={14} strokeWidth={1.5} />
        Privacy & Location Policy
      </div>
      <h1 className="text-3xl font-bold tracking-tight">Privacy Policy</h1>
      <section className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-6 space-y-4 text-sm text-[var(--text-secondary)] leading-relaxed">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)] mb-1">1. Location Data</h2>
          <p>
            FitTrack requests browser geolocation access only when you initiate a run or tap Locate Me on the
            Running screen. Coordinates are used strictly to compute distance, pace, splits, and route maps inside
            your own account. Location coordinates are never tracked in the background when you are not recording
            a run, and never sold or shared with third-party advertisers.
          </p>
        </div>
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)] mb-1">
            2. Workout & Account Storage
          </h2>
          <p>
            The app keeps an account-specific cache, drafts and pending uploads in this browser. Progress photos
            stay on this device. Clearing site data removes them and any unsynced changes. Private runs skip
            location storage and route recovery. Map tiles use CARTO when a map is shown. Coach mode stores
            entered names and results with your account.
          </p>
        </div>
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)] mb-1">
            3. Export & Account Deletion
          </h2>
          <p>
            You can export all workout and run records in CSV, JSON, or GPX format at any time, or permanently
            delete your account from Profile.
          </p>
        </div>
      </section>
    </main>
  </div>
);

export const Terms: React.FC = () => (
  <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)]">
    <header className="border-b border-[var(--border-default)] px-4 sm:px-6 h-16 flex items-center justify-between max-w-4xl mx-auto">
      <Link to="/" aria-label="FitTrack Home">
        <Logo size="sm" showText />
      </Link>
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft size={14} strokeWidth={1.5} /> Back to home
      </Link>
    </header>
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Terms of Service</h1>
      <section className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-6 space-y-4 text-sm text-[var(--text-secondary)] leading-relaxed">
        <p>
          FitTrack provides strength logging, run distance tracking, and Yo-Yo IR1 conditioning tools for
          informational and personal training purposes. Always confirm equipment safety, warm up appropriately,
          and consult a medical professional before beginning high-intensity exercise.
        </p>
        <p>
          Browser GPS accuracy depends on your device hardware, satellite reception, and keeping the browser tab
          open during an active run.
        </p>
      </section>
    </main>
  </div>
);
