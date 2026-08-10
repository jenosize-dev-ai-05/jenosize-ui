/* The shared BOX of every bar-shaped Field control — the peer of `FieldFrame`.
 *
 *   FieldFrame  owns everything OUTSIDE the box: label (+ required `*`), help tooltip, hint, error.
 *   FieldShell  owns the box itself: the edge, focus + invalid + disabled state, the bar geometry,
 *               and the four caller slots (`leading`/`trailing` affix, `leading`/`trailingAddon`).
 *
 * WHY THIS EXISTS. `Input` grew the affix + add-on contract first and every sibling then either
 * hand-rolled a subset or shipped nothing — `NumberInput`'s stepper column is literally
 * `addonSlotClasses("trailing")` written out by hand. Callers move between fields in one form and
 * must not discover that `trailingAddon` works on `<Input>` but not `<Select>`, so the box chrome is
 * ONE contract exactly like the frame chrome (AGENTS §6). Adding a slot here is a fan-out across the
 * whole family, not a one-component feature.
 *
 * ── THE ORDERING RULE ───────────────────────────────────────────────────────────────────────────
 *
 * Several controls already own an edge (Combobox's chevron, Select's chevron, NumberInput's
 * steppers, PaymentInput's brand mark). A caller's node NEVER replaces one — **both stay** — and
 * their order is one rule, not a per-component table. At each edge, outermost → innermost:
 *
 *     bordered segment (add-on class) › caller affix › the component's own glyph › content
 *
 * That single rule reproduces every case the owner specified:
 *   - Combobox / Select — the chevron is a plain GLYPH, so a caller `trailing` sits OUTSIDE it and
 *     the chevron shifts inward.
 *   - NumberInput — the stepper column is a BORDERED SEGMENT, so it stays outermost and the
 *     caller's node lands inside it. Its outer corner is square for free: only the outermost child
 *     meets the shell's `overflow-hidden` rounded corner.
 *   - PaymentInput — the brand mark is a plain GLYPH, so a caller `leading` goes leftmost and the
 *     brand shifts right.
 *
 * Hence the two families of props: the CALLER's (`leading`/`trailing`/`*Addon`) and the HOST
 * component's own (`glyph*`/`segment*`). A host passes its chevron as `glyphTrailing`, never as
 * `children`, so the rule can place it.
 *
 * ── WHY AN OUTLINE, NOT A RING ──────────────────────────────────────────────────────────────────
 *
 * The resting edge is `outline-1 -outline-offset-1`. An outline paints on TOP of children, so a
 * full-height add-on divider cannot cover it; a `ring` is an inset box-shadow that child borders
 * paint over — the "eaten border" / focus-chip bug. The two occupy the identical 1px band, so the
 * swap is pixel-neutral, but only the outline survives an add-on. This is why every shell had to
 * migrate ring→outline BEFORE it could host one. See `Input.tsx`'s original note.
 */
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import { cn } from "../../lib/cn";
import { addonSlotClasses, SeamlessProvider } from "../../lib/seamless";
import { Slot } from "../../lib/slot";

import { BAR_SIZE, CONTROL_RADIUS, CONTROL_TEXT, type ControlSize, SHELL_SIZE, SLOT_ICON } from "./control-size";

/** The padding an add-on edge MUST carry, mirroring `BAR_PX` — see the `className_` note below.
 *  These are the exact values `seamlessBleed` negates, so the pair has to move together. */
const ADDON_EDGE_PL: Record<ControlSize, string> = { sm: "pl-3", md: "pl-3", lg: "pl-3.5" };
const ADDON_EDGE_PR: Record<ControlSize, string> = { sm: "pr-3", md: "pr-3", lg: "pr-3.5" };

/** Which element receives focus.
 *  `"within"` — the box WRAPS the focusable control. Every bar control: the box is a `<div>` and
 *  the `<input>` / trigger lives inside it.
 *  `"self"`   — the box IS the focusable element. A `VerificationCodeInput` slot, where the box
 *  classes land on the `<input>` itself.
 *
 *  Spelled as four literal tables rather than one interpolated prefix because Tailwind v4 scans for
 *  WHOLE class strings: a built `${v}outline-2` emits no CSS and the ring silently does not exist. */
type BoxFocus = "within" | "self";

const FOCUS_WIDEN: Record<BoxFocus, string> = {
  within: "focus-within:outline-2 focus-within:-outline-offset-2",
  self: "focus:outline-2 focus:-outline-offset-2",
};
const FOCUS_VALID: Record<BoxFocus, string> = {
  within: "outline-primary focus-within:outline-focus-ring",
  self: "outline-primary focus:outline-focus-ring",
};
const FOCUS_INVALID: Record<BoxFocus, string> = {
  within: "outline-error_subtle focus-within:outline-focus-ring-error",
  self: "outline-error_subtle focus:outline-focus-ring-error",
};
const FOCUS_DATA_INVALID: Record<BoxFocus, string> = {
  within: "data-[invalid]:outline-error_subtle data-[invalid]:focus-within:outline-focus-ring-error",
  self: "data-[invalid]:outline-error_subtle data-[invalid]:focus:outline-focus-ring-error",
};

