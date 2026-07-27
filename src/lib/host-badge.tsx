import * as React from "react";

/**
 * Host-badge inheritance — the single source of truth for how a `<Badge>` placed inside a HOST
 * control (a `<Tabs>` tab, a `<Tag>` pill) drops its OWN color recipe and adopts the host's badge
 * look. It mirrors the `seamless` affordance exactly: the host supplies a recipe via context, the
 * child (`<Badge>`) self-configures with ZERO extra caller props — `trailing={<Badge>8</Badge>}`
 * just works.
 *
 * The context value is the RECIPE STRING itself (or `null` when standalone), so a size-dependent
 * host (Tag — its count chip padding scales with the pill size) passes its already-resolved recipe
 * and a size-independent host (Tabs) passes a constant. `<Badge>` short-circuits to whatever string
 * it receives; it never needs to know which host it is in.
 *
 * Lives in `src/lib/` (not `src/components/`) so it is invisible to the dependency-graph gate —
 * `Badge` may consume it with zero graph edges, exactly like `cn`, `scroll-fade`, and `seamless`.
 */

const HostBadgeContext = React.createContext<string | null>(null);

/** Wrap a host's content with the recipe a `<Badge>` inside should adopt (or omit → standalone). */
export const HostBadgeProvider = HostBadgeContext.Provider;

/** The recipe a hosted `<Badge>` should render with, or `null` when it is standalone. */
export function useHostBadgeRecipe(): string | null {
  return React.useContext(HostBadgeContext);
}

/**
 * The canonical Untitled-UI tab count/badge recipe: a neutral gray-soft pill (house Badge
 * gray-soft — stays visible on the `pill` variant's muted track) that switches to the brand-soft
 * recipe when its tab is active. `group-data-[active]` resolves against the enclosing Tab button
 * (a `group` with `data-[active]`), so the tint is reactive per-tab with no React state. Fixed
 * geometry at every tab size (matches UUI — the badge does not scale with tab `size`).
 *
 * (Tag's count recipe is size-dependent and lives with the Tag geometry — `tagCountClass` in
 * `src/components/tag/shared.ts` — which Tag passes to `HostBadgeProvider` directly.)
 */
export const TAB_BADGE_RECIPE =
  "inline-flex min-w-5 items-center justify-center rounded-full px-1.5 " +
  "text-xs font-medium leading-5 tabular-nums " +
  "transition-colors duration-100 ease-linear " +
  "bg-bg-subtle text-fg-secondary ring-1 ring-inset ring-border " +
  "group-data-[active]:bg-bg-brand-soft group-data-[active]:text-fg-brand group-data-[active]:ring-utility-brand-border";
