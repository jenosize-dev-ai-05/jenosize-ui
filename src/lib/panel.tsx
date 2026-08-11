/**
 * The **panel chrome** — the `[header][body][footer]` stack that `Card`, `Dialog` and `Drawer` all
 * wrap around their content, in ONE place.
 *
 * Before this scaffold there were three hand-written copies. They were not approximations of each
 * other; they were the same strings retyped — including, twice verbatim, the twelve-line comment
 * explaining why the body gutter is wider than the chrome's own gutter to its hairline. And they
 * had already drifted in four places:
 *
 *   1. `Card` grew `leading`/`trailing` header slots; the two overlays never got them.
 *   2. The body was `text-primary` in `Card` and `text-tertiary` in both overlays. Body copy is primary
 *      content — only the DESCRIPTION is muted — so the overlays were wrong and are now `text-primary`.
 *   3. `Drawer` and `Toast` rendered the real `<CloseButton>`; `Dialog` reimplemented it inline as a
 *      7-class string whose own comment cited the same source the component was built from.
 *   4. The close-icon gutter (`pr-10` / `pr-14` / `pr-16`) was hand-computed per copy, so the two
 *      overlays disagreed on the number without either being able to see the other's arithmetic.
 *
 * This is `FieldFrame` / `FieldShell` applied to surfaces (AGENTS §6): the chrome is ONE contract,
 * so adding a slot here is a fan-out across the whole family rather than a one-component feature —
 * which is exactly the rule whose absence let `leading`/`trailing` land on one of the three.
 *
 * **What this does NOT own: the box.** The root element is the caller's, supplied via `render` —
 * `Card` passes a `<div>` carrying `surfaceBox(variant, shadow)`, the overlays pass their primitive's `Popup`
 * (which owns motion, `max-h`, `pointer-events` and the `data-[closed]` state). That split is what
 * makes the sharing possible at all: a `Card` rendered INSIDE a `Popup` would be a second box, and a
 * `Card` rendered AS one would have to suppress its own surface for a single consumer.
 *
 * **Why `renderTitle` / `renderDescription` exist.** An overlay's title must be its primitive's
 * `Title` part — that part is what mints the id `Popup`'s `aria-labelledby` resolves against, so a
 * plain `<div>` there costs the dialog its accessible name. The alternative was to export the Base UI
 * part from `Dialog`'s public API, which `pnpm compound:check` forbids (Dialog is `TIER_A`: zero
 * parts). Passing the element type down to an INTERNAL scaffold leaks nothing — same trick as
 * `FieldFrame`'s `labelId`, which exists so Select/Combobox can wire their own `aria-labelledby`.
 *
 * Lives in `src/lib/` beside `surface.ts` for the same reason that one does: it is invisible to the
 * dependency-graph gate, so no component has to import another component to get its chrome.
 */
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import { cn } from "./cn";
import { ruleEdge, type RuleTexture } from "./rule";
import { ScrollView } from "./scroll-area";
import { Slot } from "./slot";
import { SURFACE_PADDING, type SurfacePadding } from "./surface";

/** The gutter step. Shared with `SURFACE_PADDING` so a panel's padding and a surface's are one scale. */
export type PanelPadding = SurfacePadding;

/**
 * Headline size. This is the one axis that deliberately does NOT converge: a modal headline and a
 * headline in a dense card grid are different typographic jobs, and forcing one value makes the
 * grid shout. Overlays take `lg`, in-flow cards `md`.
 */
export type PanelTitleScale = "md" | "lg";

/**
 * How a panel's header/footer rules are drawn — the library-wide texture vocabulary plus the named
 * off state. See {@link PanelChromeProps.dividers}.
 */
export type PanelDividers = RuleTexture | "none";

/* The rule itself is `ruleEdge()` from `src/lib/rule.ts` — the border box stays (transparent) so the
 * HEADER_GUTTER rhythm above keeps the 1px it is measured against, and a `::after` paints inside it,
 * because a border cannot carry a texture. This scaffold was where that trick was worked out; it
 * moved into `rule.ts` once DropdownMenu, Table, HeaderNavigation and Calendar needed the same band
 * seam. The header's rule sits on its BOTTOM edge, the footer's on its TOP. */

