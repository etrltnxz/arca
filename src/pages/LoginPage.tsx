import { KeyRound, Shield, User } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ArcaLogo } from "../components/ArcaLogo";
import { SlidingTabs } from "../components/WatermelonUI";
import { useKinetic } from "../lib/KineticContext";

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

  const quickLogin = async (demoEmail: string, demoPassword: string) => {
    setError(null);
    setBusy(true);
    const res = await login(demoEmail, demoPassword);
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? "Demo login failed.");
      return;
    }
    navigate(res.role === "admin" ? "/admin" : "/");
  };

  return (
    <div className="max-w-lg mx-auto py-4 flex flex-col gap-6">
      <div className="rounded bg-surface-container border border-outline-variant p-6 flex flex-col gap-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ArcaLogo className="w-8 h-8" />
            <div>
              <h1 className="font-headline font-bold text-xl text-on-surface">
                ARCA Account Auth
              </h1>
              <p className="text-xs text-on-surface-variant">
                Sign in as Player or Admin to verify game licenses and access your workspace.
              </p>
            </div>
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
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={mode === "login" ? "kaelen@arca.gg or admin@arca.gg" : "you@example.com"}
              className="rounded bg-surface-low border border-outline-variant focus:border-volt px-3 py-2 text-sm text-on-surface focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-on-surface-variant">Password</span>
            <input
              type="password"
              required
              minLength={6}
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

      {/* Quick Role Testing Cards */}
      <div className="rounded bg-surface-low border border-outline-variant p-5 flex flex-col gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-on-surface">
          <KeyRound className="w-4 h-4 text-cyan" />
          One-Click Role Access (User &amp; Admin)
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void quickLogin("kaelen@arca.gg", "arca123")}
            className="p-3.5 rounded bg-surface-container border border-outline-variant hover:border-cyan text-left transition-colors flex flex-col gap-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-on-surface">
                <User className="w-4 h-4 text-cyan" /> Player Account
              </span>
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm bg-surface-high text-cyan">
                USER
              </span>
            </div>
            <span className="font-mono text-[11px] text-on-surface-variant">
              kaelen@arca.gg / arca123
            </span>
            <span className="text-[11px] text-on-surface-variant">
              5 licensed games • $64.20 wallet
            </span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => void quickLogin("admin@arca.gg", "admin123")}
            className="p-3.5 rounded bg-surface-container border border-outline-variant hover:border-volt text-left transition-colors flex flex-col gap-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-on-surface">
                <Shield className="w-4 h-4 text-volt" /> Admin Account
              </span>
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm bg-volt text-on-volt font-bold">
                ADMIN
              </span>
            </div>
            <span className="font-mono text-[11px] text-on-surface-variant">
              admin@arca.gg / admin123
            </span>
            <span className="text-[11px] text-on-surface-variant">
              Full Admin Dashboard, Catalog CRUD &amp; License Control
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
