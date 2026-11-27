import * as React from 'react';
import { R as RuleTexture } from './rule-BqzaIwJy.js';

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
type StepStatus = "incomplete" | "current" | "complete" | "error" | "skipped";
/**
 * What a step's status can be OVERRIDDEN to.
 *
 * Deliberately NOT the whole {@link StepStatus} union: position already derives `incomplete`,
 * `current` and `complete`, and letting a caller write `status: "current"` would invent a second
 * owner for the one thing `useSteps` exists to hold. These two are exactly what position cannot
 * know — a step the SERVER rejected, and one the flow legitimately jumped.
 */
type StepStatusOverride = Extract<StepStatus, "error" | "skipped">;
interface StepItem<V extends string = string> {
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
declare function resolveStepStatus<V extends string>(args: {
    value: V;
    current: V;
    completed: ReadonlySet<V>;
    errors: ReadonlyMap<V, string>;
    override?: StepStatusOverride;
}): StepStatus;
/** `value` → item. Memoised by the hook per `items` identity so lookups are not O(n) per row. */
declare function buildStepMap<V extends string>(items: readonly StepItem<V>[]): ReadonlyMap<V, StepItem<V>>;
/** The first non-disabled item's value — the uncontrolled seed. Tabs' `items.find(…)` precedent. */
declare function firstEnabledStep<V extends string>(items: readonly StepItem<V>[]): V | undefined;

/**
 * What stands in for each step.
 *
 * The first four are the round/rounded marker family. **`bar` is the odd member and owns its whole
 * layout**: it draws no marker at all — a 4px rule across the top of the cell (down its left, when
 * vertical) with the label beneath it — so the text goes LEFT rather than centred, the cells take a
 * real gap ({@link LIST_BAR}) because the bars themselves tile the rail, and `connector` is ignored,
 * there being nothing between two adjacent bars to draw. Per AGENTS §4 the member owns every
 * behaviour derived from it, and those behaviours live in {@link BAR} / {@link BAR_STATUS} /
 * {@link BAR_BODY} rather than being re-derived from the string anywhere else.
 */
type StepMarker = "dot" | "number" | "icon" | "featured" | "bar";
/**
 * How the run between two steps is drawn — the library-wide texture vocabulary (`src/lib/rule.ts`,
 * the same one `<Separator>` and a panel's `dividers` take) plus the named off state.
 *
 * The connector is the one host where all three read cleanly at full strength: it is a 2px bar, not
 * a hairline, so a true 3-on/3-off dash renders crisply — and `dot` takes a third px on top of that
 * ({@link CONNECTOR_WEIGHT}) so its dot has somewhere to go when the paint rect snaps.
 */
type StepConnector = RuleTexture | "none";
type StepOrientation = "horizontal" | "vertical";
type StepSize = "sm" | "md" | "lg";

interface UseStepsOptions<V extends string = string> {
    /** The steps, in order. The ONE data channel — the views have none. */
    items: readonly StepItem<V>[];
    /** Controlled current step. Checked against `items` — `NoInfer` keeps it out of inference so
     *  the union cannot widen to admit a value you never declared. */
    value?: NoInfer<V>;
    /** Uncontrolled seed, read once. @default the first non-disabled item */
    defaultValue?: NoInfer<V>;
    onValueChange?: (value: V) => void;
    /** Uncontrolled seed — how a half-finished wizard is RESTORED from storage. */
    defaultCompleted?: readonly NoInfer<V>[];
    /** Controlled completed set. A `Set` or an array — both are accepted. */
    completed?: ReadonlySet<NoInfer<V>> | readonly NoInfer<V>[];
    /** Fires with the whole new set — how a half-finished wizard is PERSISTED. */
    onCompletedChange?: (completed: ReadonlySet<V>) => void;
}
interface UseStepsResult<V extends string = string> {
    /** Echoed back — the views never get a second data channel (AGENTS §11). */
    items: readonly StepItem<V>[];
    /**
     * The id prefix both views derive their element ids from (`stepLabelId`).
     *
     * It lives HERE because the hook instance is the ONLY thing `<ProgressSteps>` and `<StepPanel>`
     * share: a `useId()` in each would give the panel's `aria-labelledby` a base the rail's label
     * never used, so every panel would point at an id that does not exist. Sharing the FUNCTION is
     * not enough — the base has to be shared too.
     */
    id: string;
    current: V;
    /** Position of `current` in `items`. `-1` only for an empty `items`. */
    currentIndex: number;
    /**
     * The current item.
     *
     * `undefined` ONLY for an empty `items` array, which is degenerate but must not crash. Typed
     * honestly rather than asserted non-null: a type that is TIGHTER than the truth is the same
     * defect as one that is looser (AGENTS §4).
     */
    currentItem: StepItem<V> | undefined;
    /** Steps whose work is done. A FACT, not a position — going Back does not shrink it. */
    completed: ReadonlySet<V>;
    /** Live `validate` failures, value → message. Distinct from a sticky `item.status: "error"`. */
    errors: ReadonlyMap<V, string>;
    /** No enabled step BEFORE `current` — i.e. `back()` would do nothing. */
    isFirst: boolean;
    /** No enabled step AFTER `current` — i.e. `next()` cannot advance. Label your button from this. */
    isLast: boolean;
    /** True while a `validate()` is in flight. Drives `<Button loading={steps.validating}>`. */
    validating: boolean;
    /**
     * Every panel value mounted at least once. Owned HERE so `mount="visited"` in `<StepPanel>` is a
     * pure read — a second visited set in the view would be a desyncable axis.
     */
    visited: ReadonlySet<V>;
    statusOf: (value: V) => StepStatus;
    /** Validates the current step, then advances. Resolves `false` if blocked or already last. */
    next: () => Promise<boolean>;
    /** Never validates. No-op at the first step. */
    back: () => void;
    /**
     * Jump to any step. A FORWARD jump validates every step it passes and lands on the first
     * failure; a BACKWARD jump never validates. Resolves `false` if it was blocked — a failed
     * validate, a `disabled` target, or a validate already in flight.
     */
    goTo: (value: V) => Promise<boolean>;
    /** Back to the initial step; empties `completed` and `errors`. KEEPS `visited`. */
    reset: () => void;
}
declare function useSteps<const V extends string>(options: UseStepsOptions<V>): UseStepsResult<V>;

interface ProgressStepsProps<V extends string = string> {
    /** The `useSteps()` instance. **Required** — an optional engine means a second state owner. */
    steps: UseStepsResult<V>;
    /**
     * What sits in each step's marker.
     *
     * `dot` and `number` need nothing from the item; `icon` and `featured` render `item.icon` and
     * fall back to the step NUMBER when it is absent (never to an empty box). A **complete** step
     * always shows a check instead — the tick is what "done" means, and it is the one thing a
     * numbered rail would otherwise have no way to say.
     *
     * **`bar` draws no marker at all** — a 4px rule across the top of each cell (down its left, when
     * vertical) with the label beneath it, left-aligned. Being its own track, it ignores `connector`.
     * @default "number"
     */
    marker?: StepMarker;
    /**
     * Show each step's label and description.
     *
     * `false` is the compact rail: markers only, hugging and centred, with the text column dropped
     * from the layout but NOT from the accessible name — a screen reader still hears
     * "<label>, step N of M". Pair it with a caption of your own if the count should be visible;
     * `useSteps()` returns `currentIndex` and `items`, so that is one line at the call site.
     * @default true
     */
    labels?: boolean;
    /** Draw the line between steps. Ignored by `marker="bar"`, which is its own track. @default "line" */
    connector?: StepConnector;
    /** @default "horizontal" */
    orientation?: StepOrientation;
    /** Marker, glyph, text and gap scale. @default "md" */
    size?: StepSize;
    /** Accessible name for the list. @default "Progress" */
    "aria-label"?: string;
    /** Layout/spacing only, merged via `cn()` — the ONE class hook. Never restyles internals. */
    className?: string;
}
declare function ProgressSteps<V extends string = string>(props: ProgressStepsProps<V>): React.JSX.Element;
declare namespace ProgressSteps {
    var displayName: string;
}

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
type StepMount = "visited" | "all" | "current";
interface StepPanelProps<V extends string = string> {
    /** The SAME `useSteps()` instance the rail reads. **Required** — one state owner. */
    steps: UseStepsResult<V>;
    /** @default "visited" */
    mount?: StepMount;
    /** Layout/spacing only, merged via `cn()` — the ONE class hook. */
    className?: string;
}
declare function StepPanel<V extends string = string>(props: StepPanelProps<V>): React.JSX.Element;
declare namespace StepPanel {
    var displayName: string;
}

export { ProgressSteps, type ProgressStepsProps, type StepConnector, type StepItem, type StepMarker, type StepMount, type StepOrientation, StepPanel, type StepPanelProps, type StepSize, type StepStatus, type StepStatusOverride, type UseStepsOptions, type UseStepsResult, buildStepMap, firstEnabledStep, resolveStepStatus, useSteps };
