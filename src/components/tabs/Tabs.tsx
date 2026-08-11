import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import * as React from "react";

import { cn } from "../../lib/cn";
import { warnNeedsName, warnStickyNoScrollport } from "../../lib/dev-warn";
import { useScrollFade } from "../../lib/scroll-fade";
import { nearestScrollport } from "../../lib/scrollport";
import { Slot } from "../../lib/slot";
import { useIsomorphicLayoutEffect } from "../../lib/use-isomorphic-layout-effect";

export type TabsVariant = "underline" | "pill";
export type TabsSize = "sm" | "md" | "lg";
export type TabsOrientation = "horizontal" | "vertical";

/* -------------------------------------------------------------------------- */
/*  Tabs — a FLAT, data-driven tab control on Base UI Tabs.                    */
/*                                                                             */
/*  No compound parts: pass `items` and the whole control (strip + panels)     */
/*  renders from data. Each item = one tab + (optionally) its panel `content`. */
/*  The library renders Base UI's Tab/Panel internally, so the full a11y       */
/*  wiring (role=tab/tabpanel, aria-controls/labelledby, roving focus, focus-  */
/*  into-panel), `keepMounted`, the moving indicator, and the overflow scroll- */
/*  fade all come for free. Omit every `content` for a strip-only nav (drive   */
/*  your own outlet from `value`/`onValueChange`).                             */
/* -------------------------------------------------------------------------- */

export interface TabItem<V extends string = string> {
  /** **Required.** Unique id; wires the tab to its panel and is the `value`. Generic so the strip's
   *  `value`/`defaultValue` can be checked against the tabs you actually declared. */
  value: V;
  /** Tab label (keep to a short string). Omit for an icon-only tab + `ariaLabel`. */
  label?: React.ReactNode;
  /** Accessible name for the tab. **Required** for an icon-only tab (no `label`), and the escape
   *  hatch when the composed name reads poorly: a `trailing` count is announced (it is real
   *  information — see `docs/slot-policy.md`), so `label="Projects"` + a `8` chip says
   *  "Projects 8"; set `ariaLabel="Projects, 8 open"` to name it properly. Wins over the composed
   *  content whenever it is set. */
  ariaLabel?: string;
  /** Optional leading icon; auto-sized per `size` and recolored to match tab state. */
  leading?: React.ReactNode;
  /** Optional trailing node (icon/dot/count `<Badge seamless shape="pill" size="sm">`) — the
   *  free-form counterpart of `leading`. `seamless` makes the badge inherit the TAB's color, so the
   *  chip tracks both the variant (`underline` → brand when active, `pill` → `fg`) and the
   *  idle/active state on its own — like a `seamless` control in an `<Input>` add-on slot. The
   *  `shape`/`size` are still the caller's to pass (CSS inheritance can't carry a padding step):
   *  `pill`+`sm` is the count chip, matching SidebarNavigation and Breadcrumb. */
  trailing?: React.ReactNode;
  /** Disable this single tab (focusable per the ARIA pattern, but never activates). */
  disabled?: boolean;
  /**
   * Render this tab as your own element — the router escape hatch. Same shape and same name as
   * `NavLink.render` and `BreadcrumbItem.render`, deliberately: a caller who learned it on one
   * uses it here without looking it up (AGENTS §4 `Polymorphism`).
   *
   * **Why a strip of tabs needs one at all.** When the "panels" are ROUTES rather than content, each
   * tab is a destination, and a destination has to be an `<a href>` — otherwise there is no
   * ⌘-click, no middle-click, no "open in new tab", no status-bar URL, and nothing for the app's
   * router to intercept. `HeaderNavigation`'s `secondary="tabs"` tier had no way to say that, so it
   * navigated imperatively with `location.assign` — a full document load, and worse: this list sets
   * `activateOnFocus`, so ARROW-KEYING THE STRIP fired that navigation on the first keypress and the
   * tier could not be traversed by keyboard at all.
   *
   * Pass an element, never a component: `render={<Link href="/members" />}`. Base UI merges the
   * tab's own props (role, `aria-selected`, roving `tabIndex`, handlers, className) onto it, so
   * anything you set — `aria-current="page"`, `target`, `onClick` — survives the swap.
   *
   * A tab with `render` still owns `value`: that is what wires it to the strip's selection, and
   * with a CONTROLLED `value` derived from the route, arrow-key focus moves without moving the
   * selection — which is exactly right, since "you are here" must not change until you arrive.
   */
  render?: React.ReactElement;
  /** Layout/spacing overrides for THIS tab button only (e.g. `flex-1`), merged via `cn()`. */
  className?: string;
  /** Keep THIS panel mounted (hidden) when inactive — overrides the root `keepMounted`. */
  keepMounted?: boolean;
  /** Panel content for this tab. A function is evaluated lazily — only when the panel
   *  actually mounts (i.e. on activation, unless `keepMounted`). Omit for strip-only nav. */
  content?: React.ReactNode | (() => React.ReactNode);
}

