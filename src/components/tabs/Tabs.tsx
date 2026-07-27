import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import * as React from "react";

import { cn } from "../../lib/cn";
import { HostBadgeProvider, TAB_BADGE_RECIPE } from "../../lib/host-badge";
import { useScrollFade } from "../../lib/scroll-fade";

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

export interface TabItem {
  /** **Required.** Unique id; wires the tab to its panel and is the `value`. */
  value: string;
  /** Tab label (keep to a short string). Omit for an icon-only tab + `ariaLabel`. */
  label?: React.ReactNode;
  /** Accessible name when `label` is omitted (icon-only tabs). */
  ariaLabel?: string;
  /** Optional leading icon; auto-sized per `size` and recolored to match tab state. */
  leading?: React.ReactNode;
  /** Optional trailing node (icon/dot/count `<Badge>`) — the free-form counterpart of `leading`.
   *  A `<Badge>` here self-configures to the tab-badge look (neutral idle → brand-soft when
   *  active) with no extra props — the tab is its host, like a `seamless` control in an add-on. */
  trailing?: React.ReactNode;
  /** Disable this single tab (focusable per the ARIA pattern, but never activates). */
  disabled?: boolean;
  /** Layout/spacing overrides for THIS tab button only (e.g. `flex-1`), merged via `cn()`. */
  className?: string;
  /** Keep THIS panel mounted (hidden) when inactive — overrides the root `keepMounted`. */
  keepMounted?: boolean;
  /** Panel content for this tab. A function is evaluated lazily — only when the panel
   *  actually mounts (i.e. on activation, unless `keepMounted`). Omit for strip-only nav. */
  content?: React.ReactNode | (() => React.ReactNode);
}

export interface TabsProps {
  /** The tabs (and, optionally, their panel `content`), in strip order. */
  items: TabItem[];
  /** Controlled active tab value. */
  value?: string;
  /** Initial active tab (uncontrolled). @default the first item's value */
  defaultValue?: string;
  /** Fires when the active tab changes. */
  onValueChange?: (value: string, event: Event) => void;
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
  /** Layout/spacing overrides for the root container only (margin, width, gap), merged via `cn()`. */
  className?: string;
  /** Layout/spacing overrides for the strip wrapper only (e.g. `max-h-60`, `grid w-full`). */
  listClassName?: string;
  /** Layout/spacing overrides applied to every panel (e.g. `pt-4`), merged via `cn()`. */
  panelClassName?: string;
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
    horizontal: "shadow-[inset_0_-1px_0_0_var(--color-border)]",
    // `flex` establishes a height context so a consumer `max-h-*` (listClassName) bounds the
    // inner scroll viewport — without it the block wrapper clips but the list can't scroll.
    // (The pill outers are already `inline-flex`, so only underline-vertical needs this.)
    vertical: "flex shadow-[inset_1px_0_0_0_var(--color-border)]",
  },
  pill: {
    horizontal: "inline-flex rounded-lg bg-bg-muted p-1",
    vertical: "inline-flex rounded-lg bg-bg-muted p-1",
  },
};

const LIST_INNER: Record<TabsVariant, Record<TabsOrientation, string>> = {
  underline: {
    horizontal: "relative flex flex-row gap-1",
    vertical: "relative flex flex-col items-start gap-1",
  },
  pill: {
    horizontal: "relative flex flex-row gap-1",
    vertical: "relative flex flex-col gap-1",
  },
};

// Hide the native scrollbar — the edge fade is the sole overflow affordance (native scrollbars
// auto-hide on macOS and would look heavy under a tab strip elsewhere).
const NO_SCROLLBAR = "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

const INDICATOR_BASE = "pointer-events-none absolute z-0 transition-all duration-200 ease-out";

const INDICATOR: Record<TabsVariant, Record<TabsOrientation, string>> = {
  underline: {
    // `bottom-0` / `left-0` (NOT `-bottom-px` / `-left-px`): the indicator must not overhang the
    // Tabs.List box. When a strip overflows its axis we set `overflow-*-auto` for the scroll-fade,
    // and CSS forces the CROSS axis from `visible` to `auto` too — turning the List into a scroll
    // container that clips BOTH axes. A 1px overhang then gets sheared off, so the 2px accent renders
    // as 1px on overflowing strips and a full 2px on fitting ones. Sitting flush on the box edge (on
    // top of the static divider) keeps it a consistent, un-clipped 2px everywhere.
    horizontal: "left-0 bottom-0 h-0.5 w-[var(--active-tab-width)] translate-x-[var(--active-tab-left)] bg-bg-brand",
    vertical: "top-0 left-0 w-0.5 h-[var(--active-tab-height)] translate-y-[var(--active-tab-top)] bg-bg-brand",
  },
  pill: {
    horizontal:
      "top-0 left-0 h-[var(--active-tab-height)] w-[var(--active-tab-width)] translate-x-[var(--active-tab-left)] translate-y-[var(--active-tab-top)] rounded-md bg-bg shadow-sm",
    vertical:
      "top-0 left-0 h-[var(--active-tab-height)] w-[var(--active-tab-width)] translate-x-[var(--active-tab-left)] translate-y-[var(--active-tab-top)] rounded-md bg-bg shadow-sm",
  },
};

// Untitled UI 1:1 (house convention, mirrors Button): label is semibold at ALL
// states — active differs by color + indicator only, never weight, so an active
// tab never grows wider and shifts its neighbors. Focus is the OUTSET CSS outline
// (2px `ring` at a 2px offset — never clipped, no `bg`-colored halo painted over
// the `pill` muted strip). Disabled fades via opacity-50 (keeps the label color)
// rather than a gray-muted swap.
const TAB_BASE =
  "group relative z-10 inline-flex items-center justify-center font-sans font-semibold " +
  "whitespace-nowrap select-none cursor-pointer outline-ring transition-colors duration-100 ease-linear " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 " +
  "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50";

