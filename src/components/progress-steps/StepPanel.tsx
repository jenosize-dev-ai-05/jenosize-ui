import * as React from "react";

import { cn } from "../../lib/cn";

import { stepLabelId } from "./shared";

import type { StepItem } from "./steps";
import type { UseStepsResult } from "./use-steps";

/* -------------------------------------------------------------------------- */
/*  StepPanel — the BODY beside the rail.                                      */
/*                                                                             */
/*  A top-level export, never `ProgressSteps.Panel`: a PascalCase property on a */
/*  TIER_A name fails `compound:check`, and the two components genuinely are    */
/*  siblings. `role="tablist"`/`tabpanel` are welded by ARIA — one component    */
/*  must own both `aria-controls` and `aria-labelledby`, and focus moves from   */
/*  the strip INTO the panel. A stepper is an `<ol>` with `aria-current="step"` */
/*  plus an ordinary region; there is no weld, so nothing forces one component. */
/* -------------------------------------------------------------------------- */

/**
 * When a step's panel exists in the DOM.
 *
 * ONE union, not `keepMounted?: boolean` — there are three useful behaviours and the boolean
 * spelling leaves the default with no name (AGENTS §4).
 *
 * - **`visited`** (default) — mounted on first visit and kept, hidden, thereafter. An uncontrolled
 *   `<input defaultValue>` still holds what the user typed, so going Back restores it for free.
 *   **This is the default because a wizard that eats its own inputs is the bug this union exists
 *   to prevent.**
 * - **`all`** — every panel mounted upfront. For a deep link, a print view, or a form that must
 *   register every field before its first submit.
 * - **`current`** — the inactive panel is unmounted and destroyed (Tabs' behaviour). The escape
 *   hatch for a long wizard with heavy panels; state must live in your form or store, or it is gone.
 */
export type StepMount = "visited" | "all" | "current";

export interface StepPanelProps<V extends string = string> {
  /** The SAME `useSteps()` instance the rail reads. **Required** — one state owner. */
  steps: UseStepsResult<V>;
  /** @default "visited" */
  mount?: StepMount;
  /** Layout/spacing only, merged via `cn()` — the ONE class hook. */
  className?: string;
}

/**
 * Runs a lazy `content` thunk **once per mount** and caches the result for that panel's lifetime.
 *
 * Both halves matter. A bare `fn()` in JSX runs on every render of the parent, which defeats the
 * point (an expensive tree) and re-fires any side effect the caller put in the thunk — measured at
 * 3 invocations across 2 re-renders before this cache existed. And the cache is a REF inside this
 * component rather than a map in the parent, so its lifetime is exactly the panel's: under
 * `mount="current"` the panel unmounts, this instance goes with it, and coming back re-evaluates —
 * which is what stops a "lazy" panel resurrecting stale JSX after a `reset()`.
 *
 * A ref rather than `useMemo` because `useMemo` is a performance hint, not a guarantee, and "how
 * many times did the caller's function run" is a contract here.
 */
function LazyContent({ render }: { render: () => React.ReactNode }) {
  const cached = React.useRef<{ node: React.ReactNode } | null>(null);
  if (cached.current === null) cached.current = { node: render() };
  return <>{cached.current.node}</>;
}

function resolveContent<V extends string>(item: StepItem<V>): React.ReactNode {
  if (typeof item.content === "function") return <LazyContent render={item.content as () => React.ReactNode} />;
  return item.content;
}

export function StepPanel<V extends string = string>(props: StepPanelProps<V>) {
  const { steps, mount = "visited", className } = props;
  // The base id comes off the INSTANCE, not from a local `useId()` — see `UseStepsResult.id`.
  const { items, current, visited, id: baseId } = steps;

  const shouldMount = (value: V) => {
    if (mount === "all") return true;
    if (mount === "current") return value === current;
    // `visited` is read from the HOOK, never from local state: a second visited set in the view is
    // a desyncable axis, and the hook derives it for the very render `current` changes so a panel
    // can never flash empty on an advance.
    return visited.has(value);
  };

  return (
    // `min-w-0` because a panel beside a VERTICAL rail is a flex item, and its automatic minimum
    // size would otherwise floor it at its content's min-content width and squeeze the rail.
    <div className={cn("min-w-0", className)}>
      {items.map((item) => {
        if (!shouldMount(item.value)) return null;
        const active = item.value === current;
        return (
          <div
            key={item.value}
            role="region"
            // Named from the RAIL's label element for this step — one shared derivation
            // (`stepLabelId`), called from both files. Two derivations of one id is how Tree
            // shipped a chevron that disagreed with the group it controlled.
            //
            // NOT `role="tabpanel"`: there is no tablist, and claiming a role we do not implement
            // is the same refusal `<Table>` makes about `treegrid`.
            aria-labelledby={stepLabelId(baseId, item.value)}
            // The HTML attribute, not a `hidden` class: it removes the subtree from the a11y tree
            // AND from tab order, and no `className` can beat it.
            hidden={!active}
            data-step={item.value}
          >
            {resolveContent(item)}
          </div>
        );
      })}
    </div>
  );
}

StepPanel.displayName = "StepPanel";