export interface TabsProps<V extends string = string> {
  /** The tabs (and, optionally, their panel `content`), in strip order. */
  items: readonly TabItem<V>[];
  /** Controlled active tab value. **Checked against `items`** — `V` is inferred from the values you
   *  declared there, so pointing at a tab that does not exist is a compile error instead of a strip
   *  with nothing active. `NoInfer` keeps this prop out of inference so the union can't widen to
   *  admit it. A widened `items` annotation leaves `V = string` (unchanged behaviour).
   *  See `docs/type-safety-policy.md`. */
  value?: NoInfer<V>;
  /** Initial active tab (uncontrolled) — checked against `items` like {@link value}.
   *  @default the first item's value */
  defaultValue?: NoInfer<V>;
  /** Fires when the active tab changes. */
  onValueChange?: (value: V, event: Event) => void;
  /** Visual style of the tab strip. @default "underline" */
  variant?: TabsVariant;
  /** Tab padding, text, icon, and badge scale. @default "md" */
  size?: TabsSize;
  /** Lay tabs in a row or a column. @default "horizontal" */
  orientation?: TabsOrientation;
  /** Keep inactive panels mounted (hidden) to preserve their state/scroll. Per-item
   *  `keepMounted` overrides this. @default false */
  keepMounted?: boolean;
  /** Accessible name for the tablist. Provide this or `aria-labelledby`. */
  "aria-label"?: string;
  /** Names the tablist from a visible heading's id (instead of `aria-label`). */
  "aria-labelledby"?: string;
  /** Tabs share the strip's main axis evenly — every tab is the SAME width (the mobile-style
   *  segmented layout), whether that means growing into free space or shrinking out of an
   *  overflow. The bounded replacement for hand-stretching the strip through a class hook; pair
   *  it with `className="w-full"` to fill the container. Equal width is unconditional, so a
   *  label too long for its share **truncates** (the `leading`/`trailing` slots never shrink) and
   *  a fitted strip therefore never scrolls — that is the trade for the guarantee. On
   *  `orientation="vertical"` it shares the column's HEIGHT instead; labels are unaffected.
   *  @default false */
  fitted?: boolean;
  /** Pin the tab strip while its panels scroll past it, so the tabs stay reachable in a long view.
   *
   *  **Two things are the HOST's, and both arrive as CSS custom properties** rather than props,
   *  because only the caller knows them and a component-picked constant is wrong everywhere else.
   *  Set them through the root class hook (`className`), where they inherit down to the strip:
   *
   *  - **`--tabs-sticky-top`** (@default `0px`) — the offset the strip docks at. `0` is right inside
   *    a scroll container; under an app header it is that header's height:
   *    `className="[--tabs-sticky-top:3.5rem]"`. Stacked chrome adds up (a 56px topbar + a 44px
   *    sub-bar ⇒ `6.25rem`).
   *  - **`--tabs-sticky-bg`** (@default `var(--color-bg-primary)`) — the backdrop the pinned strip paints so
   *    panel content does not show through it. The default is the page surface; on any other host
   *    hand it that host's role (`className="[--tabs-sticky-bg:var(--color-bg-sunken)]"`), or the
   *    seam shows where the two surfaces meet.
   *
   *  **It sticks to the nearest scrollable ancestor, not to the viewport** — that is CSS, not a
   *  choice. Inside a `Dialog`/`Drawer` the scrollport is the panel body (so the offset is `0`, not
   *  the app header's height); inside any `overflow-x-auto` wrapper it is that box. An
   *  `overflow-hidden` ancestor captures the strip and never scrolls, so it can never pin — a
   *  dev-mode warning reports that, since nothing about it is visible in the markup.
   *
   *  The strip pins at `z-4`: above panel content and above a `<Table stickyHeader>`'s own `z-3`
   *  header inside a panel, and below the `z-10`+ range an app's chrome and the library's popups
   *  use, so your header always wins. On `orientation="vertical"` the rail pins with **no backdrop**
   *  (nothing scrolls under a rail that sits beside the panel) and shrinks to its content height —
   *  a rail stretched to the panel's full height has nowhere to slide.
   *  @default false */
  sticky?: boolean;
  /** Layout/spacing overrides for the root container (margin, width, gap), merged via `cn()` —
   *  the ONE class hook, like every other flat control. Per-tab layout is the item's own
   *  `className`; there is no `listClassName`/`panelClassName`. Never restyles internals. */
  className?: string;
}

