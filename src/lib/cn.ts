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
      /* The DISPLAY type steps, and this registration is not optional — without it the size
       * silently becomes a COLOUR.
       *
       * tailwind-merge's `font-size` group validates with `isTshirtSize`, and `display-xs` is not a
       * t-shirt size, so an unregistered `text-display-*` falls through to the permissive
       * `text-color` group. Measured on tailwind-merge 3.6.0 against this repo's own config:
       *
       *   bare        text-display-xs + text-quaternary  =>  text-quaternary      ← SIZE deleted
       *   bare        text-quaternary + text-display-xs  =>  text-display-xs      ← COLOUR deleted
       *   bare        text-md         + text-display-xs  =>  BOTH survive (no conflict seen)
       *   registered  text-quaternary + text-display-xs  =>  both, correctly
       *
       * All three consumers of `AVATAR_SIZE[…].text` put the colour BEFORE the size in one `cn()`,
       * so every one of them would have dropped its colour and rendered initials in the inherited
       * foreground. No type error, no lint error, no failing gate — the CSS emitted for
       * `.text-display-*` is a perfectly correct font-size utility, so the size still looks right
       * and only the colour is wrong. `.refs/untitledui-react/utils/cx.ts` contains exactly this
       * registration and nothing else, so the reference hit it too.
       *
       * `2xs` needs NO entry: `isTshirtSize("2xs")` passes (measured). */
      text: ["display-xs", "display-sm", "display-md", "display-lg", "display-xl", "display-2xl"],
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
