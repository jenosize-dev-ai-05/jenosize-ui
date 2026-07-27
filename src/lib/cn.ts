import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Our `@theme` adds custom box-shadow utilities beyond Tailwind's default scale
// (`shadow-skeuomorphic`, `shadow-3xl`). Register them in the box-shadow class group so
// tailwind-merge treats them as conflicting with `shadow-none` / `shadow-*` — otherwise a
// later `shadow-none` can't override `shadow-skeuomorphic` (both survive and the skeuomorphic
// inset ring stacks through, e.g. a `seamless` control keeping a stray box).
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      shadow: [{ shadow: ["skeuomorphic", "3xl"] }],
    },
  },
});

/**
 * Merge class strings: `clsx` resolves conditionals, `tailwind-merge` de-dupes
 * conflicting Tailwind utilities (last wins). The single allowed escape hatch for
 * layout/spacing overrides on jenosizeui components.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
