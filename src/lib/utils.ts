import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMist(mist: bigint | number): string {
  const n = typeof mist === "bigint" ? Number(mist) : mist;
  const sui = n / 1_000_000_000;
  if (sui >= 1) return `${sui.toFixed(4)} SUI`;
  if (sui >= 0.001) return `${sui.toFixed(6)} SUI`;
  return `${n.toLocaleString()} MIST`;
}
