import * as React from 'react';

type TabsVariant = "underline" | "pill";
type TabsSize = "sm" | "md" | "lg";
type TabsOrientation = "horizontal" | "vertical";
interface TabItem<V extends string = string> {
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
interface TabsProps<V extends string = string> {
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
declare function Tabs<V extends string = string>(props: TabsProps<V>): React.JSX.Element;
declare namespace Tabs {
    var displayName: string;
}

export { type TabItem, Tabs, type TabsOrientation, type TabsProps, type TabsSize, type TabsVariant };