/** The BOX every Field control draws — fill, shadow, edge, focus, invalid, disabled, radius, text
 *  size. Extracted from `FieldShell` so a control whose box is NOT a bar draws the identical
 *  treatment from ONE source: `VerificationCodeInput`'s square slot is the same box at a different
 *  geometry, and if the Input edge ever changes it must change there too.
 *
 *  Deliberately EXCLUDES everything bar-shaped — `flex w-full items-center`, `overflow-hidden`,
 *  `BAR_SIZE`/`SHELL_SIZE`, and the add-on edge padding — because a square slot has no use for any
 *  of it. Callers add their own display + geometry. */
export function controlBoxClasses(opts: {
  size: ControlSize;
  invalid?: boolean;
  disabled?: boolean;
  /** @default "within" */
  focus?: BoxFocus;
}): string {
  const { size, invalid = false, disabled = false, focus = "within" } = opts;
  return cn(
    "bg-primary text-primary shadow-xs transition-all duration-100 ease-linear",
    // See the file header: an OUTLINE (not a ring) is what lets a full-height add-on divider sit
    // under the edge instead of eating it. Focus widens it to 2px brand — one clean line.
    "outline-1 -outline-offset-1",
    FOCUS_WIDEN[focus],
    invalid ? FOCUS_INVALID[focus] : FOCUS_VALID[focus],
    disabled && "cursor-not-allowed opacity-50",
    // Data-attribute forms for hosts whose box element is a Base UI part that sets them itself
    // (Combobox's `InputGroup`, NumberInput's `Group`, `OTPField.Input`). Harmless where the
    // selector never matches, and they are VARIANT classes, so tailwind-merge keeps them alongside
    // the boolean-driven base colors above rather than collapsing one into the other.
    FOCUS_DATA_INVALID[focus],
    "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
    CONTROL_RADIUS,
    CONTROL_TEXT[size]
  );
}

/** The caller's affix — the library slot policy applied through the shared `Slot`
 *  (`src/lib/slot.tsx`).
 *
 *  A `tone="text"` STRING affix (`"$"`, `"https://"`, `"USD"`) is decorative: the component
 *  authored its meaning and it duplicates context the field already conveys, so it is muted and
 *  `aria-hidden`. A NODE is NOT `aria-hidden` — the node owns its own semantics (a bare `<svg>` has
 *  no accessible name anyway, an interactive clear `<button aria-label>` must stay reachable, and a
 *  count `<Badge>` must be announced). See `docs/slot-policy.md`. */
export function Affix({ size, tone = "node", children }: { size: ControlSize; tone?: "node" | "text"; children: React.ReactNode }) {
  return (
    <Slot
      tone={tone}
      className={cn(
        "items-center",
        // The slot owns its icon cap — the shell carries no `[&_svg]` rule (see SLOT_ICON). Direct-child
        // form, so an <Avatar>/<Badge> the caller composed keeps the size the caller gave it.
        tone === "node" && SLOT_ICON[size],
        tone === "text" ? "text-tertiary" : "text-fg-quaternary"
      )}
    >
      {children}
    </Slot>
  );
}

export interface FieldShellProps extends useRender.ComponentProps<"div"> {
  /** Bar geometry (height / h-padding / gap / text / radius). @default "md" */
  size?: ControlSize;
  /** Take `min-h` instead of a fixed `h`, for a shell whose inner row WRAPS and grows (a chip row).
   *  Otherwise identical geometry. @default false */
  fluid?: boolean;
  /** Red edge + error focus ring. Hosts pass the derived `isInvalid` from `useFieldValidity`. */
  invalid?: boolean;
  /** Uniform opacity fade + not-allowed cursor (LOCKED — never a per-part color swap). */
  disabled?: boolean;

  /* ── the CALLER's slots ─────────────────────────────────────────────────── */

  /** Start slot: a **node** renders as an icon (`fg-quaternary`); a **string** as a muted text
   *  affix (`"https://"`, `"$"`). Sits outside the host's own `glyphLeading`. */
  leading?: React.ReactNode;
  /** End slot: a **node** renders as an icon; a **string** as a muted text affix (`"USD"`, `".00"`).
   *  Sits outside the host's own `glyphTrailing`. */
  trailing?: React.ReactNode;
  /** Bordered/interactive segment flush to the START edge — a unit, a `<NativeSelect seamless>`, or
   *  an icon `<Button seamless>`. Wrap static content in `<InputAddon>`. */
  leadingAddon?: React.ReactNode;
  /** Bordered/interactive segment flush to the END edge (a Copy button, a currency select, …). */
  trailingAddon?: React.ReactNode;

  /* ── the HOST component's own chrome (not caller slots) ─────────────────── */

