import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { Logo } from "../../components/Logo";
import { Button, Input } from "../../components/ui";

export const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes("@")) return;
    setSent(true);
  };

  return (
    <main className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] flex flex-col justify-between p-6 sm:p-10">
      <div>
        <Link to="/" aria-label="FitTrack Home">
          <Logo size="md" showText />
        </Link>
      </div>

      <div className="w-full max-w-md mx-auto bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-6 sm:p-8 space-y-5">
        {sent ? (
          <div className="space-y-4 text-center py-2">
            <div className="w-10 h-10 rounded-[8px] bg-[var(--status-success-bg)] text-[var(--status-success)] flex items-center justify-center mx-auto">
              <CheckCircle2 size={20} strokeWidth={1.5} />
            </div>
            <h1 className="text-xl font-bold">Check your inbox</h1>
            <p className="text-sm text-[var(--text-secondary)]">
              If an account exists for <strong className="text-[var(--text-primary)]">{email}</strong>, password recovery instructions have been queued. You can also explore the app right away via the Demo Account on the sign-in page.
            </p>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 text-sm font-medium text-[var(--accent-text)] hover:underline"
            >
              <ArrowLeft size={14} strokeWidth={1.5} /> Back to sign in
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-1">
              <h1 className="text-2xl font-bold tracking-tight">Reset password</h1>
              <p className="text-sm text-[var(--text-secondary)]">
                Enter the email address associated with your FitTrack account.
              </p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Email Address"
                type="email"
                required
                placeholder="athlete@fittrack.app"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Button type="submit" variant="primary" size="lg" fullWidth>
                Send reset instructions
              </Button>
            </form>
            <div className="text-center pt-1">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <ArrowLeft size={14} strokeWidth={1.5} /> Back to sign in
              </Link>
            </div>
          </>
        )}
      </div>

      <div />
    </main>
  );
};
