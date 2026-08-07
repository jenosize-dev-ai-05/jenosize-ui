import * as React from "react";

import { cn } from "./cn";
import { devWarn } from "./dev-warn";

/**
 * The "seamless" affordance — the single source of truth for **both** of its mechanisms.
 * `seamless` always means the same thing ("take this from the host, not from me"), but WHAT a
 * control gives up is that control's own business, and there are exactly two kinds of clash:
 *
 * - **Mechanism A · color-inherit** — {@link SEAMLESS_COLOR} ＋ {@link SEAMLESS_CHIP} (Badge). The
 *   host already tints its slot, so the chip stops emitting a color pair of its own and derives fill
 *   + hairline from the inherited text color. It also stops emitting a vertical box: the chip sits in
 *   the host's LINE, so its height is the host's to give. Needs **no context at all**.
 * - **Mechanism B · box-strip** — {@link SEAMLESS_CONTROL} / {@link SEAMLESS_BOX} (Button, Select,
 *   NativeSelect). The control drops its own box so it sits FLUSH inside an `<Input>` add-on slot
 *   (`leadingAddon` / `trailingAddon`). The divider + bleed are side- AND size-aware and depend on
 *   the HOST'S padding, so the host supplies them via context ({@link addonSlotClasses} +
 *   {@link SeamlessProvider}) — a `seamless` control reads the slot and needs ZERO extra caller
 *   props. Standalone (no host context) it means "boxless" only.
 *
 * Both recipes live here so a reader sees the whole affordance in one file instead of discovering
 * a second one inlined in a component. Full policy: `docs/seamless-policy.md`. Enforced by
 * `pnpm seamless:check` (which also requires every seamless-capable component to import from
 * this module rather than hand-roll a third recipe).
 *
 * This module lives in `src/lib/` (not `src/components/`) so it is invisible to the
 * dependency-graph gate — foundation components (Button, Badge) may import it with zero graph
 * edges, exactly like `cn` and `scroll-fade`.
 */

/** The three-step control ladder, shared by both mechanisms (a chip's own size · a host field's). */
export type SeamlessSize = "sm" | "md" | "lg";

// ── Mechanism A · color-inherit (no context) ─────────────────────────────────

/**
 * A color-inherit `seamless` control's WHOLE recipe (today: `Badge`) — the host dictates the color.
 * Mirrors `NativeSelect seamless`'s `text-inherit`: the tone lives in ONE place (the host slot), not
 * in a per-host recipe. A tab strip already tints itself per variant AND state
 * (`text-tertiary` → `data-[active]:text-brand-secondary` underline / `data-[active]:text-primary` pill) and a
 * tag pill tints its content, so the chip tracks the host with **no provider and no context**. The
 * soft fill and hairline derive from that inherited color instead of a token pair, which is the
 * whole point — one recipe serves every host.
 *
 * It carries the color **and the vertical box** ({@link SEAMLESS_CHIP}), but not the horizontal
 * scale: CSS inheritance cannot hand over a padding/text step, so the caller still picks the chip's
 * `size`/`shape` at the call site. That is the one thing Mechanism B does better (it passes
 * `{ side, size }` by context) — a deliberate trade, see `docs/seamless-policy.md`.
 */
export const SEAMLESS_COLOR = "bg-current/10 text-inherit ring-1 ring-inset ring-current/20";