  /** The host's own fixed glyph at the start (PaymentInput's brand mark). Decorative by
   *  construction — the host renders it already `aria-hidden` and does NOT route it through `Slot`. */
  glyphLeading?: React.ReactNode;
  /** The host's own fixed glyph at the end (a chevron, the password eye, a clear ✕, a spinner). */
  glyphTrailing?: React.ReactNode;
  /** The host's own BORDERED full-height segment at the start. None today; kept so the rule is
   *  symmetric rather than a trailing-only special case. */
  segmentLeading?: React.ReactNode;
  /** The host's own BORDERED full-height segment at the end (NumberInput's stepper column). Stays
   *  outermost, so a caller's add-on nests inside it with square corners. */
  segmentTrailing?: React.ReactNode;
  /** Draw the hairline divider between a `segment*` and the field. UUI's number-field is the reason
   *  this is a knob: its VERTICAL chevron column has the divider, its HORIZONTAL −/＋ buttons are
   *  borderless. Caller `*Addon`s always keep theirs — an add-on is a distinct segment by
   *  definition, and only the host knows its own chrome. @default true */
  segmentDivider?: boolean;

  /** The control itself (the `<input>`, the chip row, the Base UI trigger, …). */
  children?: React.ReactNode;
  /** Layout/spacing only, merged via `cn()` — never restyles the box. */
  className?: string;
  /** A ref to the shell BOX, for a host that must measure or anchor to it (the listbox family
   *  anchors its popup here, so the panel aligns to the field's visible border instead of to the
   *  trigger nested inside its padding). Deliberately NOT spelled `ref`: `ref` on a function
   *  component only arrives as a prop under React 19, and the package's peer is `react >=18`.
   *  Routed through `useRender`'s own `ref` param — `mergeProps` explicitly does not merge refs. */
  boxRef?: React.Ref<HTMLDivElement>;
}

export function FieldShell(props: FieldShellProps) {
  const {
    size = "md",
    fluid = false,
    invalid = false,
    disabled = false,
    leading,
    trailing,
    leadingAddon,
    trailingAddon,
    glyphLeading,
    glyphTrailing,
    segmentLeading,
    segmentTrailing,
    segmentDivider = true,
    children,
    className,
    render,
    boxRef,
    ...rest
  } = props;

  const hasLeadingAddon = leadingAddon != null || segmentLeading != null;
  const hasTrailingAddon = trailingAddon != null || segmentTrailing != null;
  const hasAddon = hasLeadingAddon || hasTrailingAddon;

  const className_ = cn(
    "flex w-full items-center",
    // The box itself — see `controlBoxClasses`. `focus` defaults to `"within"`: a shell WRAPS its
    // focusable control.
    controlBoxClasses({ size, invalid, disabled }),
    // Clip full-height add-on fills/dividers to the rounded corners (outlines are NOT clipped, so
    // the edge survives). This is also what squares off a nested add-on's inner corner for free.
    hasAddon && "overflow-hidden",
    fluid ? SHELL_SIZE[size] : BAR_SIZE[size],
    className,
    // AFTER `className` on purpose — an edge that carries an add-on belongs to the SHELL, not the
    // caller. `addonSlotClasses`'s negative bleed is calibrated against the standard `BAR_PX`, so a
    // host that re-tightens that side for its OWN inner geometry (PaymentInput's brand-plate inset,
    // TagInput's with-pills inset, the listbox family's tighter sm chevron edge) would leave the
    // segment hanging past the border box — `overflow-hidden` then clips it into a visibly short
    // inner padding, which is the "padding seems off" tell. Those insets exist to position content
    // against the field's own edge; once a bordered segment OWNS that edge they no longer apply.
    hasLeadingAddon && ADDON_EDGE_PL[size],
    hasTrailingAddon && ADDON_EDGE_PR[size]
  );

  // The add-on slot is a STATIC wrapper owning the input-group chrome (divider + bleed + muted
  // tone). Being static, its divider is capped by the field's inset outline instead of crossing it —
  // an interactive child (Button/NativeSelect) is `position: relative`, so a divider on IT would
  // paint over the outline. The child drops its own box (`seamless`) or is a bare `<InputAddon>`;
  // the SeamlessProvider is what tells it "you are in a slot" for focus + text size.
  const addon = (side: "leading" | "trailing", node: React.ReactNode, divider = true) => (
    <span className={cn(addonSlotClasses(side, size), !divider && "border-0")}>
      <SeamlessProvider value={{ side, size }}>{node}</SeamlessProvider>
    </span>
  );

  const affix = (node: React.ReactNode) => (
    <Affix size={size} tone={typeof node === "string" ? "text" : "node"}>
      {node}
    </Affix>
  );

  const content = (
    <>
      {/* outermost → innermost, per the ordering rule in the file header */}
      {segmentLeading != null ? addon("leading", segmentLeading, segmentDivider) : null}
      {leadingAddon != null ? addon("leading", leadingAddon) : null}
      {leading != null ? affix(leading) : null}
      {glyphLeading}

      {children}

      {glyphTrailing}
      {trailing != null ? affix(trailing) : null}
      {trailingAddon != null ? addon("trailing", trailingAddon) : null}
      {segmentTrailing != null ? addon("trailing", segmentTrailing, segmentDivider) : null}
    </>
  );

  return useRender({
    defaultTagName: "div",
    render,
    ref: boxRef,
    props: mergeProps<"div">({ className: className_, children: content }, rest),
  });
}