/* -------------------------------------------------------------------------- */
/*  Strip chrome + indicator (unchanged from the compound version).            */
/*                                                                             */
/*  The strip is split into a static OUTER wrapper (chrome: the underline      */
/*  baseline / pill surface — never scrolled or masked, so it stays crisp) and */
/*  the INNER `Tabs.List` scroll viewport (holds the tabs + the moving         */
/*  Indicator + the scroll-fade mask). This lets an overflowing strip scroll   */
/*  with a fade affordance without fading the border. INNER keeps `relative`   */
/*  so the absolute Indicator anchors to the scrolling content and travels.    */
/*                                                                             */
/*  The `overflow-*-auto` clip is applied ONLY while the strip actually        */
/*  overflows (`scrollable`). A scroll container clips BOTH axes (overflow-x    */
/*  auto forces overflow-y to `auto` too), which would shear the pill's        */
/*  `shadow-sm` and every tab's outset focus outline. Leaving overflow visible */
/*  when the strip fits — the common case — lets that bleed paint freely; the  */
/*  clip is only paid when there is genuinely content to scroll.               */
/* -------------------------------------------------------------------------- */

const LIST_OUTER: Record<TabsVariant, Record<TabsOrientation, string>> = {
  underline: {
    // The divider is an INSET shadow, not a `border-b`/`border-l`. A real border sits below the
    // List's clip box, so the (clipped) indicator can never reach down to cover it — leaving a gray
    // sliver under the active tab. An inset shadow draws the 1px line just INSIDE the bottom/left
    // edge (within the indicator's reach) and behind the List content, so the active indicator paints
    // over it (no sliver) while it still shows as the baseline under inactive tabs.
    horizontal: "shadow-[inset_0_-1px_0_0_var(--color-border-secondary)]",
    // `flex` establishes a height context so a `max-h-*` on the root bounds the inner scroll
    // viewport — without it the block wrapper clips but the list can't scroll.
    // (The pill outers are already `inline-flex`, so only underline-vertical needs this.)
    vertical: "flex shadow-[inset_1px_0_0_0_var(--color-border-secondary)]",
  },
  pill: {
    horizontal: "inline-flex rounded-[10px] bg-tertiary p-1",
    vertical: "inline-flex rounded-[10px] bg-tertiary p-1",
  },
};

/* `min-w-0` / `min-h-0` are load-bearing, not tidying: they keep the overflow DETECTABLE.
 *
 * The clip below is applied only while `useScrollFade` reports an overflow — and that report is a
 * measurement of this element's own box (`scrollWidth > clientWidth`). Where the List is a flex ITEM
 * (every `pill` strip: the track is `inline-flex`), its automatic minimum size floors the box at its
 * own min-content width — and a tab strip is `whitespace-nowrap`, so min-content IS the full content
 * width. The box then grows to exactly `scrollWidth`, the measurement reads "no overflow", the clip
 * never lands, and the tabs spill out of the strip into whatever ancestor will scroll — which, since
 * `overflow-y: auto` computes `overflow-x: auto` too, means the whole panel slides sideways with the
 * strip. The state is also self-reinforcing: unclipped, the floor keeps the two values equal forever.
 *
 * Releasing the floor makes the box track its container instead of its content, so an overflow is
 * always visible to the measurement. (Same doctrine as `fitted`'s `min-w-0` on the tab below.) */