// Three visibly-distinct steps (~32 / 40 / 48px tall): every adjacent pair changes more than
// padding, so the sizes never blur together — sm↔md steps the icon (16→20px), md↔lg steps the
// text (sm→md, 14→16px). md is the default and unchanged.
const TAB_SIZE: Record<TabsSize, string> = {
  sm: "px-2.5 py-1.5 gap-1.5 text-sm [&_svg]:size-4",
  md: "px-3.5 py-2.5 gap-2 text-sm [&_svg]:size-5",
  lg: "px-4 py-3 gap-2 text-md [&_svg]:size-5",
};

// Hover moves ONE ramp step (fg-muted gray-600 → fg-secondary gray-700, Button tertiary
// parity) — never to `text-fg`, which would erase the pill active/inactive distinction.
const TAB_VARIANT: Record<TabsVariant, string> = {
  underline: "rounded-sm text-fg-muted enabled:not-data-[active]:hover:text-fg-secondary data-[active]:text-fg-brand",
  pill: "rounded-md text-fg-muted enabled:not-data-[active]:hover:bg-bg-subtle enabled:not-data-[active]:hover:text-fg-secondary data-[active]:text-fg",
};

const PANEL_CLASS = cn("font-sans text-fg outline-ring", "focus-visible:rounded-md focus-visible:outline-2 focus-visible:outline-offset-2");

/** Wraps a lazy `content` fn so it only runs when Base UI actually mounts the panel
 *  (on activation, unless `keepMounted`) — a bare `fn()` in JSX would run every render. */
function LazyPanel({ render }: { render: () => React.ReactNode }) {
  return <>{render()}</>;
}

export function Tabs(props: TabsProps) {
  const {
    items,
    value,
    defaultValue,
    onValueChange,
    variant = "underline",
    size = "md",
    orientation = "horizontal",
    keepMounted = false,
    className,
    listClassName,
    panelClassName,
  } = props;
  const ariaLabel = props["aria-label"];
  const ariaLabelledby = props["aria-labelledby"];
  const horizontal = orientation === "horizontal";

  // The Tabs.List is the scroll viewport; fade its overflowing edge (border stays on the outer wrapper).
  const listRef = React.useRef<HTMLDivElement | null>(null);
  const { maskImage, scrollable } = useScrollFade(listRef, { axis: horizontal ? "horizontal" : "vertical" });

  if (typeof process !== "undefined" && process.env.NODE_ENV !== "production" && !ariaLabel && !ariaLabelledby) {
    console.warn("[jenosizeui] <Tabs> should have an `aria-label` (or `aria-labelledby`) to name the tablist.");
  }

  const panels = items.filter((it) => it.content != null);

  return (
    <BaseTabs.Root
      value={value}
      defaultValue={defaultValue ?? items[0]?.value}
      orientation={orientation}
      onValueChange={onValueChange ? (next, details) => onValueChange(next as string, details.event) : undefined}
      className={cn("flex gap-4 font-sans", "data-[orientation=horizontal]:flex-col data-[orientation=vertical]:flex-row", className)}
    >
      <div className={cn(LIST_OUTER[variant][orientation], listClassName)}>
        <BaseTabs.List
          activateOnFocus
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledby}
          ref={listRef}
          style={maskImage ? { maskImage, WebkitMaskImage: maskImage } : undefined}
          className={cn(
            LIST_INNER[variant][orientation],
            // Clip (and thus scroll) ONLY when overflowing — otherwise overflow stays visible so the
            // pill shadow + a tab's outset focus outline aren't sheared by the scroll box. See above.
            scrollable && (horizontal ? "overflow-x-auto" : "overflow-y-auto"),
            NO_SCROLLBAR
          )}
        >
          {items.map((it) => (
            <BaseTabs.Tab
              key={it.value}
              value={it.value}
              disabled={it.disabled}
              aria-label={it.label == null ? it.ariaLabel : undefined}
              className={cn(TAB_BASE, TAB_SIZE[size], TAB_VARIANT[variant], it.className)}
            >
              {/* The tab is the host: a `<Badge>` in either slot self-configures to the tab-badge
                  look (neutral idle → brand-soft when active) via context — no `count` prop. */}
              <HostBadgeProvider value={TAB_BADGE_RECIPE}>
                {it.leading != null ? (
                  <span aria-hidden="true" className="inline-flex shrink-0">
                    {it.leading}
                  </span>
                ) : null}

                {it.label}

                {it.trailing != null ? (
                  <span aria-hidden="true" className="inline-flex shrink-0">
                    {it.trailing}
                  </span>
                ) : null}
              </HostBadgeProvider>
            </BaseTabs.Tab>
          ))}

          <BaseTabs.Indicator renderBeforeHydration className={cn(INDICATOR_BASE, INDICATOR[variant][orientation])} />
        </BaseTabs.List>
      </div>

      {panels.map((it) => (
        <BaseTabs.Panel key={it.value} value={it.value} keepMounted={it.keepMounted ?? keepMounted} className={cn(PANEL_CLASS, panelClassName)}>
          {typeof it.content === "function" ? <LazyPanel render={it.content as () => React.ReactNode} /> : it.content}
        </BaseTabs.Panel>
      ))}
    </BaseTabs.Root>
  );
}

Tabs.displayName = "Tabs";
