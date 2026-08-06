import * as React from "react";

import { cn } from "../../lib/cn";

import { BOX } from "./art/box";
import { CLOUD } from "./art/cloud";
import { CREDIT_CARD } from "./art/credit-card";
import { DOCUMENTS } from "./art/documents";

import type { ArtSet } from "./art/shared";

/**
 * A line-art illustration — the large, wordless visual at the top of a state block.
 *
 * It is the heavier alternative to a glyph: a `Callout`'s icon says "this region is empty", an
 * illustration says it at page scale. Reach for it on a first-run screen, a 404 body, or a
 * whole-page empty state; keep the icon inside a card or a table body, where artwork would
 * out-shout the surrounding UI.
 *
 * **Four drawings, and deliberately only four.** They are re-expressed from Untitled UI's MIT
 * illustration set — geometry 1:1, paint re-tokenized onto our ramp — because an illustration is
 * authored artwork, not something a caller can spell. Each is drawn three times over, once per
 * size, exactly as the source does: `sm` is not `lg` scaled down, it is a simpler picture.
 *
 * **One palette, and no tone axis.** The drawing is always the reference gray, as the source is.
 * A coloured variant shipped here briefly and was reverted: a drawing is not a status signal — the
 * tone belongs to the copy and the actions beside it, and a red cloud says the same thing twice.
 * That is also why `Callout` excludes `tone` from its illustration branch (AGENTS §4: a prop with
 * nothing to do should not be spellable).
 *
 * **It is decoration and announces nothing.** The heading beside it carries the message, so the
 * root is always `aria-hidden` and there is no `alt`/`label` prop — the same rule as a component's
 * own fixed glyph (AGENTS §4).
 */
export type IllustrationType = "box" | "cloud" | "credit-card" | "documents";

/** Canonical order — playground reference grids + docs iterate this. */
export const ILLUSTRATION_TYPES = ["box", "cloud", "credit-card", "documents"] as const;

export type IllustrationSize = "sm" | "md" | "lg";

export interface IllustrationProps {
  /** Which drawing. */
  type: IllustrationType;
  /**
   * The drawing's own box. Each step is separately drawn, not scaled.
   * (Untitled UI defaults theirs to `lg`; ours is `md`, because the default size is always called
   * `md` across this library — AGENTS §4.)
   * @default "md"
   */
  size?: IllustrationSize;
  /** Layout/spacing only, merged via `cn()`. Never restyles internals. */
  className?: string;
}

const ART: Record<IllustrationType, ArtSet> = {
  box: BOX,
  cloud: CLOUD,
  "credit-card": CREDIT_CARD,
  documents: DOCUMENTS,
};

/* The drawing's box, per type per size — Untitled UI's own dimensions, kept 1:1. They are NOT one
 * ladder: each drawing has its own aspect (documents is the widest, credit-card the shortest), and
 * the confetti sits at hand-placed offsets that only hold at these exact proportions. */
const SIZE: Record<IllustrationType, Record<IllustrationSize, string>> = {
  box: { sm: "h-31.5 w-38", md: "h-37 w-43", lg: "h-45.25 w-55" },
  cloud: { sm: "h-30 w-38", md: "h-32 w-43", lg: "h-40 w-55" },
  "credit-card": { sm: "h-29.5 w-38", md: "h-35.75 w-45", lg: "h-41.75 w-55" },
  documents: { sm: "h-30 w-40.25", md: "h-34.25 w-46.25", lg: "h-41.5 w-57.5" },
};

/* The palette, and the whole of it. A drawing names no colour itself — it paints from `--art-1`…
 * `--art-4`, bound here to the four opaque illustration stops, which is what keeps the artwork
 * literally 1:1 with the reference and lets the whole thing invert for dark in one place.
 *
 * The stops come from `--color-illustration-*` rather than the `utility-gray-*` wash used by Badge
 * for two reasons: that layer is TRANSLUCENT in dark and an illustration's shapes overlap (a
 * translucent fill would let the face beneath show through), and it carries only three steps where
 * a drawing needs four. See theme.css.
 *
 * There is no tone map. That is a deletion, not an omission — see the component docblock. */
const PALETTE =
  "[--art-1:var(--color-illustration-neutral-1)] [--art-2:var(--color-illustration-neutral-2)] [--art-3:var(--color-illustration-neutral-3)] [--art-4:var(--color-illustration-neutral-4)]";

export function Illustration({ type, size = "md", className }: IllustrationProps) {
  /* Every `<filter>` / `<linearGradient>` / `<mask>` id is namespaced per render. SVG ids are
   * document-global, so the source's hardcoded `box-shadow-sm` collides the moment two of the same
   * drawing share a page — which its own reference grid does. `useId()` emits `:r0:`, and a colon
   * has to be escaped inside `url(#…)`, so strip to word characters. */
  const uid = `jz${React.useId().replaceAll(/[^a-zA-Z0-9]/g, "")}-${type}`;
  const Art = ART[type][size];

  return (
    <div aria-hidden="true" className={cn("shrink-0", SIZE[type][size], PALETTE, className)}>
      <Art uid={uid} />
    </div>
  );
}

Illustration.displayName = "Illustration";
