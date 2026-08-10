/* ────────────────────────────────────────────────────────────────────────────
 * The ProgressSteps type surface + the pure helpers the hook and the rail SHARE.
 *
 * No React beyond the `React.ReactNode` type and no JSX, on purpose: every function here is a
 * plain input→output map, so `resolveStepStatus` can be unit-tested in isolation and — more
 * importantly — so the rail and the hook can never disagree about what a step's status IS or
 * about which steps a click may target. Both read these two functions; neither re-derives.
 *
 * That "one table, one derivation" posture is the same one `src/lib/overflow.ts` and
 * `src/lib/color.ts` take, and it is what AGENTS §4 means by "the member owns EVERY behaviour
 * derived from it, in ONE table".
 * ──────────────────────────────────────────────────────────────────────────── */

import type * as React from "react";

/**
 * What a step IS, at a point in time. Five named states, not a pair of booleans — `complete` and
 * `current` are not independent switches (a step you completed and came back to is both), and
 * `error`/`skipped` are answers to the same question, so they belong in one union.
 *
 * - **`incomplete`** — not reached yet, or reached and left without completing.
 * - **`current`** — where the user is now. Exactly one step per rail.
 * - **`complete`** — its `validate` passed (or the caller said so). A FACT, not a position:
 *   going back does not un-complete it.
 * - **`error`** — a live `validate` failure, or a caller-set `status: "error"`.
 * - **`skipped`** — the flow legitimately went past it. Caller-set only; position cannot know.
 */
export type StepStatus = "incomplete" | "current" | "complete" | "error" | "skipped";

/**
 * What a step's status can be OVERRIDDEN to.
 *
 * Deliberately NOT the whole {@link StepStatus} union: position already derives `incomplete`,
 * `current` and `complete`, and letting a caller write `status: "current"` would invent a second
 * owner for the one thing `useSteps` exists to hold. These two are exactly what position cannot
 * know — a step the SERVER rejected, and one the flow legitimately jumped.
 */
export type StepStatusOverride = Extract<StepStatus, "error" | "skipped">;

export interface StepItem<V extends string = string> {
  /**
   * Stable identity. **Required** — `current`, `completed`, `errors` and `visited` are all keyed
   * by it, and it is what makes the generic `V` bite (an `as const` items table narrows every
   * value-side option to the values you actually declared).
   */
  value: V;
  /** The visible name. Free text (`OPEN_BY_DESIGN`: `free-text`). */
  label: string;
  /**
   * The muted second line under the label.
   *
   * `description` is Dialog's word for a paragraph under a title, and the reference's own word —
   * not `supporting` (the listbox word, which carries a value's metadata) and not `hint` (the
   * field word, which is guidance for an input). Free text (`OPEN_BY_DESIGN`: `free-text`).
   */
  description?: string;
  /**
   * The marker glyph under `marker="icon"`. Ignored by every other `marker` value; a step with no
   * `icon` under `marker="icon"` falls back to its NUMBER rather than to an empty box.
   *
   * **Not a slot.** AGENTS §4 exempts a single-icon control's `icon` from the `leading`/`trailing`
   * rule (the `ButtonUtility` precedent) — there is one glyph, it has one position, and there is no
   * trailing counterpart to be symmetric with. It therefore does not go through `<Slot>`.
   */
  icon?: React.ReactNode;
  /** Inert: never focusable, never a valid `goTo` target, faded. */
  disabled?: boolean;
  /**
   * Overrides the derived status. **Only for what POSITION cannot know** — a step the server
   * rejected, or one the flow legitimately skipped.
   *
   * `"error"` here is STICKY: it outranks everything except a live `validate` failure and only the
   * caller can clear it. A `validate` failure is not sticky — it lives in `errors` and clears on
   * the next successful attempt.
   */
  status?: StepStatusOverride;
  /**
   * Gate LEAVING this step. Return the error message, or `null` when it passes.
   *
   * Mirrors §6's Field contract exactly: a non-empty message IMPLIES invalid. The hook never calls
   * this on entry or on render — only on a move that leaves the step (`next()`, and a forward
   * `goTo` under `navigation="linear"`), because eager validation fires async work during render
   * and paints a step red before the user has typed anything.
   */
  validate?: () => string | null | Promise<string | null>;
  /**
   * The panel body, rendered by `<StepPanel>`. A function is evaluated **lazily**, only on first
   * mount, and cached for that panel's lifetime — Tabs' proven shape.
   */
  content?: React.ReactNode | (() => React.ReactNode);
  /** Layout/spacing for THIS step's `<li>` only, merged via `cn()`. Never restyles internals. */
  className?: string;
}

/* ------------------------------------------------------------------ helpers */

/**
 * **THE status table.** Precedence, highest first:
 *
 *   1. a LIVE `validate` failure   → `"error"`
 *   2. `item.status` override      → `"error" | "skipped"`
 *   3. `completed.has(value)`      → `"complete"`
 *   4. `value === current`         → `"current"`
 *   5. otherwise                   → `"incomplete"`
 *
 * **Rung 3 outranks rung 4 deliberately**, and it is the subtle one: the CURRENT step may also be
 * complete — you finished it, then came Back. `"complete"` is the honest answer, because it is a
 * fact about the work while `"current"` is a fact about the cursor. The rail therefore asks the
 * two questions SEPARATELY (`statusOf(v)` for the fill, `steps.current === v` for the halo) and
 * draws both; see `03-rail.md` § "current AND complete".
 *
 * Rung 1 outranks rung 2 so that a caller's sticky `status: "error"` cannot mask a fresher, more
 * specific failure message the user just produced.
 */
export function resolveStepStatus<V extends string>(args: {
  value: V;
  current: V;
  completed: ReadonlySet<V>;
  errors: ReadonlyMap<V, string>;
  override?: StepStatusOverride;
}): StepStatus {
  const { value, current, completed, errors, override } = args;
  if (errors.has(value)) return "error";
  if (override) return override;
  if (completed.has(value)) return "complete";
  if (value === current) return "current";
  return "incomplete";
}

/** `value` → item. Memoised by the hook per `items` identity so lookups are not O(n) per row. */
export function buildStepMap<V extends string>(items: readonly StepItem<V>[]): ReadonlyMap<V, StepItem<V>> {
  const map = new Map<V, StepItem<V>>();
  for (const item of items) map.set(item.value, item);
  return map;
}

/** The first non-disabled item's value — the uncontrolled seed. Tabs' `items.find(…)` precedent. */
export function firstEnabledStep<V extends string>(items: readonly StepItem<V>[]): V | undefined {
  return (items.find((it) => !it.disabled) ?? items[0])?.value;
}
