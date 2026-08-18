import * as React from "react";

import { cn } from "../../lib/cn";
import { WASH, WASH_RING, type SemanticColor } from "../../lib/color";
import { useLinkResolver } from "../../lib/link";
import { SURFACE_BASE } from "../../lib/surface";
import { Button } from "../button/Button";
import { BellIcon, CircleCheckIcon, CircleXIcon, InfoIcon, MegaphoneIcon, TriangleAlertIcon } from "../icons/core";

import type { IconComponent } from "../icons/shared";

/**
 * The compact in-flow notice: a message ABOUT the content beside it.
 *
 * This is the component `Callout`'s own naming note has been pointing at — that one is the
 * FULL-PANEL block that stands in for a region with no content, which is why everything in it
 * centres and why it offers a `size` up to page scale. A notice sits beside content that is
 * present, so it is one size, left-aligned, and tinted by tone.
 *
 * Persistent by design: it states a condition that is still true. When the condition ends the
 * caller unmounts it — that is the line against `toast`, which leaves on a timer.
 */
export interface InlineBannerAction {
  label: string;
  onClick?: () => void;
  href?: string;
  /**
   * A node placed before the label. Handed straight to the `Button`'s own `leading` slot, so the
   * caller owns its size AND its a11y semantics. This file never renders it.
   */
  leading?: React.ReactNode;
  /** `primary` is the one thing you want pressed; `tertiary` is the boxless second choice.
   *  @default "secondary" */
  variant?: "primary" | "secondary" | "tertiary";
}

/** How the banner reaches assistive tech. Derived from `tone` unless set. */
export type BannerAnnounce = "polite" | "assertive" | "off";

export interface InlineBannerProps {
  /** The message. Say what is true, then what to do about it. */
  title: React.ReactNode;
  /** One line. Longer than that and it wants to be a panel, not a strip. */
  description?: React.ReactNode;
  /** Replaces the tone's default glyph. Sized by the component, so a bare `<Icon />` needs no class. */
  icon?: React.ReactNode;
  /**
   * Tints the strip and its glyph, picks the default glyph, and sets the derived politeness.
   * @default "info"
   */
  tone?: SemanticColor;
  /** Overrides the politeness derived from `tone`. `off` renders no role at all. */
  announce?: BannerAnnounce;
  /**
   * Draws the tone's 1px hairline around the strip — an inset ring, so the box does not grow and the
   * copy stays on the same grid as a ringless sibling. Off by default in every tone, including
   * `neutral`: the tint carries the tone and `rounded-xl` carries the bounds.
   *
   * Reach for it where the strip sits on a surface its own fill barely clears — `neutral` is 1.05:1
   * against `bg-primary`, so an FYI on a plain page is the case this exists for — or where a column of
   * banners needs each one's extent legible.
   * @default false
   */
  bordered?: boolean;
  /**
   * Bounded action rows — a label plus a handler or an href. Deliberately not a node slot: it is
   * what lets an `href` reach the app's configured link component.
   */
  actions?: readonly InlineBannerAction[];
  /** Layout/spacing only. Never restyles internals. */
  className?: string;
}

/* Geometry is Toast's, value for value (`CONTENT` / `TEXT` / `ACTION_ROW` in
 * `src/components/toast/Toast.tsx`) — the nearest sibling in the same feedback family, and AGENTS §8
 * says consistency INSIDE the library outranks resemblance to anything outside it. `SURFACE_BASE` is
 * the library's one panel corner; it is imported rather than retyped so a change to that corner
 * cannot land in three of four surfaces. */
const ROOT = cn("flex gap-3 p-4", SURFACE_BASE);

/* The glyph cap is on the WRAPPER as a DIRECT-CHILD rule, never a blanket `[&_svg]` on the shell
 * (AGENTS §4 slots). That is what makes a caller's bare `<CopyIcon />` land at the same 20px as the
 * tone's default without the call site sizing it — and a descendant selector would additionally
 * repaint the glyphs inside anything composite a caller passed. */
const GLYPH = "mt-0.5 shrink-0 [&>svg]:size-5";

