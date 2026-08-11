import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import { cn } from "../../lib/cn";
import { devWarn, warnPositiveInt } from "../../lib/dev-warn";
import { useLabels } from "../../lib/labels";
import { useLinkElement } from "../../lib/link";
import { Slot } from "../../lib/slot";
import { ChevronRightIcon, SlashIcon } from "../icons/core";

import { BREADCRUMB_LABELS, type BreadcrumbLabels } from "./labels";

/** Emphasis: `text` is the bare trail (current crumb in brand); `button` gives every
 *  crumb a hover chip and paints the current one as a filled chip. */
export type BreadcrumbVariant = "text" | "button";
/** The glyph between crumbs. */
export type BreadcrumbDivider = "chevron" | "slash";

/* -------------------------------------------------------------------------- */
/*  Breadcrumb — a FLAT, data-driven navigation trail.                         */
/*                                                                             */
/*  No compound parts: pass `items` and the whole `<nav><ol>` renders from      */
/*  data. The LAST item is always the current page — it renders as a plain      */
/*  `<span aria-current="page">`, never a link, so there is no `current` field  */
/*  to keep in sync with the array order (see `docs/components/breadcrumb.md`,  */
/*  "Fixed by design"). Every earlier crumb is a link: `href` for a plain <a>,  */
/*  `render` for a router `<Link>`.                                            */
/* -------------------------------------------------------------------------- */

export interface BreadcrumbItem {
  /** Crumb text. Omit for an icon-only crumb (a home glyph) — then `ariaLabel` is required. */
  label?: React.ReactNode;
  /** Accessible name for the crumb. **Required** for an icon-only crumb (no `label`), and the
   *  escape hatch when the composed name reads poorly: slot content is announced (it is real
   *  information — see `docs/slot-policy.md`), so `label="Members"` + an `8` chip says
   *  "Members 8". Wins over the composed content whenever it is set. */
  ariaLabel?: string;
  /** Leading node — a home icon, a workspace logo, an `<Avatar size="xxs">`. The caller owns
   *  its size and its a11y semantics; a bare `<svg>` auto-sizes to 20px and takes the resting
   *  icon tint, one step lighter than the label. */
  leading?: React.ReactNode;
  /** Trailing node — a count `<Badge seamless shape="pill" size="sm">`, a status `<Indicator>`. */
  trailing?: React.ReactNode;
  /** Navigate here: renders the crumb as an `<a>`. Ignored on the last (current) crumb. */
  href?: string;
  /** Click handler. Fires alongside `href` (the analytics case), like `ToastActionConfig`. */
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  /** Render the crumb as THIS element instead — the router escape hatch
   *  (`render={<Link to="/settings" />}`), per the house `useRender` doctrine (AGENTS §4).
   *  Wins over {@link href}. Ignored on the last (current) crumb. */
  render?: React.ReactElement;
  /** Layout/spacing overrides for THIS crumb only, merged via `cn()`. Never restyles internals. */
  className?: string;
}

export interface BreadcrumbProps {
  /** The trail, root first. The last entry is the current page. */
  items: readonly BreadcrumbItem[];
  /** Emphasis of the crumbs. @default "text" */
  variant?: BreadcrumbVariant;
  /** Glyph between crumbs. @default "chevron" */
  divider?: BreadcrumbDivider;
  /** Rule above and below the trail (Untitled UI's "text with line"). @default false */
  bordered?: boolean;
  /** Collapse a long trail: keep the first `maxItems - 2` crumbs, a "…" standing in for the rest,
   *  and the current crumb. So `maxItems={3}` renders `Home … Team` and `maxItems={4}` renders
   *  `Home Settings … Team`. Clicking the "…" expands the trail in place. Must be at least 3;
   *  omit for no collapsing. */
  maxItems?: number;
  /** Accessible name for the `<nav>` landmark. @default "Breadcrumb" */
  "aria-label"?: string;
  /** Override the component's own copy — the "…" trigger's name. Merges under
   *  `<JenosizeUIProvider labels={{ breadcrumb }}>`; see `docs/i18n-policy.md`. */
  labels?: BreadcrumbLabels;
  /** Layout/spacing overrides for the root `<nav>` (margin, width), merged via `cn()` — the ONE
   *  class hook, like every other flat control. Per-crumb layout is the item's own `className`. */
  className?: string;
}

