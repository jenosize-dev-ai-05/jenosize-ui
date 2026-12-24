import { clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// src/lib/cn.ts
var twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      shadow: [{ shadow: ["skeuomorphic"] }]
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
      text: ["display-xs", "display-sm", "display-md", "display-lg", "display-xl", "display-2xl"]
    }
  }
});
function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export { cn };
//# sourceMappingURL=chunk-ZSNJ6UA3.js.map
//# sourceMappingURL=chunk-ZSNJ6UA3.js.map