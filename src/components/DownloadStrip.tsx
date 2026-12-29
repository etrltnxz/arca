import { CheckCircle2, Download, Pause, Play } from "lucide-react";
import { useKinetic } from "../lib/KineticContext";
import { formatEta } from "../lib/format";

export function DownloadStrip() {
  const { state, toggleDownload } = useKinetic();
  const active = state?.downloads[0];
  if (!active) return null;

  const pct = Math.min(100, Math.round((active.downloadedGb / Math.max(active.totalGb, 0.1)) * 100));
  const isCompleted = active.status === "completed";
  const isPaused = active.status === "paused";

  return (
    <div className="p-3 rounded bg-surface-low border border-outline-variant flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        {isCompleted ? (
          <CheckCircle2 className="w-4 h-4 text-volt shrink-0" strokeWidth={1.75} />
        ) : (
          <Download className="w-4 h-4 text-cyan shrink-0" strokeWidth={1.75} />
        )}
        <div className="flex flex-col min-w-0">
          <span className="text-sm font-semibold text-on-surface truncate">{active.title}</span>
          <span className="font-mono text-xs text-on-surface-variant tabular-nums">
            {active.downloadedGb.toFixed(1)} / {active.totalGb.toFixed(1)} GB •{" "}
            {isCompleted
              ? "Ready to Play"
              : isPaused
                ? "Paused"
                : `${active.speedMbps.toFixed(1)} MB/s • ${formatEta(
                    active.downloadedGb,
                    active.totalGb,
                    active.speedMbps
                  )}`}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-1 min-w-[200px] max-w-xs">
        <div className="w-full h-2 rounded-sm bg-surface-highest overflow-hidden">
          <div
            className={`h-full transition-[width] duration-300 ${isCompleted ? "bg-volt" : "bg-cyan"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <span
          className={`font-mono text-xs tabular-nums shrink-0 ${isCompleted ? "text-volt" : "text-cyan"}`}
        >
          {pct}%
        </span>
      </div>

      {!isCompleted && (
        <button
          type="button"
          onClick={() => void toggleDownload(active.id)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface-high border border-outline-variant hover:border-cyan text-xs font-semibold text-on-surface transition-colors duration-120"
        >
          {isPaused ? (
            <>
              <Play className="w-3.5 h-3.5 text-volt" strokeWidth={1.75} /> Resume
            </>
          ) : (
            <>
              <Pause className="w-3.5 h-3.5 text-on-surface-variant" strokeWidth={1.75} /> Pause
            </>
          )}
        </button>
      )}
    </div>
  );
}