/* -------------------------------------------------------------------------- */
/*  Chrome                                                                     */
/* -------------------------------------------------------------------------- */

// `min-w-0` lets the trail shrink inside a flex parent so the current crumb can truncate
// instead of blowing the row out (UUI does the same on its nav).
const NAV = "min-w-0";

const OL_BASE = "flex items-center";
// The `button` variant's crumbs carry their own p-1 chip padding, so its gaps are tighter —
// the visual spacing between two crumbs is gap + 2×padding either way (UUI parity).
const OL_GAP: Record<BreadcrumbVariant, string> = {
  text: "gap-1.5 md:gap-2",
  button: "gap-0.5 md:gap-1",
};
// A rule ABOVE and BELOW the whole trail. `border-y` on the <ol> itself (not a pseudo-element)
// because the row has no background to paint over and nothing overlaps the edges.
//
// `px-2`, where UUI has `pl-2` only: their <ol> is full-bleed, so the missing right padding falls
// far outside the trail and is invisible. Ours shrink-wraps in most layouts, which would leave the
// last crumb flush against the rule's end. Symmetric padding is the same look in their layout and
// the correct one in ours.
const OL_BORDERED = "border-y border-secondary py-2 px-2";

const LI_BASE = "flex items-center";

// Crumbs are semibold at every state — active differs by COLOR (and, on `button`, a chip),
// never by weight, so the trail never reflows when the current page changes. Focus is the
// OUTSET CSS outline (2px ring at a 2px offset), identical to Button's FOCUS_OUTSET.
// `rounded-md` is the 6px chip corner.
const CRUMB_BASE =
  "group inline-flex min-w-0 items-center justify-center gap-1 rounded-md " +
  "text-sm font-semibold whitespace-nowrap " +
  "outline-focus-ring transition-colors duration-100 ease-linear " +
  "focus-visible:outline-2 focus-visible:outline-offset-2";

// The `button` variant boxes each crumb in a chip (4px around a 20px line box → the 28px row
// UUI measures); `text` has no box at all.
const CRUMB_VARIANT: Record<BreadcrumbVariant, string> = {
  text: "",
  button: "p-1",
};

// One notch bolder than the reference, by house decision: UUI rests its label at -500 and its
// separator at -300, which measured correctly but read washed-out on our cooler gray ramp. The
// whole ladder steps darker and lands on the library's standard muted-interactive pair
// (`fg-muted` → `fg-secondary`) — the same one Button `tertiary` and an inactive Tab already use,
// so a trail now matches the other quiet text in the system instead of sitting a step below it.
const CRUMB_LINK: Record<BreadcrumbVariant, string> = {
  text: "cursor-pointer text-tertiary hover:text-secondary",
  button: "cursor-pointer text-tertiary hover:bg-secondary hover:text-secondary",
};

// The current page. `text` marks it with the brand color; `button` with a filled neutral chip
// (UUI `bg-primary_hover` = -50/-900) over the full-strength `fg` — the trail's darkest step, so
// it still separates clearly now that the crumbs beside it sit at -600. The two variants disagree
// here on purpose: it is the whole visual difference between them.
const CRUMB_CURRENT: Record<BreadcrumbVariant, string> = {
  text: "text-brand-secondary",
  button: "bg-secondary text-primary",
};

const LABEL_TRUNCATE = "truncate";

// The "…" is NOT a label: 16px at normal weight, so it reads as an affordance rather than a
// truncated crumb name. It keeps the crumb's own color — UUI sets it one step darker, but with the
// crumbs already at -600 a darker step would out-shout the current page.
const ELLIPSIS = "text-md font-normal";

/** Geometry + tint for the `leading`/`trailing` slots, in **direct-child** form so it only ever
 *  touches a bare `<svg>`. That is load-bearing twice over: a composed node (`<Avatar>`,
 *  `<Indicator>`) keeps its own internal glyph sizes, AND a `<Badge seamless>` count chip keeps
 *  inheriting the CRUMB's color instead of being forced to the icon tint. Icons rest one step
 *  lighter than the label (-500 vs -600), the same relationship Button uses. */
