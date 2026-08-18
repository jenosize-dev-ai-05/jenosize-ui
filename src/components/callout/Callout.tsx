import * as React from "react";

import { cn } from "../../lib/cn";
import { FG, type SemanticColor } from "../../lib/color";
import { useLinkResolver } from "../../lib/link";
import { Button } from "../button/Button";
import { Illustration, type IllustrationType } from "../illustration/Illustration";

/**
 * A full-panel state block: the final, intended UI for a region that has no content.
 *
 * It covers four situations that look identical and read differently — nothing matched a search,
 * there is no data yet, a request failed, you are offline — so the component is one shape with a
 * `color` and a caller-supplied `icon`/copy rather than four components.
 *
 * **Naming.** `Callout` here is the FULL-PANEL block. An inline banner/alert (a form-level notice,
 * a docs admonition) is a different component, and it now exists: **`<InlineBanner>`**. Do not
 * overload this one. The split is the reason both ship — this one stands IN for content that is
 * absent, which is why everything in it centres and why it offers a `size` up to page scale; that
 * one sits BESIDE content that is present, so it is one left-aligned tinted strip.
 *
 * Drop it into a `<Table empty>`, an empty tab, an empty list, a 404 body — anywhere a region
 * would otherwise render nothing and leave the user wondering whether it broke.
 */
export interface CalloutAction {
  label: string;
  onClick?: () => void;
  href?: string;
  /**
   * A node placed before the label — an icon, usually. It is handed straight to the `Button`'s own
   * `leading` slot, so the caller owns its size AND its a11y semantics (a bare `<svg>` has no
   * accessible name; anything that speaks keeps its voice). This file never renders it.
   */
  leading?: React.ReactNode;
  /** `primary` is the one thing you want pressed; everything else is `secondary`. @default "secondary" */
  variant?: "primary" | "secondary";
}

export type CalloutSize = "sm" | "md" | "lg";

interface CalloutBaseProps {
  /** The headline. Say what is true, not what is missing — "No approvals waiting" beats "Empty". */
  title: React.ReactNode;
  /** One line explaining what would put content here, or what to do next. */
  description?: React.ReactNode;
  /** @default "md" */
  size?: CalloutSize;
  /**
   * Bounded action rows — a label plus a handler or an href. Deliberately not a node slot: an
   * empty state offers a next step, it is not a layout surface.
   */
  actions?: readonly CalloutAction[];
  /** Layout/spacing only. Never restyles internals. */
  className?: string;
}

/* The visual is ONE choice with two answers, so it is spelled as an exclusive pair rather than two
 * independent props. `<Callout icon={…} illustration="cloud" />` is a contradiction — there is one
 * slot above the title and only one thing can occupy it — and a component that can be handed a
 * contradiction ends up shipping a dev-warn to police a state the TYPE invented (AGENTS §4). Here
 * the other prop is `never` in each branch, so the contradiction does not compile and there is
 * nothing left to warn about. Same move as `AtLeastOne` in `src/lib/at-least-one.ts`.
 *
 * `icon` and `illustration` are not collapsible into a single prop: one is a caller-supplied NODE
 * (any glyph), the other a member of a CLOSED set we author. A `ReactNode | IllustrationType` union
 * would swallow the union whole — a string is a valid ReactNode — and take the autocomplete with it.
 *
 * **`color` rides in this union too, and only on the icon side.** It has exactly one job: tinting the
 * glyph. An illustration has no colour axis at all (see `Illustration` — a drawing is not a status
 * signal; the tone belongs to the copy beside it), so under `illustration` there is nothing for
 * `color` to paint. The same rule that forbids the icon/illustration contradiction forbids a prop
 * that would sit there doing nothing.
 *
 * It was called `tone` until this pass. `SemanticColor` is the library's ONE colour axis and every
 * other component that takes it calls it `color` (`Button`, `Badge`, `BadgeGroup`, `ButtonUtility`,
 * `Indicator`, `Progress`), so a second name for the same six values was a coin-flip at every call
 * site. `tone` survives elsewhere only where it names a DIFFERENT union — `Separator`'s `RuleTone`,
 * `Tooltip`'s `TooltipTone` — and there it is the honest word. */
export type CalloutVisual =
  | {
      /** A glyph, shown in a raised rounded-square container. Sized and tinted by the component. */
      icon?: React.ReactNode;
      /** Tints the icon container's GLYPH. The container itself is one treatment for every colour.
       *  @default "neutral" */
      color?: SemanticColor;
      illustration?: never;
    }
  | {
      /**
       * A full line-art drawing instead of a glyph — the page-scale visual. Sized from the
       * Callout's own `size`, and always the reference gray, so there is no `color` on this branch.
       */
      illustration: IllustrationType;
      icon?: never;
      color?: never;
    };

export type CalloutProps = CalloutBaseProps & CalloutVisual;

const ROOT_SIZE: Record<CalloutSize, string> = {
  sm: "gap-3 px-6 py-10",
  md: "gap-4 px-8 py-16",
  lg: "gap-5 px-8 py-20",
};

