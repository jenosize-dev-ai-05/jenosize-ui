import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge class strings: `clsx` resolves conditionals, `tailwind-merge` de-dupes
 * conflicting Tailwind utilities (last wins). The single allowed escape hatch for
 * layout/spacing overrides on jenosizeui components.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