const LIST_INNER: Record<TabsVariant, Record<TabsOrientation, string>> = {
  underline: {
    horizontal: "relative flex min-w-0 flex-row gap-1",
    vertical: "relative flex min-h-0 flex-col items-start gap-1",
  },
  pill: {
    horizontal: "relative flex min-w-0 flex-row gap-1",
    vertical: "relative flex min-h-0 flex-col gap-1",
  },
};

/* -------------------------------------------------------------------------- */
/*  `sticky` — a WRAPPER around the strip, never the strip itself.             */
/*                                                                             */
/*  The chrome above (LIST_OUTER) is load-bearing: the underline's inset-shadow */
/*  baseline, the pill's muted track. Putting `position:sticky` + a fill on     */
/*  that element would mean the fill overrides `bg-tertiary` and the pill loses */
/*  its track. So `sticky` adds one wrapper whose only job is to position and   */
/*  back the strip, and the chrome element is untouched — the strip renders     */
/*  identically pinned or not.                                                 */
/*                                                                             */
/*  The wrapper mirrors the ROOT's own flex axis, which is what keeps geometry  */
/*  identical through the extra level. Horizontal: `flex-col`, so the child     */
/*  stretches across the container exactly as it does as a direct child of the  */
/*  root — and, because width is then the CROSS axis at both levels, a strip    */
/*  wider than its container is never floored at its content width (automatic   */
/*  minimum size applies to the MAIN axis only), so an overflowing strip still  */
/*  scrolls behind its fade instead of blowing out the container.               */
/*                                                                             */
/*  `z-4` is chosen against what a panel can contain, not arbitrarily: a        */
/*  `<Table stickyHeader>` pins its own `<thead>` at `z-3`, so a pinned strip   */
/*  one step below it would slide UNDER the table header of the panel it        */
/*  belongs to. Everything an app layers deliberately (its own sticky chrome,   */
/*  our portalled popups at `z-50`) sits at `z-10`+ and still wins.             */
/* -------------------------------------------------------------------------- */

const STICKY_WRAP: Record<TabsOrientation, string> = {
  horizontal: "sticky top-[var(--tabs-sticky-top,0px)] z-4 flex flex-col bg-[var(--tabs-sticky-bg,var(--color-bg-primary))]",
  // No fill: a vertical rail sits BESIDE the panel, so nothing ever scrolls under it — and an
  // opaque patch the exact size of the rail would be the wrong surface on any host that is not
  // `bg` (a Card in dark, a well), which is a defect you only see once it ships.
  //
  // `self-start` is what makes the rail movable at all. As a stretched flex item of the row root it
  // is exactly as tall as the panel beside it, so there is no distance between its top and its
  // containing block's bottom — the sticky range is zero and it never appears to pin.
  //
  // The `max-h` is the other half of that: a rail TALLER than the box it docks to cannot pin either
  // (measured: a 12-tab rail at 524px inside a 256px scrollport just made the box taller and rode up
  // with the content). Bounded to the scrollport's visible height minus the dock offset, the rail
  // fits, docks, and hands its own overflow to the scroll-fade — which needs a bounded height to
  // engage at all. `--tabs-sticky-port` is measured onto the wrapper for an element scrollport; the
  // `100dvh` fallback is right for the document, and for SSR, where there is nothing to measure.
  vertical: "sticky top-[var(--tabs-sticky-top,0px)] z-4 flex max-h-[calc(var(--tabs-sticky-port,100dvh)-var(--tabs-sticky-top,0px))] self-start",
};

const INDICATOR_BASE = "pointer-events-none absolute z-0 transition-all duration-200 ease-out";