/** Where the footer's contents sit. An overlay's footer is an action row (`end`); a card's is as
 *  often meta text or links (`start`). */
export type PanelFooterAlign = "start" | "end";

/* ── The rhythm ──────────────────────────────────────────────────────────────────────────────────
 *
 * The gap between rows is deliberately WIDER than a row's own gutter to its hairline — 24:16 = 1.5:1
 * at `lg`, and every step below holds the same ratio. Proximity is the ONLY cue for what a rule
 * belongs to: at equal gutters on both sides each hairline reads as a fence between three co-equal
 * rows instead of as the header's bottom edge and the footer's top edge, and the surface scans as
 * body/body/body. Don't "tidy" these to one value. (UUI's own divided surface — the slideout — is the
 * same shape: container gap-6, footer self-padded p-4.)
 *
 * Every table is duplicated with an `md:`-prefixed twin because Tailwind cannot see an interpolated
 * class — `md:${GAP[step]}` compiles to nothing. The twin is what lets one step escalate to another
 * at the breakpoint (`Drawer` is `md` on mobile, `lg` from `md:` up). */

const GAP: Record<PanelPadding, string> = { none: "", sm: "gap-3", md: "gap-4", lg: "gap-6" };
const GAP_MD: Record<PanelPadding, string> = { none: "", sm: "md:gap-3", md: "md:gap-4", lg: "md:gap-6" };

const ROOT_PAD_MD: Record<PanelPadding, string> = { none: "", sm: "md:p-3", md: "md:p-4", lg: "md:p-6" };

/** Negative margin cancels the root's padding so a divider reaches the edge, then the same value
 *  comes back as padding so the CONTENT stays on the gutter. */
const BLEED: Record<PanelPadding, string> = { none: "", sm: "-mx-3 px-3", md: "-mx-4 px-4", lg: "-mx-6 px-6" };
const BLEED_MD: Record<PanelPadding, string> = {
  none: "",
  sm: "md:-mx-3 md:px-3",
  md: "md:-mx-4 md:px-4",
  lg: "md:-mx-6 md:px-6",
};

const HEADER_GUTTER: Record<PanelPadding, string> = { none: "", sm: "pb-2", md: "pb-2.5", lg: "pb-4" };
const HEADER_GUTTER_MD: Record<PanelPadding, string> = { none: "", sm: "md:pb-2", md: "md:pb-2.5", lg: "md:pb-4" };

const FOOTER_GUTTER: Record<PanelPadding, string> = { none: "", sm: "pt-2", md: "pt-2.5", lg: "pt-4" };
const FOOTER_GUTTER_MD: Record<PanelPadding, string> = { none: "", sm: "md:pt-2", md: "md:pt-2.5", lg: "md:pt-4" };

/* ── The close icon ──────────────────────────────────────────────────────────────────────────────
 *
 * Inset and gutter are ONE derivation, which is the whole reason they live together: each copy used
 * to pick an inset and then hand-compute the gutter that clears it, and the two overlays landed on
 * different answers (`pr-16` vs `pr-14`) with no way to see each other's arithmetic.
 *
 * The button is `size-9` (36px). Let `p` = the step's padding and `i` = the close inset.
 *   - WITHOUT dividers the header starts at the padded content edge, so it must clear
 *     `i + 36 − p`: lg 28 · md 32 · sm 32. A flat `pr-10` (40px) clears all three with 8–12px of
 *     slack, so there is no table — one constant.
 *   - WITH dividers the header is full-bleed and starts at the panel edge, so it must clear the
 *     larger `i + 36`: lg 52 → `pr-16` · md 48 → `pr-14` · sm 44 → `pr-12`.
 *
 * `none` hands all spacing to the caller, so an absolutely-positioned close has nothing to key to;
 * a host wanting one there positions it itself. */

const CLOSE_INSET: Record<PanelPadding, string> = { none: "", sm: "top-2 right-2", md: "top-3 right-3", lg: "top-4 right-4" };
const CLOSE_INSET_MD: Record<PanelPadding, string> = {
  none: "",
  sm: "md:top-2 md:right-2",
  md: "md:top-3 md:right-3",
  lg: "md:top-4 md:right-4",
};