const SLOT_ICON = "[&>svg]:size-5 [&>svg]:text-quaternary group-hover:[&>svg]:text-tertiary";

// Lighter than both the label (-600) and the leading icon (-500): the separator is structure, not
// content, and it is the only part of the trail that should recede.
const DIVIDER = "inline-flex shrink-0 text-fg-quaternary";
// Both dividers render at 16px. The chevron is the shared glyph at UUI's heavier menu stroke;
// the slash is a single diagonal (local — one consumer, per the icons module's own policy).
const DIVIDER_ICON = "size-4";

/** The divider between two crumbs. A component-owned glyph, NOT a slot: it is decorative by
 *  construction, so it keeps `aria-hidden` and must not go through `<Slot>` (`docs/slot-policy.md`). */
function Divider({ divider }: { divider: BreadcrumbDivider }) {
  return (
    <span aria-hidden="true" className={DIVIDER}>
      {divider === "chevron" ? <ChevronRightIcon className={DIVIDER_ICON} strokeWidth={2.25} /> : <SlashIcon className={DIVIDER_ICON} />}
    </span>
  );
}

/** The crumb's own content — shared by the link, current and overflow forms. */
function CrumbContent({ item, truncate }: { item: BreadcrumbItem; truncate?: boolean }) {
  return (
    <>
      {item.leading != null ? <Slot className={SLOT_ICON}>{item.leading}</Slot> : null}
      {item.label != null ? <span className={truncate ? LABEL_TRUNCATE : undefined}>{item.label}</span> : null}
      {item.trailing != null ? <Slot className={SLOT_ICON}>{item.trailing}</Slot> : null}
    </>
  );
}

/** One interactive crumb. Its own component because `useRender` is a hook and the trail is a
 *  `.map()` — `href` becomes a `render` element internally, exactly as `DropdownMenu` does. */
function Crumb({ item, variant }: { item: BreadcrumbItem; variant: BreadcrumbVariant }) {
  const { href, render, onClick, ariaLabel, className } = item;
  const link = useLinkElement(href);

  return useRender({
    defaultTagName: "button",
    // The item's own `render` still wins — it is the more specific statement than the provider's
    // app-wide `link`, which is what `useLinkElement` reads.
    render: render ?? link,
    // A crumb takes no `...rest` (its whole API is the item fields), so there is nothing to
    // merge — unlike Button, which merges its computed props over the caller's spread.
    props: {
      className: cn(CRUMB_BASE, CRUMB_VARIANT[variant], CRUMB_LINK[variant], className),
      children: <CrumbContent item={item} />,
      onClick,
      "aria-label": ariaLabel,
      // `type` belongs only on the default <button> form — putting it in the shared object
      // would leak a bogus attribute onto a caller's <a> or router <Link>.
      ...(href == null && render == null && { type: "button" as const }),
    },
  });
}

/* -------------------------------------------------------------------------- */
/*  Collapse                                                                   */
/* -------------------------------------------------------------------------- */

/** The smallest trail a collapse can produce: one leading crumb, the "…", the current page. */
const MIN_MAX_ITEMS = 3;

interface Collapsed {
  lead: readonly BreadcrumbItem[];
  hidden: readonly BreadcrumbItem[];
  current: BreadcrumbItem;
}

function collapse(items: readonly BreadcrumbItem[], maxItems: number | undefined): Collapsed {
  // Non-null: the caller-facing entry point returns early on an empty trail.
  const current = items.at(-1) as BreadcrumbItem;
  const rest = items.slice(0, -1);
  if (maxItems == null || items.length <= maxItems) return { lead: rest, hidden: [], current };
  const keep = Math.max(1, maxItems - 2);
  return { lead: rest.slice(0, keep), hidden: rest.slice(keep), current };
}

