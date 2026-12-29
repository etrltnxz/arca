import { KeyRound, ShieldCheck, User } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ArcaLogo } from "../components/ArcaLogo";
import { SlidingTabs } from "../components/WatermelonUI";
import { useKinetic } from "../lib/KineticContext";

const SHOW_PLAYER_DEMO = import.meta.env.VITE_ENABLE_DEMO_LOGIN === "true";

export function LoginPage() {
  const { login, register } = useKinetic();
  const navigate = useNavigate();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [handle, setHandle] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    if (mode === "login") {
      const res = await login(email, password);
      setBusy(false);
      if (!res.ok) {
        setError(res.error ?? "Sign in failed.");
        return;
      }
      navigate(res.role === "admin" ? "/admin" : "/");
    } else {
      const res = await register(email, handle, password);
      setBusy(false);
      if (!res.ok) {
        setError(res.error ?? "Registration failed.");
        return;
      }
      navigate("/");
    }
  };

  return (
    <div className="max-w-lg mx-auto py-4 flex flex-col gap-6">
      <div className="rounded bg-surface-container border border-outline-variant p-6 flex flex-col gap-5">
        <div className="flex items-center gap-2.5">
          <ArcaLogo className="w-8 h-8" />
          <div>
            <h1 className="font-headline font-bold text-xl text-on-surface">
              ARCA Account Auth
            </h1>
            <p className="text-xs text-on-surface-variant">
              Sign in as Player or Administrator to verify owned game licenses and access your
              workspace.
            </p>
          </div>
        </div>

        <SlidingTabs
          options={[
            { value: "login", label: "Sign In" },
            { value: "register", label: "Create Player Account" },
          ]}
          value={mode}
          onChange={(m) => {
            setMode(m);
            setError(null);
          }}
          layoutGroupId="auth-mode-tabs"
          className="w-fit"
        />

        {error && (
          <div className="p-3 rounded bg-error/10 border border-error/50 text-xs text-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          {mode === "register" && (
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-on-surface-variant">Player Handle</span>
              <input
                type="text"
                required
                minLength={3}
                maxLength={24}
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="e.g. NovaPilot_99"
                className="rounded bg-surface-low border border-outline-variant focus:border-volt px-3 py-2 text-sm text-on-surface focus:outline-none"
              />
            </label>
          )}

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-on-surface-variant">
              {mode === "login" ? "Email or Handle" : "Email Address"}
            </span>
            <input
              type={mode === "register" ? "email" : "text"}
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={mode === "login" ? "you@arca.gg or PlayerHandle" : "you@example.com"}
              className="rounded bg-surface-low border border-outline-variant focus:border-volt px-3 py-2 text-sm text-on-surface focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-on-surface-variant">Password</span>
            <input
              type="password"
              required
              minLength={6}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="rounded bg-surface-low border border-outline-variant focus:border-volt px-3 py-2 text-sm text-on-surface focus:outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={busy}
            className="mt-1 w-full py-2.5 rounded bg-volt hover:bg-volt-hover disabled:opacity-50 text-on-volt text-sm font-bold transition-colors"
          >
            {busy
              ? "Authenticating..."
              : mode === "login"
                ? "Sign In to ARCA"
                : "Create Account (+$100 Credit)"}
          </button>
        </form>
      </div>

      {/* Security Notice & Optional Non-Admin Demo Info */}
      <div className="rounded bg-surface-low border border-outline-variant p-4 flex flex-col gap-2 text-xs text-on-surface-variant">
        <div className="flex items-center gap-2 font-semibold text-on-surface">
          <ShieldCheck className="w-4 h-4 text-cyan" />
          Role-Based Authentication &amp; License Protection
        </div>
        <p className="leading-relaxed">
          Player accounts manage personal libraries, carts, and HMAC-signed game licenses.
          Administrator credentials are managed server-side and unlock the{" "}
          <span className="font-mono text-volt">/admin</span> console automatically upon sign-in.
        </p>

        {SHOW_PLAYER_DEMO && (
          <div className="pt-2 mt-1 border-t border-outline-variant flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-on-surface">
              <User className="w-3.5 h-3.5 text-cyan" /> Demo Player handle:{" "}
              <code className="font-mono text-cyan">kaelen@arca.gg</code>
            </span>
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setEmail("kaelen@arca.gg");
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-surface-high border border-outline-variant hover:border-cyan text-on-surface font-semibold"
            >
              <KeyRound className="w-3 h-3 text-cyan" /> Fill Email
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