/** Clears the icon at every step (see the derivation above) — a constant, not a table. */
const CLOSE_GUTTER = "pr-10";

const CLOSE_GUTTER_BLEED: Record<PanelPadding, string> = { none: "", sm: "pr-12", md: "pr-14", lg: "pr-16" };
const CLOSE_GUTTER_BLEED_MD: Record<PanelPadding, string> = { none: "", sm: "md:pr-12", md: "md:pr-14", lg: "md:pr-16" };

/* ── Type ────────────────────────────────────────────────────────────────────────────────────────
 *
 * The description is muted and the body is not: `text-tertiary` names the supporting line under the
 * headline, and body copy is primary content. The two overlays had the body muted as well, which is
 * finding (2) in the header note. The text column's own gap tracks the headline size — larger type
 * wants more leading — so it belongs in this table rather than as a fourth parameter. */

const TITLE: Record<PanelTitleScale, string> = {
  md: "text-md font-semibold text-primary",
  lg: "text-lg font-semibold text-primary",
};

const TITLE_COLUMN_GAP: Record<PanelTitleScale, string> = { md: "gap-1", lg: "gap-1.5" };

const DESCRIPTION = "text-sm font-normal text-tertiary";
const BODY = "text-sm font-normal text-primary";

/** Renders one chrome row's element. The overlays hand back their primitive's part; omit it and the
 *  scaffold renders a plain `<div>`. */
export type PanelSlotRenderer = (props: { className: string; children: React.ReactNode }) => React.ReactNode;

export interface PanelChromeProps {
  /** The root element. `Card` passes its surface `<div>`, the overlays their primitive's `Popup`.
   *  Pass the host's classes via `className` rather than on this element: Base UI's `mergeProps`
   *  concatenates class strings WITHOUT `tailwind-merge`, so a host's `p-8` and this scaffold's
   *  `p-4` would both survive and stylesheet order — not the host — would pick the winner. */
  render?: useRender.RenderProp;
  /** The host's own root classes (surface/motion/position, plus whatever its caller passed). Merged
   *  LAST through `cn()`, so the host always wins a conflict with the layout classes below. */
  className?: string;
  /** Gutter step; also keys the rhythm, the divider bleed, and the close inset. @default "md" */
  padding?: PanelPadding;
  /** Step to escalate to at the `md:` breakpoint. Omit for a constant gutter. */
  paddingMd?: PanelPadding;
  /** Headline size — `lg` for overlays, `md` for in-flow cards. @default "md" */
  titleScale?: PanelTitleScale;
  /** @default "start" */
  footerAlign?: PanelFooterAlign;
  /** Make the body the scrolling region — the house overlay scrollbar plus an automatic edge-fade
   *  mask, both owned by `ScrollView`. Only meaningful under a root that bounds its own height.
   *  @default false */
  scrollBody?: boolean;
  /**
   * Full-bleed rule between header and body, and body and footer — in the library-wide texture
   * vocabulary (`src/lib/rule.ts`), with `"none"` naming the off state.
   *
   * A union rather than `boolean | RuleTexture`, because `true` and `"line"` would be two spellings
   * of one answer (AGENTS §4). The "neither" state gets a real name instead of being an unspellable
   * default — same shape as `OverflowMode`.
   *
   * @default "none"
   */
  dividers?: PanelDividers;
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Leading header node — an `<Avatar>`, an icon. Keeps its own a11y semantics. */
  leading?: React.ReactNode;
  /** Trailing header node — a `<Badge>`, a menu trigger. Sits left of the close icon when both show. */
  trailing?: React.ReactNode;
  footer?: React.ReactNode;
  children?: React.ReactNode;
  renderTitle?: PanelSlotRenderer;
  renderDescription?: PanelSlotRenderer;
  /** Renders the absolutely-positioned close control, given the position classes this scaffold
   *  derives. Supplying it also opens the matching header gutter, so the two cannot disagree. */
  closeSlot?: (className: string) => React.ReactNode;
}