/**
 * A color-inherit chip's VERTICAL BOX, keyed by the chip's own `size` — the second half of
 * Mechanism A, and the reason it is a recipe and not just a color string.
 *
 * A chip sits inside the host's line (a tag's label row, a tab, a sidebar row), so **the host owns
 * the height**: the chip emits no `py-*` at all and lands exactly on its own line box — 18px at
 * `text-xs`, 20px at `text-sm`. Emit vertical padding instead and the chip becomes TALLER than the
 * line it sits in, at which point it — not the label — sets the host's height: that is what pushed a
 * `<Tag>` with a count to 26px against 24px for its plain siblings, and left ~2px of clearance
 * around the chip (which reads as "the padding is too small" when the box is in fact too big).
 *
 * `min-h` rather than a hard `h-*`: it floors a glyph-only chip whose content is shorter than the
 * line box, and it stays wrap-safe — a `<Badge seamless wrap>` is not a count chip and must grow.
 * The matching `min-w` is the "at least square" floor, so a one-character count is a square and not
 * a portrait sliver; it needs `justify-center` on the root to actually center the digit (Badge's
 * `BASE`). Same idiom as the library's other count chip, `COUNT_PILL` in `Indicator.tsx`.
 */
export const SEAMLESS_CHIP: Record<SeamlessSize, string> = {
  sm: "min-h-4.5 min-w-4.5", // 18px — the text-xs line box
  md: "min-h-5 min-w-5", //     20px — the text-sm line box
  lg: "min-h-5 min-w-5", //     20px — text-sm too; only the horizontal pad steps at lg
};

/**
 * A color-inherit **dot**'s whole recipe (today: `Indicator`) — Mechanism A's second member.
 *
 * The chip recipe above inherits color as a TRANSLUCENT wash (`bg-current/10` + a `/20` hairline)
 * because a chip carries text that has to stay legible on it. A dot carries nothing, so it inherits
 * the color at FULL strength: `bg-current` and no ring. That is why this is a second export and not a
 * reuse — at 10% alpha a dot is a ghost.
 *
 * **The size is here, not on the `size` ramp, and it is FLAT.** A dot in a host slot has exactly one
 * job (echo the host's tone at a glance) and `Badge`'s own leading dot — which this replaces — was a
 * constant 5.5px at every badge size, matching Untitled UI's constant 8×8 Dot SVG. So a seamless dot
 * is 6px whatever the host's size, and `size` is simply not consulted. Adding a 6px step to
 * {@link IndicatorSize} instead would have made `<Indicator size="xs" count={3}/>` spellable — a
 * 6px box cannot hold a digit, so the type would have invented a broken state (AGENTS.md §4).
 *
 * Unlike {@link SEAMLESS_CHIP} this needs no `min-h`/`min-w` floor: a dot IS a fixed square, so
 * there is no content that could make it taller than the host's line.
 *
 * Two fields rather than one class string because a dot is two elements — an outer box that sizes it
 * and an inner disc that fills it (the `pulse` ring needs a positioned parent). `bg-current` on the
 * outer box would paint a 6px SQUARE behind the round inner one, since only the inner carries
 * `rounded-full`.
 */
export const SEAMLESS_DOT = { box: "size-1.5", fill: "bg-current" } as const;

/**
 * The squarish count chip's HORIZONTAL padding — Untitled UI's own values for this exact element
 * (`components/base/tags/tags.tsx`, the `count` span: `px-1` · `px-1.25` · `px-1.5`), which are a
 * step tighter than a standalone badge's `px-1.5/2/2.5`.
 *
 * UUI ships **two** count elements and we clone both with ONE `seamless` Badge, split by `shape`:
 * a **tag's** count is that tight bespoke span (our `shape="badge"`, this map), while a **tab's** is
 * a real `<Badge size="sm" type="pill-color">` at `px-2` (our `shape="pill"`, whose `GEO_BASE` row
 * already matches it exactly — so a pill chip must NOT take this). Hence the tightening is keyed on
 * shape in `Badge.tsx`, not applied to every seamless chip.
 *
 * It is also what makes {@link SEAMLESS_CHIP}'s floor bite: at the roomier standalone padding a
 * single digit already measured wider than the line box (19.8 × 18), so the floor never engaged and
 * the chip read as a slightly-landscape box. At these values a one-digit count is a true square.
 */
export const SEAMLESS_CHIP_PX: Record<SeamlessSize, string> = {
  sm: "px-1", //    4px — UUI tag count, sm
  md: "px-1.25", // 5px — UUI tag count, md
  lg: "px-1.5", //  6px — UUI tag count, lg
};