const INDICATOR: Record<TabsVariant, Record<TabsOrientation, string>> = {
  underline: {
    // `bottom-0` / `left-0` (NOT `-bottom-px` / `-left-px`): the indicator must not overhang the
    // Tabs.List box. When a strip overflows its axis we set `overflow-*-auto` for the scroll-fade,
    // and CSS forces the CROSS axis from `visible` to `auto` too — turning the List into a scroll
    // container that clips BOTH axes. A 1px overhang then gets sheared off, so the 2px accent renders
    // as 1px on overflowing strips and a full 2px on fitting ones. Sitting flush on the box edge (on
    // top of the static divider) keeps it a consistent, un-clipped 2px everywhere.
    horizontal: "left-0 bottom-0 h-0.5 w-[var(--active-tab-width)] translate-x-[var(--active-tab-left)] bg-brand-solid",
    vertical: "top-0 left-0 w-0.5 h-[var(--active-tab-height)] translate-y-[var(--active-tab-top)] bg-brand-solid",
  },
  pill: {
    horizontal:
      "top-0 left-0 h-[var(--active-tab-height)] w-[var(--active-tab-width)] translate-x-[var(--active-tab-left)] translate-y-[var(--active-tab-top)] rounded-lg bg-primary shadow-sm",
    vertical:
      "top-0 left-0 h-[var(--active-tab-height)] w-[var(--active-tab-width)] translate-x-[var(--active-tab-left)] translate-y-[var(--active-tab-top)] rounded-lg bg-primary shadow-sm",
  },
};

// Untitled UI 1:1 (house convention, mirrors Button): label is semibold at ALL
// states — active differs by color + indicator only, never weight, so an active
// tab never grows wider and shifts its neighbors. Focus is the OUTSET CSS outline
// (2px `ring` at a 2px offset — never clipped, no `bg`-colored halo painted over
// the `pill` muted strip). Disabled fades via opacity-50 (keeps the label color)
// rather than a gray-muted swap.
const TAB_BASE =
  "group relative z-10 inline-flex items-center justify-center font-semibold " +
  "whitespace-nowrap select-none cursor-pointer outline-focus-ring transition-colors duration-100 ease-linear " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 " +
  "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50";

// Three visibly-distinct steps (~32 / 40 / 48px tall): every adjacent pair changes more than
// padding, so the sizes never blur together — sm↔md steps the icon (16→20px), md↔lg steps the
// text (sm→md, 14→16px). md is the default and unchanged.
const TAB_SIZE: Record<TabsSize, string> = {
  sm: "px-2.5 py-1.5 gap-1.5 text-sm",
  md: "px-3.5 py-2.5 gap-2 text-sm",
  lg: "px-4 py-3 gap-2 text-md",
};

// Hover moves ONE ramp step (fg-muted gray-600 → fg-secondary gray-700, Button tertiary
// parity) — never to `text-primary`, which would erase the pill active/inactive distinction.
/** Bare-`<svg>` cap for the `leading`/`trailing` slots — **direct-child** form on the SLOT, not a
 *  blanket `[&_svg]` on the tab (which is a descendant rule of equal specificity and therefore
 *  resized svgs nested inside a composed node — an `<Indicator content="icon">`'s check, an
 *  `<Avatar>`'s fallback glyph. Same doctrine as `SLOT_ICON` in `field/control-size.ts`). */
const TAB_SLOT_ICON: Record<TabsSize, string> = {
  sm: "[&>svg]:size-4",
  md: "[&>svg]:size-5",
  lg: "[&>svg]:size-5",
};

const TAB_VARIANT: Record<TabsVariant, string> = {
  underline: "rounded-md text-tertiary enabled:not-data-[active]:hover:text-secondary data-[active]:text-brand-secondary",
  pill: "rounded-lg text-tertiary enabled:not-data-[active]:hover:bg-secondary enabled:not-data-[active]:hover:text-secondary data-[active]:text-primary",
};

const PANEL_CLASS = cn("text-primary outline-focus-ring", "focus-visible:rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2");

/** Wraps a lazy `content` fn so it only runs when Base UI actually mounts the panel
 *  (on activation, unless `keepMounted`) — a bare `fn()` in JSX would run every render. */
function LazyPanel({ render }: { render: () => React.ReactNode }) {
  return <>{render()}</>;
}

