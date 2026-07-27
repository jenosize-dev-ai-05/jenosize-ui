import * as React from "react";

import { cn } from "./cn";

/**
 * The "seamless" affordance — the single source of truth for how an embeddable control
 * (Button, Select, NativeSelect) drops its OWN box so it sits FLUSH inside an `<Input>`
 * add-on slot (`leadingAddon` / `trailingAddon`).
 *
 * The divider + bleed are side- AND size-aware and depend on the HOST'S padding, so the
 * host (`<Input>`) supplies them via context — a `seamless` control reads the slot and
 * needs ZERO extra caller props. Standalone (no host context) `seamless` means "boxless"
 * only. Full policy: `docs/seamless-policy.md`. Enforced by `pnpm seamless:check`.
 *
 * This module lives in `src/lib/` (not `src/components/`) so it is invisible to the
 * dependency-graph gate — foundation components (Button) may import it with zero graph
 * edges, exactly like `cn` and `scroll-fade`.
 */

export type SeamlessSide = "leading" | "trailing";
export type SeamlessSize = "sm" | "md" | "lg";

export interface SeamlessSlot {
  /** Which edge of the host field this control sits on (drives divider side + bleed). */
  side: SeamlessSide;
  /** The host field's size — the bleed must cancel its padding (sm/md pad px-3, lg px-3.5). */
  size: SeamlessSize;
}

const SeamlessContext = React.createContext<SeamlessSlot | null>(null);

/** Wrap an add-on slot's content so a `seamless` control inside can self-configure. */
export const SeamlessProvider = SeamlessContext.Provider;

/** The host slot a `seamless` control is rendered into, or `null` when standalone. */
export function useSeamlessSlot(): SeamlessSlot | null {
  return React.useContext(SeamlessContext);
}

/**
 * Negative margin that cancels the host wrapper's side padding so the segment sits flush
 * to the rounded edge (paired with the wrapper's `overflow-hidden`). Size-keyed because
 * `lg` pads `px-3.5` where `sm`/`md` pad `px-3`.
 */
export function seamlessBleed(side: SeamlessSide, size: SeamlessSize): string {
  if (side === "leading") return size === "lg" ? "-ml-3.5" : "-ml-3";
  return size === "lg" ? "-mr-3.5" : "-mr-3";
}

/** Placement-aware 1px divider drawn against the field body. */
export function seamlessDivider(side: SeamlessSide): string {
  return side === "leading" ? "border-r border-border-strong" : "border-l border-border-strong";
}

/**
 * Neutralize a control's OWN box so it sits flush. No `border-0`: our controls draw their
 * edge with `ring`, so `tailwind-merge` collapses `rounded-md`/`shadow-*`/`ring-1`/`bg-bg`
 * to these, leaving them physically absent. (`shadow-none` beating the custom
 * `shadow-skeuomorphic` relies on the tailwind-merge shadow-group registration in `cn.ts`.)
 */
export const SEAMLESS_BOX = "rounded-none shadow-none ring-0 bg-transparent";

/**
 * A `seamless` control's OWN recipe: fill the host height + drop its box + drop the hover FILL.
 * That's ALL — the divider, bleed, and muted affix tone are the HOST slot's job
 * ({@link addonSlotClasses}). Rationale: (1) an interactive add-on child is `position: relative`
 * (Button's overlay anchor, NativeSelect's chevron), so a divider drawn on IT paints on top of
 * the field's inset focus outline (the "line over border" bug) — draw it on the STATIC host slot
 * instead. (2) A `hover:bg-*` FILL, clipped to the field's rounded corner, reads as a detached
 * box; inline field controls (the password reveal) hover via ICON COLOR only, so seamless does
 * too (`hover:bg-transparent`; the variant's icon-tint hover survives). Focus is the caller's job.
 */
export const SEAMLESS_CONTROL = `h-auto self-stretch hover:bg-transparent ${SEAMLESS_BOX}`;

/**
 * The STATIC host add-on slot `<Input>` renders around `leadingAddon`/`trailingAddon`. It owns
 * the input-group chrome — the placement-aware divider, the size-matched bleed, and the muted
 * affix tone (`fg-muted`, inherited by text children) — so every add-on (a static `InputAddon`
 * or a `seamless` control) reads as one integrated segment, and the divider never crosses the
 * focus outline. `items-stretch` makes the child fill the field height.
 */
export function addonSlotClasses(side: SeamlessSide, size: SeamlessSize): string {
  return cn("flex shrink-0 items-stretch self-stretch text-fg-muted", seamlessDivider(side), seamlessBleed(side, size));
}

/**
 * Dev-only diagnostic for the ONE policy the field-wrapped seamless controls share
 * (`docs/seamless-policy.md`): `seamless` bypasses `FieldFrame`, so `label`/`hint`/`error`
 * are silently dropped. Both `Select` and `NativeSelect` call this so the guard has a single
 * implementation instead of one control warning and the other staying quiet. No-op in
 * production (and when no field chrome was passed).
 */
export function warnSeamlessFieldChrome(component: string, chrome: { label?: unknown; hint?: unknown; error?: unknown }): void {
  if (typeof process === "undefined" || process.env.NODE_ENV === "production") return;
  const dropped = (["label", "hint", "error"] as const).filter((key) => chrome[key] != null && chrome[key] !== "");
  if (dropped.length === 0) return;
  const names = dropped.map((key) => `\`${key}\``).join(", ");
  console.warn(`[jenosizeui] <${component} seamless> drops the field chrome — ${names} ${dropped.length > 1 ? "are" : "is"} ignored; use \`aria-label\`.`);
}