const ICON_BOX: Record<CalloutSize, string> = {
  sm: "size-10 [&>svg]:size-5",
  md: "size-12 [&>svg]:size-6",
  lg: "size-14 [&>svg]:size-7",
};

/* The icon container — ONE treatment for every colour: Untitled UI's `FeaturedIcon` **`modern`**
 * theme, a raised rounded square where the only thing `color` changes is the GLYPH's own.
 *
 * The shape is not a function of `color`. It was, once — `neutral` took this raised box and the five
 * colours took a soft tinted CIRCLE — and two silhouettes in one six-cell colour grid read as two
 * different kinds of object. UUI ships no soft-wash-on-square theme (`light` is the circle, `modern`
 * is the square), so unifying on the square means unifying on `modern`: colour lands on the glyph.
 *
 * Two deliberate deviations from the reference, both value-level (AGENTS §8 — port the values, keep
 * our tokens, never fork the axis):
 *   · `bg-primary_alt`, not UUI's `bg-primary` (= our `bg-primary`). A Callout usually sits ON a `bg`
 *     surface, and in dark an equal fill plus an invisible black shadow left the box merely
 *     outlined. `bg-raised` is `bg` in light and one stop up in dark, so elevation survives both.
 *   · the glyph runs on the shared `FG` axis (-700 light / -300 dark) rather than UUI's -600/-500.
 *     `FG.error` is already error-600, i.e. 1:1; minting a second "coloured text" token set for one
 *     component would fork `src/lib/color.ts`.
 *
 * No `iconTreatment` prop: there is exactly one treatment, so there is nothing for a prop to pick. */
const RAISED_BOX = "bg-primary_alt shadow-skeuomorphic ring-1 ring-inset ring-primary";

/** Radius follows the BOX SIZE, 1:1 with UUI `modern` — 8 / 10 / 12px at 40 / 48 / 56px. (Our scale
 *  is `md` 8 · `lg` 10 · `xl` 12; UUI runs on Tailwind's defaults, which land on the same pixels one
 *  step along.) */
const RADIUS: Record<CalloutSize, string> = {
  sm: "rounded-lg",
  md: "rounded-[10px]",
  lg: "rounded-xl",
};

/** The glyph tint — the ONE thing `color` still drives. `neutral` is `text-secondary`
 *  (gray-700/300), which IS UUI `modern`'s gray; the five colours reuse the shared `FG` axis. */
const GLYPH: Record<SemanticColor, string> = { ...FG, neutral: "text-secondary" };

/** The actions sit in the block's own type ramp, so they scale with it — a `lg` page-level Callout
 *  under a `text-lg` title must not hand back `sm` (h-9) buttons. */
const ACTION_SIZE: Record<CalloutSize, "sm" | "md" | "lg"> = { sm: "sm", md: "md", lg: "lg" };

const TITLE_SIZE: Record<CalloutSize, string> = {
  sm: "text-sm",
  md: "text-md",
  lg: "text-lg",
};

const DESC_SIZE: Record<CalloutSize, string> = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-md",
};

export function Callout({ title, description, icon, illustration, color = "neutral", size = "md", actions, className }: CalloutProps) {
  // ONE hook call for the whole action row — the links are built inside a `.map()`.
  const resolveLink = useLinkResolver();

  return (
    <div className={cn("mx-auto flex w-full max-w-md flex-col items-center justify-center text-center", ROOT_SIZE[size], className)}>
      {/* An illustration is the same slot as the icon, at page scale. The size ladder maps straight
          across (`sm`→`sm`, …), as Untitled UI's own empty state does — the drawing grows with the
          block rather than needing a size of its own. Nothing else crosses over: the drawing has no
          colour axis, which is why `color` is `never` on this branch of the props union. */}
      {illustration ? <Illustration type={illustration} size={size} /> : null}

      {icon ? (
        // The glyph is the component's own chrome, not a caller slot, so it is aria-hidden and
        // does NOT go through <Slot>: the title already carries the accessible message.
        <span aria-hidden="true" className={cn("flex shrink-0 items-center justify-center", ICON_BOX[size], RAISED_BOX, RADIUS[size], GLYPH[color])}>
          {icon}
        </span>
      ) : null}

      {/* The TEXT column is capped tighter than the block (which stays `max-w-md`, so the action row
          can breathe): a centred description reads badly once it runs the full 448px. */}
      <div className="flex max-w-88 flex-col gap-1">
        <p className={cn("font-semibold text-primary", TITLE_SIZE[size])}>{title}</p>
        {description ? <p className={cn("text-tertiary", DESC_SIZE[size])}>{description}</p> : null}
      </div>

      {actions && actions.length > 0 ? (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {actions.map((action) => (
            <Button
              key={action.label}
              size={ACTION_SIZE[size]}
              variant={action.variant === "primary" ? "primary" : "secondary"}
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
  );
}

Callout.displayName = "Callout";
