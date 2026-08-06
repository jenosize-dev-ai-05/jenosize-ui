import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Our `@theme` adds custom box-shadow utilities beyond Tailwind's default scale
// (`shadow-skeuomorphic`, `shadow-3xl`). Register them in the box-shadow class group so
// tailwind-merge treats them as conflicting with `shadow-none` / `shadow-*` — otherwise a
// later `shadow-none` can't override `shadow-skeuomorphic` (both survive and the skeuomorphic
// inset ring stacks through, e.g. a `seamless` control keeping a stray box).
//
// `--ease-drawer` is the same hazard on the `ease-*` scale, and it bit exactly as described
// above: `DRAWER_BACKDROP_MOTION` composes `ease-drawer` over the shared `BACKDROP_MOTION`'s
// `ease-out`, both survived the merge, and the scrim silently animated on `ease-out` while the
// panel it is supposed to move WITH used the drawer curve. Measured, not theorised — the
// duration override in the same `cn()` applied fine, which is what made it invisible. This one
// extends `theme` rather than `classGroups` because it is a custom VALUE on a scale Tailwind
// already owns (tailwind-merge resolves the `ease` group through `fromTheme('ease')`), not a
// new group; add any future `@theme` `--ease-*` here too.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      shadow: [{ shadow: ["skeuomorphic", "3xl"] }],
    },
    theme: {
      ease: ["drawer"],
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