export function Tabs<V extends string = string>(props: TabsProps<V>) {
  const {
    items,
    value,
    defaultValue,
    onValueChange,
    variant = "underline",
    size = "md",
    orientation = "horizontal",
    keepMounted = false,
    fitted = false,
    sticky = false,
    className,
  } = props;
  const ariaLabel = props["aria-label"];
  const ariaLabelledby = props["aria-labelledby"];
  const horizontal = orientation === "horizontal";

  // The Tabs.List is the scroll viewport; fade its overflowing edge (border stays on the outer wrapper).
  const listRef = React.useRef<HTMLDivElement | null>(null);
  const { maskImage, scrollable } = useScrollFade(listRef, { axis: horizontal ? "horizontal" : "vertical" });

  // Whether `sticky` does anything at all depends on an ancestor's `overflow`, which is invisible
  // from here and from the markup — so a clipped host silently produces a strip that simply never
  // pins. Measured once on mount, dev-only, and only when the prop is actually set.
  const stickyRef = React.useRef<HTMLDivElement | null>(null);
  useIsomorphicLayoutEffect(() => {
    if (sticky) warnStickyNoScrollport("Tabs", "sticky", stickyRef.current);
  }, [sticky]);

  // A pinned VERTICAL rail has to be bounded by the box it docks to, and CSS cannot name that box's
  // height — so measure it. Only for `sticky` + vertical: a horizontal strip is one line tall and a
  // rail in page flow gets the `100dvh` fallback (`null` port), so nothing else pays for this.
  const [portHeight, setPortHeight] = React.useState<number | null>(null);
  useIsomorphicLayoutEffect(() => {
    if (!sticky || horizontal) {
      setPortHeight(null);
      return;
    }
    const port = nearestScrollport(stickyRef.current)?.el;
    if (port == null) {
      setPortHeight(null); // the document scrolls — `100dvh` is exactly right and needs no observer
      return;
    }
    const measure = () => setPortHeight(port.clientHeight > 0 ? port.clientHeight : null);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(port);
    return () => ro.disconnect();
  }, [sticky, horizontal]);

  warnNeedsName("Tabs", Boolean(ariaLabel || ariaLabelledby), "`aria-label` or `aria-labelledby` to name the tablist");

  const panels = items.filter((it) => it.content != null);

  const strip = (
    <div className={LIST_OUTER[variant][orientation]}>
      <BaseTabs.List
        activateOnFocus
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        ref={listRef}
        style={maskImage ? { maskImage, WebkitMaskImage: maskImage } : undefined}
        className={cn(
          LIST_INNER[variant][orientation],
          // `fitted` only has to stretch the INNER list: the outer wrapper is already a stretched
          // flex item of the root, so it spans the container on its own — but the list is the
          // outer's only (non-growing) flex item, so without this it stays at its content width
          // and the `flex-1` tabs have no free space to share.
          fitted && (horizontal ? "w-full" : "h-full"),
          // Clip (and thus scroll) ONLY when overflowing — otherwise overflow stays visible so the
          // pill shadow + a tab's outset focus outline aren't sheared by the scroll box. See above.
          scrollable && (horizontal ? "overflow-x-auto" : "overflow-y-auto"),
          // The shared `scrollbar-none` utility (`theme.css`), not a hand-rolled pair of arbitrary
          // variants: the edge fade is the sole overflow affordance here, which is the documented
          // reason that utility exists. A strip 36-44px tall cannot host a bar without eating its
          // own content, so this is one of the four places deliberately NOT converted to `ScrollView`.
          "scrollbar-none"
        )}
      >
        {items.map((it) => (
          <BaseTabs.Tab
            key={it.value}
            value={it.value}
            disabled={it.disabled}
            aria-label={it.ariaLabel}
            // The router escape hatch (see `TabItem.render`). Undefined leaves Base UI's own
            // `<button>`, so a strip of content panels renders exactly as it always did.
            render={it.render}
            // `flex-1` (basis 0) — every tab gets the SAME width, not merely a share of the
            // leftover space, so a long label can't make its tab wider than its neighbours.
            //
            // `min-w-0` is what makes that a GUARANTEE rather than a hint. A flex item's
            // automatic minimum size (`min-width: auto`) floors it at its own min-content width,
            // and a tab's label is `whitespace-nowrap` — so on a strip whose content is already
            // wider than the container, every tab sits at its floor, there is no free space for
            // `flex-grow` to hand out, and `fitted` renders EXACTLY like an unfitted strip
            // (silently inert, which is precisely how a narrow demo pane made it look broken).
            // Releasing the floor lets the tabs shrink to their equal share; the label then
            // truncates (below) and the strip stops scrolling. Vertical keeps the floor: there
            // `fitted` shares the column's height, so shrinking the width would be unrelated.
            className={cn(TAB_BASE, TAB_SIZE[size], TAB_VARIANT[variant], fitted && (horizontal ? "min-w-0 flex-1" : "flex-1"), it.className)}
          >
            {/* The tab dictates its slot color the way an <Input> add-on slot does — by tinting
                itself (TAB_VARIANT below: muted idle → brand when active on `underline`, `fg` on
                `pill`). A `<Badge seamless>` in either slot inherits that, so the count chip
                tracks variant AND state with no context and no `count` prop.

                The slots do NOT hide the caller's node (`docs/slot-policy.md`): a count chip is
                real information, so it joins the tab's accessible name ("Projects 8"); `ariaLabel`
                overrides that when the composed name reads poorly. Decorative nodes hide
                themselves (`<Indicator>` does; a bare `<svg>` has no name to announce). */}
            {it.leading != null ? <Slot className={TAB_SLOT_ICON[size]}>{it.leading}</Slot> : null}

            {/* Only the LABEL absorbs a fitted tab's shrink: `truncate` is `overflow-hidden`, which
                is also what zeroes this span's own automatic minimum size, so it is both the
                ellipsis and the thing that lets the tab reach its equal share. The slots stay
                `shrink-0` (that is <Slot>'s job), so an icon or a count chip is never squeezed —
                a chip that shrank would be unreadable, while a clipped word still reads. */}
            {fitted && horizontal && it.label != null ? <span className="truncate">{it.label}</span> : it.label}

            {it.trailing != null ? <Slot className={TAB_SLOT_ICON[size]}>{it.trailing}</Slot> : null}
          </BaseTabs.Tab>
        ))}

        <BaseTabs.Indicator renderBeforeHydration className={cn(INDICATOR_BASE, INDICATOR[variant][orientation])} />
      </BaseTabs.List>
    </div>
  );

  return (
    <BaseTabs.Root
      value={value}
      // The fallback skips DISABLED tabs. Base UI has its own "first enabled tab" default, but it is
      // keyed on `defaultValue === undefined` — and this wrapper always passed an explicit value, so
      // that default could never run: `items[0].disabled` opened the strip on a tab the user is not
      // allowed to be on, with its panel showing and no way to leave it by clicking. The last
      // `items[0]` covers only the degenerate all-disabled strip, where selecting nothing would
      // render an empty panel area instead.
      defaultValue={defaultValue ?? items.find((it) => !it.disabled)?.value ?? items[0]?.value}
      orientation={orientation}
      // Base UI's tab value is untyped; at runtime it is always one of the `items` values, which is
      // what `V` denotes. Asserted ONCE here so the public callback hands back the narrow union.
      onValueChange={onValueChange ? (next, details) => onValueChange(next as V, details.event) : undefined}
      className={cn("flex gap-4", "data-[orientation=horizontal]:flex-col data-[orientation=vertical]:flex-row", className)}
    >
      {/* The wrapper exists ONLY when pinning: an always-on div would add a flex level (and its own
          automatic minimum size) to every strip in the library to serve one opt-in prop. */}
      {sticky ? (
        <div
          ref={stickyRef}
          className={STICKY_WRAP[orientation]}
          // Only ever set for a pinned vertical rail; the class falls back to `100dvh` otherwise.
          style={portHeight == null ? undefined : ({ "--tabs-sticky-port": `${portHeight}px` } as React.CSSProperties)}
        >
          {strip}
        </div>
      ) : (
        strip
      )}

      {panels.map((it) => (
        <BaseTabs.Panel key={it.value} value={it.value} keepMounted={it.keepMounted ?? keepMounted} className={PANEL_CLASS}>
          {typeof it.content === "function" ? <LazyPanel render={it.content as () => React.ReactNode} /> : it.content}
        </BaseTabs.Panel>
      ))}
    </BaseTabs.Root>
  );
}

Tabs.displayName = "Tabs";
