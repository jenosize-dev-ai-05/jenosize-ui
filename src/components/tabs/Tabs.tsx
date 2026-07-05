import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import * as React from "react";

import { cn } from "../../lib/cn";
import { useScrollFade } from "../../lib/scroll-fade";

export type TabsVariant = "underline" | "pill";
export type TabsSize = "sm" | "md";
export type TabsOrientation = "horizontal" | "vertical";

/* -------------------------------------------------------------------------- */
/*  Shared context (variant + size + orientation), populated by `Tabs` root.  */
/*  Spec: the root owns variant/size/orientation and every tab inherits them. */
/* -------------------------------------------------------------------------- */

interface TabsContextValue {
  variant: TabsVariant;
  size: TabsSize;
  orientation: TabsOrientation;
}

const TabsContext = React.createContext<TabsContextValue>({
  variant: "underline",
  size: "md",
  orientation: "horizontal",
});

const useTabsContext = () => React.useContext(TabsContext);

/* -------------------------------------------------------------------------- */
/*  Tabs (Base UI Tabs.Root — owns value + variant/size/orientation context)  */
/* -------------------------------------------------------------------------- */

export interface TabsProps {
  /** Controlled active tab value. */
  value?: string;
  /** Initial active tab (uncontrolled). Set one to mark the starting tab. */
  defaultValue?: string;
  /** Fires when the active tab changes. */
  onValueChange?: (value: string, event: Event) => void;
  /** Visual style of the tab strip; inherited by every tab. @default "underline" */
  variant?: TabsVariant;
  /** Tab padding, text, icon, and badge scale; inherited by every tab. @default "md" */
  size?: TabsSize;
  /** Lay tabs in a row or a column. @default "horizontal" */
  orientation?: TabsOrientation;
  /** Layout/spacing overrides only (margin, width, gap), merged via `cn()`. */
  className?: string;
  /** One `Tabs.List` plus the `Tabs.Panel`s. */
  children?: React.ReactNode;
}

function TabsRoot(props: TabsProps) {
  const { value, defaultValue, onValueChange, variant = "underline", size = "md", orientation = "horizontal", className, children } = props;

  const ctx = React.useMemo<TabsContextValue>(() => ({ variant, size, orientation }), [variant, size, orientation]);

  return (
    <TabsContext.Provider value={ctx}>
      <BaseTabs.Root
        value={value}
        defaultValue={defaultValue}
        orientation={orientation}
        onValueChange={onValueChange ? (next, details) => onValueChange(next as string, details.event) : undefined}
        className={cn("flex gap-4 font-sans", "data-[orientation=horizontal]:flex-col data-[orientation=vertical]:flex-row", className)}
      >
        {children}
      </BaseTabs.Root>
    </TabsContext.Provider>
  );
}

/* -------------------------------------------------------------------------- */
/*  Tabs.List (Base UI Tabs.List — strip + internal Tabs.Indicator)           */
/* -------------------------------------------------------------------------- */

// The strip is split into a static OUTER wrapper (chrome: the underline baseline / pill surface —
// never scrolled or masked, so it stays crisp) and the INNER `Tabs.List` scroll viewport (holds the
// tabs + the moving Indicator + the scroll-fade mask). This lets an overflowing strip scroll with a
// fade affordance without fading the border. INNER keeps `relative` so the absolute Indicator anchors
// to the scrolling content and travels with the tabs.
const LIST_OUTER: Record<TabsVariant, Record<TabsOrientation, string>> = {
  underline: {
    horizontal: "border-b border-border",
    vertical: "border-l border-border",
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
    horizontal: "left-0 -bottom-px h-0.5 w-[var(--active-tab-width)] translate-x-[var(--active-tab-left)] bg-bg-brand",
    vertical: "top-0 -left-px w-0.5 h-[var(--active-tab-height)] translate-y-[var(--active-tab-top)] bg-bg-brand",
  },
  pill: {
    horizontal:
      "top-0 left-0 h-[var(--active-tab-height)] w-[var(--active-tab-width)] translate-x-[var(--active-tab-left)] translate-y-[var(--active-tab-top)] rounded-md bg-bg shadow-sm",
    vertical:
      "top-0 left-0 h-[var(--active-tab-height)] w-[var(--active-tab-width)] translate-x-[var(--active-tab-left)] translate-y-[var(--active-tab-top)] rounded-md bg-bg shadow-sm",
  },
};

export interface TabsListProps extends Omit<BaseTabs.List.Props, "render" | "className" | "activateOnFocus" | "loopFocus"> {
  /** Layout/spacing overrides only (margin, width, gap), merged via `cn()`. */
  className?: string;
  /** One or more `Tabs.Tab`. */
  children?: React.ReactNode;
}