// `break-words` (inherited overflow-wrap) lets unbroken tokens — a URL, a filename — wrap rather
// than force the strip wider than its column. Toast's TEXT, verbatim.
const TEXT = "flex min-w-0 flex-1 flex-col gap-0.5 break-words";
const TITLE = "text-sm font-semibold text-primary";
const DESC = "text-sm font-normal text-tertiary";
const ACTIONS = "mt-2.5 flex flex-wrap items-center gap-3";

/* The strip's fill AND the glyph's colour are ONE cell of the shared `WASH` table — the glyph takes
 * its colour by plain CSS inheritance, so there is no second lookup and no way for the two to
 * disagree. `WASH` is the table built for exactly this ("a soft status FILL carrying a
 * non-interactive glyph, no ring"), including the reason `error`'s foreground is `utility-red-700`
 * rather than `text-error-primary` (the -600 step misses AA on the soft error wash). The optional
 * hairline is its sibling `WASH_RING`, one complete edge per tone. Nothing per-tone is declared in
 * this file.
 *
 * `bordered` is a plain independent boolean rather than a member of some `variant` union, which is the
 * test AGENTS §4 sets: nothing else answers the same question, so setting it alongside any `tone` is
 * meaningful. It is also why the ring is not derived from `tone` any more — an edge that only `neutral`
 * could have was a decision this file made on the caller's behalf, in the one tone where it is most
 * often unwanted (an FYI inside an already-bordered `Card` drew two hairlines 16px apart).
 *
 * The COPY does not take the tone — `title` and `description` override the inherited cell with the
 * neutral roles below, the rule Callout and Toast both state. That the muted `text-tertiary` still
 * clears AA once it is sitting on a tint is measured, not assumed: ten pairs in
 * `scripts/check-contrast.mjs`, worst case 5.65 on the brand wash in dark. */

/** The tone's default glyph. Five rows are Toast's `TYPE_ICON` verbatim; `brand` is the one member
 *  Toast has no equivalent for — a product announcement rather than a status. */
const TONE_ICON: Record<SemanticColor, IconComponent> = {
  neutral: BellIcon,
  brand: MegaphoneIcon,
  success: CircleCheckIcon,
  warning: TriangleAlertIcon,
  error: CircleXIcon,
  info: InfoIcon,
};

/* Urgency DERIVES from tone and is OVERRIDABLE, which is the honest shape for it: the common case
 * needs no prop, but urgency is not the same axis as tone — the same `error` is a shouted sign-in
 * failure in one place and a quiet "this record is locked" strip in another. */
const ROLE: Record<SemanticColor, Exclude<BannerAnnounce, "off">> = {
  neutral: "polite",
  brand: "polite",
  success: "polite",
  warning: "polite",
  error: "assertive",
  info: "polite",
};

export function InlineBanner({ title, description, icon, tone = "info", announce, bordered = false, actions, className }: InlineBannerProps) {
  // ONE hook call for the whole action row — the links are built inside a `.map()`.
  const resolveLink = useLinkResolver();

  // `announce ?? ROLE[tone]`, never a default PARAMETER: a parameter default fires on `undefined`
  // and would shadow the table for a caller spreading props.
  const politeness = announce ?? ROLE[tone];
  const Glyph = TONE_ICON[tone];

  return (
    <div
      {...(politeness === "off" ? null : { role: politeness === "assertive" ? "alert" : "status" })}
      className={cn(ROOT, WASH[tone], bordered && WASH_RING[tone], className)}
    >
      {/* The component's OWN chrome, not a caller slot — so it is aria-hidden and does not go
          through <Slot>. The title carries the message, and a tone glyph that announces itself
          makes a screen reader say "warning" twice. */}
      <span aria-hidden="true" className={GLYPH}>
        {icon ?? <Glyph />}
      </span>

      <div className={TEXT}>
        <p className={TITLE}>{title}</p>
        {description ? <p className={DESC}>{description}</p> : null}

        {actions && actions.length > 0 ? (
          <div className={ACTIONS}>
            {actions.map((action) => (
              <Button
                key={action.label}
                size="sm"
                variant={action.variant ?? "secondary"}
                leading={action.leading}
                onClick={action.onClick}
                {...(action.href ? { render: resolveLink(action.href) } : null)}
              >
                {action.label}
              </Button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

InlineBanner.displayName = "InlineBanner";
