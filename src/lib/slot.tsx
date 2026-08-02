import * as React from "react";

import { cn } from "./cn";

/**
 * The canonical `leading` / `trailing` slot wrapper — ONE place that decides the two things every
 * slot host used to decide on its own (and disagreed about): the **a11y semantics** and the layout
 * of the caller's node. Full policy: `docs/slot-policy.md`; enforced by `pnpm slots:check`.
 *
 * **The rule is OWNERSHIP, not appearance.** A slot receives a node the CALLER composed, so the
 * NODE owns its own semantics and this wrapper stays out of the way:
 *
 * - `<Indicator>` already `aria-hidden`s its own visual and exposes a `label` for the rare case it
 *   is not decorative.
 * - a bare `<svg>` has no accessible name, so AT skips it whether or not we hide it.
 * - an `<Avatar>` carries its own `alt`.
 * - a count `<Badge seamless>8</Badge>` is **real information** that must be announced.
 *
 * So a slot must NOT blanket-`aria-hidden` the caller's node. `aria-hidden` on an ancestor is a
 * **one-way door** — a caller cannot un-hide from inside it — and hiding by default silently
 * dropped counts from the accessible name (the same chip was announced inside a `Tag` and silent
 * inside `Tabs`). Choosing "announce" leaves the caller a way out (hide the node, or set the host's
 * `aria-label`); choosing "hide" leaves none.
 *
 * A component's **own fixed glyph** — a Select chevron, Input's password eye, a dismiss ✕, a
 * spinner, a presentational checkbox marker — is a different thing: the component authored it, it is
 * decorative by construction, and it keeps its `aria-hidden` where it is rendered. Do **not** route
 * those through here.
 *
 * This module lives in `src/lib/` (not `src/components/`) so it is invisible to the dependency-graph
 * gate — foundation components import it with zero graph edges, like `cn` and `seamless`.
 */
export interface SlotProps {
  /** The node the caller passed to `leading` / `trailing`. */
  children: React.ReactNode;
  /**
   * `"node"` (default) — the caller's node decides its own semantics; the wrapper adds none.
   *
   * `"text"` — the one decorative case a slot DOES own: a **string** passed to `leading`/`trailing`
   * renders as a muted text affix (`"$"`, `"https://"`). The component authored its meaning, it
   * duplicates context the field already conveys, and there is no node to carry semantics — so it
   * is `aria-hidden`.
   */
  tone?: "node" | "text";
  /** Host-specific geometry: the bare-`<svg>` cap (`SLOT_ICON[size]`, `GLYPH`, …), tone, alignment. */
  className?: string;
}

export function Slot({ children, tone = "node", className }: SlotProps) {
  return (
    <span aria-hidden={tone === "text" ? true : undefined} className={cn("inline-flex shrink-0", className)}>
      {children}
    </span>
  );
}
