import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(cents: number): string {
  if (cents <= 0) return "FREE";
  return `$${(cents / 100).toFixed(2)}`;
}

export function formatEta(downloadedGb: number, totalGb: number, speedMbps: number): string {
  const remainingGb = Math.max(0, totalGb - downloadedGb);
  if (remainingGb <= 0) return "Complete";
  if (speedMbps <= 0) return "Paused";
  const remainingMb = remainingGb * 1024;
  const seconds = Math.ceil(remainingMb / speedMbps);
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s left`;
  return `${mins}m ${secs}s left`;
}