export function Breadcrumb(props: BreadcrumbProps) {
  const { items, variant = "text", divider = "chevron", bordered = false, maxItems, labels, className } = props;
  const t = useLabels("breadcrumb", BREADCRUMB_LABELS, labels);
  const ariaLabel = props["aria-label"] ?? "Breadcrumb";

  // Clicking the "…" reveals the hidden crumbs IN PLACE (Untitled UI's behaviour) — the trail
  // simply becomes its full self. A menu would have moved the ancestors into a different
  // interaction model than the crumbs beside them; expanding keeps one model.
  const [expanded, setExpanded] = React.useState(false);

  warnPositiveInt("Breadcrumb", "maxItems", maxItems);
  if (maxItems != null && Number.isSafeInteger(maxItems) && maxItems > 0 && maxItems < MIN_MAX_ITEMS) {
    devWarn(`<Breadcrumb> \`maxItems\` must be at least ${MIN_MAX_ITEMS} (a leading crumb, the "…", and the current page) — got ${maxItems}.`);
  }

  if (items.length === 0) return null;

  const { lead, hidden, current } = collapse(items, expanded ? undefined : maxItems);

  // The last crumb IS the current page, so it is never a link. Say so rather than absorbing
  // the mistake silently — a caller who wrote `href` there expected a clickable crumb.
  if (current.href != null || current.render != null) {
    devWarn("<Breadcrumb> the last item is the current page and never renders as a link — its `href`/`render` are ignored.");
  }

  const overflowLabel = t.showHidden({ count: hidden.length });

  return (
    <nav aria-label={ariaLabel} className={cn(NAV, className)}>
      <ol className={cn(OL_BASE, OL_GAP[variant], bordered && OL_BORDERED)}>
        {lead.map((item, i) => (
          <li key={`crumb-${i}`} className={cn(LI_BASE, OL_GAP[variant])}>
            <Crumb item={item} variant={variant} />
            <Divider divider={divider} />
          </li>
        ))}

        {hidden.length > 0 ? (
          <li className={cn(LI_BASE, OL_GAP[variant])}>
            <button
              type="button"
              aria-label={overflowLabel}
              aria-expanded={false}
              onClick={() => setExpanded(true)}
              className={cn(CRUMB_BASE, CRUMB_VARIANT[variant], CRUMB_LINK[variant], ELLIPSIS)}
            >
              {/* Text, not an icon — UUI's "…" sits on the crumb's own text baseline, and it is
                  bigger and lighter-weight than a label (16px/400 against the label's 14px/600). */}
              <span aria-hidden="true">...</span>
            </button>
            <Divider divider={divider} />
          </li>
        ) : null}

        {/* The current crumb is the one allowed to shrink, so a long leaf label ellipsizes
            instead of pushing the trail out of its container. The clipping lives on the LABEL
            (`truncate`), never on the crumb box: an `overflow-hidden` here also clipped a slot
            node's own ring — it sheared the corners off a `<Badge seamless>` count chip. */}
        <li className={cn(LI_BASE, "min-w-0")}>
          <span aria-current="page" className={cn(CRUMB_BASE, CRUMB_VARIANT[variant], CRUMB_CURRENT[variant], current.className)}>
            {/* `ariaLabel` cannot ride an `aria-label` here. Every OTHER crumb is an <a>/<button>,
                where the attribute works natively — but the current one is a role-less <span>, and
                `aria-label` is PROHIBITED on `role=generic`, so accname ignored it entirely. The
                crumb announced its raw content ("Members8" for a label + count chip), and an
                icon-only current crumb had no accessible name at all — exactly what this prop
                exists to fix.

                So the override is spelled the only way a span can spell it: the name as
                visually-hidden text, the visual content hidden from AT. Hiding the caller's node
                is legitimate HERE and only here, because setting `ariaLabel` IS the caller asking
                for their composed content to be replaced — the same contract `TabItem.ariaLabel`
                has. Without it set, nothing is hidden and the content speaks for itself. */}
            {current.ariaLabel ? (
              <>
                <span className="sr-only">{current.ariaLabel}</span>
                <span aria-hidden="true" className="contents">
                  <CrumbContent item={current} truncate />
                </span>
              </>
            ) : (
              <CrumbContent item={current} truncate />
            )}
          </span>
        </li>
      </ol>
    </nav>
  );
}

Breadcrumb.displayName = "Breadcrumb";
