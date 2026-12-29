import { Check, Copy } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState, type ReactNode } from "react";
import { cn } from "../lib/format";

/**
 * Watermelon UI (ui.watermelon.sh) inspired motion primitives,
 * tuned for KINETIC Volt Obsidian's sharp industrial easing (cubic-bezier 0.2, 0, 0, 1).
 */
export const KINETIC_EASE = [0.2, 0, 0, 1] as const;

export interface SlidingTabOption<T extends string> {
  value: T;
  label: string;
  count?: number;
  icon?: ReactNode;
}

export function SlidingTabs<T extends string>({
  options,
  value,
  onChange,
  layoutGroupId,
  className,
}: {
  options: SlidingTabOption<T>[];
  value: T;
  onChange: (next: T) => void;
  layoutGroupId: string;
  className?: string;
}) {
  const reduced = useReducedMotion();

  return (
    <div
      role="tablist"
      className={cn(
        "inline-flex flex-wrap items-center gap-1 p-1 rounded bg-surface-low border border-outline-variant",
        className
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "relative px-3 py-1.5 rounded-sm text-xs font-semibold transition-colors duration-120 inline-flex items-center gap-1.5",
              active ? "text-on-volt" : "text-on-surface-variant hover:text-on-surface"
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutGroupId}
                transition={reduced ? { duration: 0 } : { duration: 0.2, ease: KINETIC_EASE }}
                className="absolute inset-0 rounded-sm bg-volt"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {opt.icon}
              <span>{opt.label}</span>
              {opt.count !== undefined && (
                <span
                  className={cn(
                    "font-mono text-[11px] tabular-nums",
                    active ? "text-on-volt/80" : "text-on-surface-variant"
                  )}
                >
                  {opt.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function CopyKeyButton({
  value,
  label = "Copy Key",
  className,
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in non-HTTPS iframe; ignore cleanly
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border text-xs font-semibold transition-colors duration-120 overflow-hidden",
        copied
          ? "bg-volt/15 border-volt text-volt"
          : "bg-surface-high border-outline-variant hover:border-volt text-on-surface",
        className
      )}
    >
      <AnimatePresence mode="wait" initial={false}>
        {copied ? (
          <motion.span
            key="copied"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.14, ease: KINETIC_EASE }}
            className="inline-flex items-center gap-1.5"
          >
            <Check className="w-3.5 h-3.5" strokeWidth={2} />
            Copied
          </motion.span>
        ) : (
          <motion.span
            key="copy"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.14, ease: KINETIC_EASE }}
            className="inline-flex items-center gap-1.5"
          >
            <Copy className="w-3.5 h-3.5" strokeWidth={1.75} />
            {label}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
