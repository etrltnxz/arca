import { CheckCircle2, KeyRound, Lock, Play, ShieldAlert, ShieldCheck, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useKinetic } from "../lib/KineticContext";
import type { LicenseVerificationResult } from "../lib/types";
import { CopyKeyButton, KINETIC_EASE } from "./WatermelonUI";

export function LicenseAuthModal() {
  const {
    state,
    licenseModalGameId,
    closeLicenseModal,
    verifyLicense,
    launchGame,
  } = useKinetic();
  const navigate = useNavigate();

  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<LicenseVerificationResult | null>(null);

  const game = state?.games.find((g) => g.id === licenseModalGameId) ?? null;

  useEffect(() => {
    if (!licenseModalGameId) {
      setResult(null);
      return;
    }
    let cancelled = false;
    setChecking(true);
    setResult(null);

    const run = async () => {
      const res = await verifyLicense(licenseModalGameId);
      if (!cancelled) {
        setResult(res);
        setChecking(false);
      }
    };
    void run();

    return () => {
      cancelled = true;
    };
  }, [licenseModalGameId, verifyLicense]);

  if (!licenseModalGameId || !game) return null;

  return createPortal(
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16, ease: KINETIC_EASE }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-surface-lowest/85 p-4"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) closeLicenseModal();
        }}
      >
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Game License Authentication"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          transition={{ duration: 0.2, ease: KINETIC_EASE }}
          className="w-full max-w-lg rounded bg-surface-container border border-outline-variant overflow-hidden shadow-2xl"
        >
          {/* Header */}
          <div className="px-5 py-3.5 bg-surface-lowest border-b border-outline-variant flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-volt" strokeWidth={1.75} />
              <span className="font-headline font-bold text-sm text-on-surface">
                ARCA Ownership &amp; License Authentication
              </span>
            </div>
            <button
              type="button"
              onClick={closeLicenseModal}
              aria-label="Close license verification"
              className="text-on-surface-variant hover:text-on-surface"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 flex flex-col gap-4">
            {/* Game banner preview */}
            <div className="flex items-center gap-3.5 p-3 rounded bg-surface-low border border-outline-variant">
              <img
                src={game.coverImage}
                alt={game.title}
                className="w-16 h-12 rounded-sm object-cover border border-outline-variant shrink-0"
              />
              <div className="min-w-0">
                <div className="text-sm font-bold text-on-surface truncate">{game.title}</div>
                <div className="text-xs text-on-surface-variant">
                  {game.developer} • {game.category}
                </div>
              </div>
            </div>

            {checking ? (
              <div className="p-5 rounded bg-surface-low border border-outline-variant flex flex-col items-center gap-2 text-center">
                <span className="font-mono text-xs text-cyan">
                  Verifying account ownership &amp; HMAC-SHA256 license signature...
                </span>
              </div>
            ) : result?.verified ? (
              <div className="flex flex-col gap-3">
                <div className="p-3.5 rounded bg-volt/10 border border-volt/50 flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 text-volt shrink-0" strokeWidth={1.75} />
                  <div>
                    <div className="text-sm font-bold text-volt">License Authenticated</div>
                    <div className="text-xs text-on-surface-variant">
                      Ownership verified for <strong className="text-on-surface">{result.ownerHandle}</strong> ({result.edition} Edition)
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded bg-surface-low border border-outline-variant space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-on-surface-variant">License Key</span>
                    <div className="flex items-center gap-2">
                      <code className="font-mono text-on-surface font-semibold">
                        {result.licenseKey}
                      </code>
                      {result.licenseKey && <CopyKeyButton value={result.licenseKey} />}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-on-surface-variant">SHA-256 Signature</span>
                    <code className="font-mono text-cyan text-[11px] truncate max-w-[220px]">
                      {result.signature}
                    </code>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-on-surface-variant">Offline Launch Token</span>
                    <code className="font-mono text-on-surface-variant text-[11px]">
                      {result.offlineToken}
                    </code>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-outline-variant">
                    <span className="text-on-surface-variant">Audit Status</span>
                    <span className="inline-flex items-center gap-1 font-mono text-volt">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Logged to ARCA Server
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={closeLicenseModal}
                    className="px-3.5 py-2 rounded bg-surface-high border border-outline-variant text-xs font-semibold text-on-surface"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await launchGame(game.id);
                      if (ok) closeLicenseModal();
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-volt hover:bg-volt-hover text-on-volt text-xs font-bold"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" /> Launch Authenticated Game
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="p-3.5 rounded bg-error/10 border border-error/50 flex items-start gap-3">
                  {result?.reason === "UNAUTHENTICATED" ? (
                    <Lock className="w-5 h-5 text-error shrink-0 mt-0.5" strokeWidth={1.75} />
                  ) : (
                    <ShieldAlert className="w-5 h-5 text-error shrink-0 mt-0.5" strokeWidth={1.75} />
                  )}
                  <div>
                    <div className="text-sm font-bold text-error">
                      {result?.reason === "UNAUTHENTICATED"
                        ? "Sign In Required to Authenticate Game"
                        : result?.reason === "LICENSE_REVOKED"
                          ? "License Revoked by Administrator"
                          : "No Valid Game License Found"}
                    </div>
                    <p className="text-xs text-on-surface-variant mt-1">
                      {result?.reason === "UNAUTHENTICATED"
                        ? "Sign in with an ARCA account to verify your owned game licenses and launch titles."
                        : result?.reason === "LICENSE_REVOKED"
                          ? `License ${result.licenseKey} for ${result.ownerHandle} has been suspended. Contact an Admin to restore access.`
                          : `Account ${result?.ownerHandle ?? "Guest"} does not hold an active license for ${game.title}.`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={closeLicenseModal}
                    className="px-3.5 py-2 rounded bg-surface-high border border-outline-variant text-xs font-semibold text-on-surface"
                  >
                    Cancel
                  </button>
                  {result?.reason === "UNAUTHENTICATED" ? (
                    <button
                      type="button"
                      onClick={() => {
                        closeLicenseModal();
                        navigate("/login");
                      }}
                      className="px-4 py-2 rounded bg-volt hover:bg-volt-hover text-on-volt text-xs font-bold"
                    >
                      Sign In Now
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        closeLicenseModal();
                        navigate(`/game/${game.slug}`);
                      }}
                      className="px-4 py-2 rounded bg-volt hover:bg-volt-hover text-on-volt text-xs font-bold"
                    >
                      Acquire License on Store
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
}
