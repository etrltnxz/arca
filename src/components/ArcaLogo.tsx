import { cn } from "../lib/format";

/**
 * ARCA Brand Mark — Inverted Valorant-inspired geometric "A"
 * Pure Volt Green (#C8FF2E) vector with no background container.
 */
export function ArcaLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("w-6 h-6 text-volt shrink-0", className)}
    >
      {/* Left-to-apex full rising blade (inverted V left stroke) */}
      <path d="M2 27V16L11 5H19.5L2 27Z" fill="currentColor" />
      {/* Right lower diagonal slash (inverted V right stroke) */}
      <path d="M30 27V16L24.5 9.5H16.5L30 27Z" fill="currentColor" />
    </svg>
  );
}
