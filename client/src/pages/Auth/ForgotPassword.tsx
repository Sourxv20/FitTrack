import { CloudStatus } from "./CloudStatus";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { authService } from "../../services/authService";
import { useAuth } from "../../context/AuthContext";
import { Button, Input } from "../../components/ui";
import { Logo } from "../../components/Logo";
export function ForgotPassword() {
  const login = useSearchParams()[0].get("mode") === "login";
  const { verify } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState(""),
    [code, setCode] = useState(""),
    [password, setPassword] = useState("");
  const [sent, setSent] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <main className="min-h-screen flex items-center justify-center p-5">
      <form
        className="ft-panel w-full max-w-sm space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            if (!sent) {
              const res = await authService.send(email, login ? "login" : "reset");
              setSent(res.local ? "Check the local server console." : "Check your inbox.");
            } else if (login) {
              await verify(email, code);
              navigate("/dashboard");
            } else {
              await authService.reset(email, code, password);
              navigate("/login?reset=1");
            }
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <Logo size="md" showText />
        <h1 className="text-xl font-bold">{login ? "Sign in with a code" : "Reset password"}</h1>
        <CloudStatus />
        <Input
          type="email"
          label="Email address"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setSent("");
          }}
        />
        {sent && (
          <>
            <p className="text-sm">{sent} The code expires in ten minutes.</p>
            <Input
              label="8-digit code"
              autoComplete="one-time-code"
              inputMode="numeric"
              pattern="[0-9]{8}"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
            {!login && (
              <Input
                label="New password (10+ characters)"
                type="password"
                minLength={10}
                autoComplete="new-password"
                required
                onChange={(e) => setPassword(e.target.value)}
              />
            )}
            <button
              type="button"
              className="ft-link"
              onClick={() => {
                setSent("");
                setCode("");
              }}
            >
              Request another code
            </button>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <Button fullWidth loading={busy} type="submit">
          {!sent ? "Send code" : login ? "Sign in" : "Save new password"}
        </Button>
        <Link to="/login" className="ft-link">
          Back to sign in
        </Link>
      </form>
    </main>
  );
}