function TabsList(props: TabsListProps) {
  const { className, children, ...rest } = props;
  const { variant, orientation } = useTabsContext();
  const horizontal = orientation === "horizontal";

  // The Tabs.List is the scroll viewport; fade its overflowing edge (border stays on the outer wrapper).
  const listRef = React.useRef<HTMLDivElement | null>(null);
  const { maskImage } = useScrollFade(listRef, { axis: horizontal ? "horizontal" : "vertical" });

  if (typeof process !== "undefined" && process.env.NODE_ENV !== "production" && !("aria-label" in rest) && !("aria-labelledby" in rest)) {
    console.warn("[jenosizeui] <Tabs.List> should have an `aria-label` (or `aria-labelledby`) to name the tablist.");
  }

  return (
    <div className={cn(LIST_OUTER[variant][orientation], className)}>
      <BaseTabs.List
        activateOnFocus
        ref={listRef}
        style={maskImage ? { maskImage, WebkitMaskImage: maskImage } : undefined}
        className={cn(LIST_INNER[variant][orientation], horizontal ? "overflow-x-auto" : "overflow-y-auto", NO_SCROLLBAR)}
        {...rest}
      >
        {children}
        <BaseTabs.Indicator renderBeforeHydration className={cn(INDICATOR_BASE, INDICATOR[variant][orientation])} />
      </BaseTabs.List>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Tabs.Tab (Base UI Tabs.Tab — [leadingIcon?] label [count?])               */
/* -------------------------------------------------------------------------- */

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

// Icons are 20px at BOTH sizes (Button parity: every size except xs pins size-5).
const TAB_SIZE: Record<TabsSize, string> = {
  sm: "px-3 py-2 gap-1.5 text-sm [&_svg]:size-5",
  md: "px-3.5 py-2.5 gap-2 text-sm [&_svg]:size-5",
};

// Hover moves ONE ramp step (fg-muted gray-600 → fg-secondary gray-700, Button tertiary
// parity) — never to `text-fg`, which would erase the pill active/inactive distinction.
const TAB_VARIANT: Record<TabsVariant, string> = {
  underline: "rounded-sm text-fg-muted enabled:not-data-[active]:hover:text-fg-secondary data-[active]:text-fg-brand",
  pill: "rounded-md text-fg-muted enabled:not-data-[active]:hover:bg-bg-subtle enabled:not-data-[active]:hover:text-fg-secondary data-[active]:text-fg",
};

// Neutral chip = the house Badge gray-soft recipe (gray-50 fill + gray-700 text + inset
// gray-200 ring) so it stays visible on the pill's gray-100 track; active swaps to the
// Badge brand-soft recipe. Disabled is the tab's opacity-50 cascading over the badge — no
// per-element gray swap needed (matches the house disabled convention).
const BADGE =
  "inline-flex min-w-5 items-center justify-center rounded-full px-1.5 " +
  "text-xs font-medium leading-5 tabular-nums " +
  "transition-colors duration-100 ease-linear " +
  "bg-bg-subtle text-fg-secondary ring-1 ring-inset ring-border " +
  "group-data-[active]:bg-bg-brand-soft group-data-[active]:text-fg-brand group-data-[active]:ring-utility-brand-border";

export interface TabsTabProps extends Omit<BaseTabs.Tab.Props, "render" | "className" | "value" | "nativeButton"> {
  /** **Required.** Links the tab to the `Tabs.Panel` with the same `value`. */
  value: string;
  /** Optional leading icon; auto-sized per `size` and recolored to match tab state. */
  leadingIcon?: React.ReactNode;
  /** Optional trailing count badge (decorative, `aria-hidden`). */
  count?: number;
  /** Optional trailing node (icon/dot/badge) — the free-form counterpart of `leadingIcon`; renders after `count`. */
  trailing?: React.ReactNode;
  /** Layout/spacing overrides only (margin, width), merged via `cn()`. */
  className?: string;
  /** Tab label (keep to a short string). */
  children?: React.ReactNode;
}

function TabsTab(props: TabsTabProps) {
  const { value, leadingIcon, count, trailing, className, children, ...rest } = props;
  const { variant, size } = useTabsContext();

  return (
    <BaseTabs.Tab value={value} className={cn(TAB_BASE, TAB_SIZE[size], TAB_VARIANT[variant], className)} {...rest}>
      {leadingIcon ? (
        <span aria-hidden="true" className="inline-flex shrink-0">
          {leadingIcon}
        </span>
      ) : null}

      {children}

      {count != null ? (
        <span aria-hidden="true" className={BADGE}>
          {count}
        </span>
      ) : null}

      {trailing ? (
        <span aria-hidden="true" className="inline-flex shrink-0">
          {trailing}
        </span>
      ) : null}
    </BaseTabs.Tab>
  );
}

/* -------------------------------------------------------------------------- */
/*  Tabs.Panel (Base UI Tabs.Panel — content for one value)                   */
/* -------------------------------------------------------------------------- */

export interface TabsPanelProps extends Omit<BaseTabs.Panel.Props, "render" | "className" | "value"> {
  /** **Required.** Associates the panel with the `Tabs.Tab` of the same `value`. */
  value: string;
  /** Layout/spacing overrides only (margin, width, padding), merged via `cn()`. */
  className?: string;
  /** Panel content. */
  children?: React.ReactNode;
}

function TabsPanel(props: TabsPanelProps) {
  const { value, className, children, ...rest } = props;

  return (
    <BaseTabs.Panel
      value={value}
      className={cn("font-sans text-fg outline-ring", "focus-visible:rounded-md focus-visible:outline-2 focus-visible:outline-offset-2", className)}
      {...rest}
    >
      {children}
    </BaseTabs.Panel>
  );
}

/* -------------------------------------------------------------------------- */
/*  Compound export (callable root + parts)                                   */
/* -------------------------------------------------------------------------- */

TabsRoot.displayName = "Tabs";
TabsList.displayName = "Tabs.List";
TabsTab.displayName = "Tabs.Tab";
TabsPanel.displayName = "Tabs.Panel";

export const Tabs = Object.assign(TabsRoot, {
  List: TabsList,
  Tab: TabsTab,
  Panel: TabsPanel,
});