const defaultRenderer: PanelSlotRenderer = (props) => <div {...props} />;

export function PanelChrome(props: PanelChromeProps) {
  const {
    render,
    className,
    padding = "md",
    paddingMd,
    titleScale = "md",
    footerAlign = "start",
    scrollBody = false,
    dividers = "none",
    title,
    description,
    leading,
    trailing,
    footer,
    children,
    renderTitle = defaultRenderer,
    renderDescription = defaultRenderer,
    closeSlot,
  } = props;

  const hasHeader = title != null || description != null || leading != null || trailing != null;
  const hasText = title != null || description != null;

  const rootClassName = cn("flex flex-col", SURFACE_PADDING[padding], GAP[padding], paddingMd && cn(ROOT_PAD_MD[paddingMd], GAP_MD[paddingMd]), className);

  const closeClassName = cn("absolute shrink-0", CLOSE_INSET[padding], paddingMd && CLOSE_INSET_MD[paddingMd]);

  // The bleed + gutter + close-inset arithmetic keys off WHETHER there is a rule, never which
  // texture it is — a `dot` occupies the same 1px border box as a `line`.
  const hasDividers = dividers !== "none";

  const headerClassName = cn(
    "flex shrink-0 gap-3",
    // A lone title centers against its leading/trailing nodes; once a description makes the text
    // column two lines tall, centering would float the avatar into the gap between them.
    description != null ? "items-start" : "items-center",
    hasDividers && cn(ruleEdge(dividers, "bottom"), BLEED[padding], HEADER_GUTTER[padding], paddingMd && cn(BLEED_MD[paddingMd], HEADER_GUTTER_MD[paddingMd])),
    closeSlot && (hasDividers ? cn(CLOSE_GUTTER_BLEED[padding], paddingMd && CLOSE_GUTTER_BLEED_MD[paddingMd]) : CLOSE_GUTTER)
  );

  const footerClassName = cn(
    "flex shrink-0 flex-wrap items-center gap-3",
    footerAlign === "end" && "justify-end",
    hasDividers && cn(ruleEdge(dividers, "top"), BLEED[padding], FOOTER_GUTTER[padding], paddingMd && cn(BLEED_MD[paddingMd], FOOTER_GUTTER_MD[paddingMd]))
  );

  const content = (
    <>
      {closeSlot ? closeSlot(closeClassName) : null}

      {hasHeader ? (
        <div className={headerClassName}>
          {leading != null ? <Slot className="[&>svg]:size-5">{leading}</Slot> : null}

          {hasText ? (
            // min-w-0 so a long title wraps inside its column instead of pushing `trailing` out.
            <div className={cn("flex min-w-0 flex-1 flex-col", TITLE_COLUMN_GAP[titleScale])}>
              {title != null ? renderTitle({ className: TITLE[titleScale], children: title }) : null}
              {description != null ? renderDescription({ className: DESCRIPTION, children: description }) : null}
            </div>
          ) : (
            <div className="min-w-0 flex-1" />
          )}

          {trailing != null ? <Slot className="[&>svg]:size-5">{trailing}</Slot> : null}
        </div>
      ) : null}

      {children != null ? (
        scrollBody ? (
          // `ScrollView` owns the overflow, the house overlay bar AND the edge-fade mask, so the
          // three overlays that render this scaffold (Dialog, Drawer, Popover) no longer each
          // hand-wire a ref + a `useScrollFade` + a `maskImage` style — the mask is still on the
          // element that scrolls, which is the whole reason it lives here and not on the Popup
          // (a masked box fades its own ring, and rides the open/close translate).
          <ScrollView className={cn("min-h-0 min-w-0 flex-1", BODY)} viewportClassName="min-w-0">
            {children}
          </ScrollView>
        ) : (
          <div className={cn("min-w-0", BODY)}>{children}</div>
        )
      ) : null}

      {footer != null ? <div className={footerClassName}>{footer}</div> : null}
    </>
  );

  return useRender({
    defaultTagName: "div",
    render,
    props: mergeProps<"div">({ className: rootClassName }, { children: content }),
  });
}