/**
 * Digits share one advance width, so a chip whose count ticks over (9→10→11) grows exactly once
 * instead of twitching on every change. Applies to the count chip only — a standalone badge's label
 * keeps the same proportional figures as the text around it.
 */
export const SEAMLESS_CHIP_NUM = "tabular-nums";

// ── Mechanism B · host-owned chrome + child box-strip ────────────────────────

export type SeamlessSide = "leading" | "trailing";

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
  return side === "leading" ? "border-r border-primary" : "border-l border-primary";
}

/**
 * Neutralize a control's OWN box so it sits flush. No `border-0`: our controls draw their
 * edge with `ring`, so `tailwind-merge` collapses `rounded-lg`/`shadow-*`/`ring-1`/`bg-primary`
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
export const SEAMLESS_CONTROL = `h-auto self-stretch hover:bg-transparent data-[loading]:bg-transparent before:hidden ${SEAMLESS_BOX}`;

/**
 * Variants whose FOREGROUND only reads on their own fill, and so cannot survive the fill being
 * dropped. `bg-transparent` conflicts with `bg-*` and wins; `text-fg-white` conflicts with
 * nothing in {@link SEAMLESS_BOX} and survived — so `<Button seamless>` (and `seamless` is
 * spelled on the DEFAULT variant more often than any other) rendered a near-white label on the
 * field's white background. Measured on the resolved class list, not inferred.
 *
 * A set rather than a `variant === "primary"` test: "my text is on my fill" is a property OF the
 * variant, and the next solid variant must be added here, not discovered by someone screenshotting
 * an invisible button.
 */
export const SEAMLESS_FILL_COUPLED_FG: ReadonlySet<string> = new Set(["primary"]);

/** The foreground a fill-coupled variant falls back to once seamless drops its fill: the HOST's,
 *  by inheritance — the same "take it from the host, not from me" the affordance is named for, and
 *  the same mechanism `<Badge seamless>` uses for its colour. The host add-on slot already owns the
 *  affix tone ({@link addonSlotClasses}), so inheriting is not a guess. */
export const SEAMLESS_INHERIT_FG = "text-inherit [&_svg]:text-inherit hover:text-inherit hover:[&_svg]:text-inherit";

/**
 * The STATIC host add-on slot `<Input>` renders around `leadingAddon`/`trailingAddon`. It owns
 * the input-group chrome — the placement-aware divider, the size-matched bleed, and the muted
 * affix tone (`fg-muted`, inherited by text children) — so every add-on (a static `InputAddon`
 * or a `seamless` control) reads as one integrated segment, and the divider never crosses the
 * focus outline. `items-stretch` makes the child fill the field height.
 */
export function addonSlotClasses(side: SeamlessSide, size: SeamlessSize): string {
  return cn("flex shrink-0 items-stretch self-stretch text-tertiary", seamlessDivider(side), seamlessBleed(side, size));
}

/**
 * Dev-only diagnostic for the ONE policy the field-wrapped seamless controls share
 * (`docs/seamless-policy.md`): `seamless` bypasses `FieldFrame`, so `label`/`hint`/`error`
 * are silently dropped. Both `Select` and `NativeSelect` call this so the guard has a single
 * implementation instead of one control warning and the other staying quiet. No-op in
 * production (and when no field chrome was passed).
 */
export function warnSeamlessFieldChrome(component: string, chrome: { label?: unknown; hint?: unknown; error?: unknown }): void {
  const dropped = (["label", "hint", "error"] as const).filter((key) => chrome[key] != null && chrome[key] !== "");
  if (dropped.length === 0) return;
  const names = dropped.map((key) => `\`${key}\``).join(", ");
  devWarn(`<${component} seamless> drops the field chrome — ${names} ${dropped.length > 1 ? "are" : "is"} ignored; use \`aria-label\`.`);
}
