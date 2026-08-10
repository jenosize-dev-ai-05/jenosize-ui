import * as React from "react";

import { buildStepMap, firstEnabledStep, resolveStepStatus, type StepItem, type StepStatus } from "./steps";

/* ────────────────────────────────────────────────────────────────────────────
 * useSteps — the state layer, and the ONLY channel `<ProgressSteps>` and `<StepPanel>` read.
 *
 * Same posture as `useTable()` / `useTree()`: an exclusive engine hook plus dumb-ish views.
 * `<ProgressSteps steps={steps}>` takes no `items` and no `value` of its own, because a second
 * channel means props that are silently dead and duplicates that can disagree
 * (docs/api-policy.md § one state owner, enforced by `pnpm state:check`).
 *
 * The step changes from CODE ONLY — `next()` / `back()` / `goTo()`. The rail is a read-only
 * indicator with no interactive element in it at all, so there is no `navigation` mode to pick and
 * no `reachable` set to derive: nothing on screen can be clicked, so nothing needs to say what a
 * click may target.
 *
 * FOUR stateful axes is what earns a hook here — current, completed, errors, and in-flight
 * validation — and, as with Tree, the invariants that fall out of their INTERACTIONS are the
 * reason this is a file rather than a pile of props:
 *
 *   1. going Back does NOT un-complete work. `completed` is a real Set of facts, not a position
 *      derivation — that is the classic stepper bug and the whole reason the Set exists.
 *   2. a FAILED `validate` removes its step from `completed`, so a wizard cannot be finished with
 *      a step that stopped passing.
 *   3. a validate that settles after the user navigated away records its RESULT but does not MOVE
 *      anyone — otherwise a slow Continue overrides a Back the user pressed meanwhile.
 *   4. `completed` / `errors` entries for a value that left `items` are dropped on the next
 *      commit, so a persisted set can never grow unbounded.
 *   5. `visited` is derived-then-persisted, so `mount="visited"` is correct on the very render
 *      the step changes — a one-frame gap there is a panel that flashes empty.
 * ──────────────────────────────────────────────────────────────────────────── */

export interface UseStepsOptions<V extends string = string> {
  /** The steps, in order. The ONE data channel — the views have none. */
  items: readonly StepItem<V>[];

  /* ── current step ───────────────────────────────────────────────────────── */

  /** Controlled current step. Checked against `items` — `NoInfer` keeps it out of inference so
   *  the union cannot widen to admit a value you never declared. */
  value?: NoInfer<V>;
  /** Uncontrolled seed, read once. @default the first non-disabled item */
  defaultValue?: NoInfer<V>;
  onValueChange?: (value: V) => void;

  /* ── completed set ──────────────────────────────────────────────────────── */

  /** Uncontrolled seed — how a half-finished wizard is RESTORED from storage. */
  defaultCompleted?: readonly NoInfer<V>[];
  /** Controlled completed set. A `Set` or an array — both are accepted. */
  completed?: ReadonlySet<NoInfer<V>> | readonly NoInfer<V>[];
  /** Fires with the whole new set — how a half-finished wizard is PERSISTED. */
  onCompletedChange?: (completed: ReadonlySet<V>) => void;
}

export interface UseStepsResult<V extends string = string> {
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

/* ------------------------------------------------------------------ helpers */

const EMPTY_SET: ReadonlySet<never> = new Set();
const EMPTY_MAP: ReadonlyMap<never, never> = new Map<never, never>();

/* Stable identities, so an empty `completed`/`errors` is the SAME object across renders and the
 * memos downstream of it don't invalidate for nothing. */
const emptySet = <V extends string>() => EMPTY_SET as ReadonlySet<V>;
const emptyMap = <V extends string>() => EMPTY_MAP as unknown as ReadonlyMap<V, string>;

/** Accept a `Set` OR an array on every set-shaped option — `useTable`'s ergonomic, copied. */
const toSet = <V extends string>(v: ReadonlySet<V> | readonly V[] | undefined): ReadonlySet<V> | undefined =>
  v === undefined ? undefined : v instanceof Set ? v : new Set(v as readonly V[]);

/* ---------------------------------------------------------------------- hook */

export function useSteps<const V extends string>(options: UseStepsOptions<V>): UseStepsResult<V> {
  const { items, onValueChange, onCompletedChange } = options;

  const id = React.useId();
  const stepMap = React.useMemo(() => buildStepMap(items), [items]);

  /* The seed is read ONCE (a lazy initializer), which is what makes `defaultValue` a seed rather
   * than a late-binding prop — invariant 19. */
  const [valueState, setValueState] = React.useState<V>(() => options.defaultValue ?? firstEnabledStep(items) ?? ("" as V));

  /* A `current` that no longer exists in `items` would leave the rail with nothing marked and
   * `currentItem` undefined on a NON-empty list. Falling back to the first enabled step keeps the
   * component coherent through a data reload that dropped the step the user was on. */
  const requested = options.value ?? valueState;
  const current = stepMap.has(requested) ? requested : (firstEnabledStep(items) ?? requested);

  const controlledCompleted = toSet(options.completed);
  const [completedState, setCompletedState] = React.useState<ReadonlySet<V>>(() => toSet(options.defaultCompleted) ?? emptySet<V>());
  const completed = controlledCompleted ?? completedState;

  const [errors, setErrors] = React.useState<ReadonlyMap<V, string>>(() => emptyMap<V>());
  const [validating, setValidating] = React.useState(false);

  /* ── the commit baselines ──────────────────────────────────────────────────
   * Every mutation copies from the LAST COMMIT, never from the rendered value. Two writes in one
   * tick otherwise both start from the same rendered snapshot and the second silently discards the
   * first — Tree shipped exactly that bug (`*` expanded one sibling and dropped the rest).
   * Re-synced on every render, so drift is bounded to a single tick even for a controlled caller
   * that ignores the change callback. */
  const latestValue = React.useRef(current);
  latestValue.current = current;
  const latestCompleted = React.useRef(completed);
  latestCompleted.current = completed;
  const latestErrors = React.useRef(errors);
  latestErrors.current = errors;
  const stepMapRef = React.useRef(stepMap);
  stepMapRef.current = stepMap;

  /* Guards a move that is already awaiting user code. Synchronous (a ref, not the `validating`
   * state) because two `next()` calls in ONE tick must not both commit, and state would not have
   * re-rendered between them. */
  const busy = React.useRef(false);

  /* Set true on MOUNT as well as false on cleanup. A cleanup-only guard latches `false` on
   * StrictMode's first cleanup and never comes back, so every async settle after it is dropped —
   * invisible to any test that does not run `configure({ reactStrictMode: true })`. */
  const mounted = React.useRef(true);
  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const commitValue = React.useCallback(
    (next: V) => {
      latestValue.current = next;
      if (options.value === undefined) setValueState(next);
      onValueChange?.(next);
    },
    [onValueChange, options.value]
  );

  const commitCompleted = React.useCallback(
    (next: ReadonlySet<V>) => {
      // Drop values that left `items`. `completed` survives a data reload on purpose, but a set
      // that only ever GREW would accumulate every step of every version of the flow, and a
      // persisted copy of it would never shrink.
      let pruned = next;
      for (const v of next) {
        if (!stepMapRef.current.has(v)) {
          pruned = new Set([...next].filter((candidate) => stepMapRef.current.has(candidate)));
          break;
        }
      }
      latestCompleted.current = pruned;
      if (controlledCompleted === undefined) setCompletedState(pruned);
      onCompletedChange?.(pruned);
    },
    [controlledCompleted, onCompletedChange]
  );

  const commitErrors = React.useCallback((next: ReadonlyMap<V, string>) => {
    let pruned = next;
    for (const v of next.keys()) {
      if (!stepMapRef.current.has(v)) {
        pruned = new Map([...next].filter(([candidate]) => stepMapRef.current.has(candidate)));
        break;
      }
    }
    latestErrors.current = pruned;
    setErrors(pruned);
  }, []);

  /* Prune the moment the FLOW changes, not merely on the next commit.
   *
   * `commitCompleted` / `commitErrors` already drop dead values, but that is opportunistic: both
   * are guarded (a step that is already complete re-validates without committing), so a set could
   * carry a removed value indefinitely — and the whole point of the invariant is that a PERSISTED
   * set never accumulates every step of every version of the flow. Keyed on `stepMap` identity, so
   * it costs one pass per data reload and nothing per render. */
  React.useEffect(() => {
    const done = latestCompleted.current;
    if ([...done].some((v) => !stepMap.has(v))) commitCompleted(done);
    const errs = latestErrors.current;
    // eslint-disable-next-line unicorn/prefer-iterator-to-array -- `Iterator#toArray` needs ES2025; the lib target is ES2021
    if ([...errs.keys()].some((v) => !stepMap.has(v))) commitErrors(errs);
  }, [stepMap, commitCompleted, commitErrors]);

  /* ── visited ───────────────────────────────────────────────────────────────
   * DERIVED for this render, then persisted by the effect. Reading it from state alone would leave
   * `mount="visited"` one frame behind on the render `current` changes — a panel that flashes
   * empty on every advance. The effect only fires on a step's FIRST visit. */
  const [visitedState, setVisitedState] = React.useState<ReadonlySet<V>>(() => new Set<V>(current ? [current] : []));
  const visited = React.useMemo<ReadonlySet<V>>(
    () => (visitedState.has(current) ? visitedState : new Set<V>([...visitedState, current])),
    [visitedState, current]
  );
  React.useEffect(() => {
    if (visitedState !== visited) setVisitedState(visited);
  }, [visited, visitedState]);

  /* ── validation ─────────────────────────────────────────────────────────── */

  /**
   * Run one step's `validate` and record the outcome. Resolves whether the step PASSED.
   *
   * A `validate` that THROWS is out of contract, so the rejection propagates to the caller rather
   * than being laundered into a red step — swallowing it would hide a bug in the caller's own code
   * behind a plausible-looking validation failure. The `validating` flag and the busy guard are
   * still released, because a stuck spinner would be a second, worse failure.
   */
  const attempt = React.useCallback(
    async (value: V): Promise<boolean> => {
      const fn = stepMapRef.current.get(value)?.validate;

      const pass = () => {
        const base = latestCompleted.current;
        if (!base.has(value)) commitCompleted(new Set(base).add(value));
        const errs = latestErrors.current;
        if (errs.has(value)) {
          const next = new Map(errs);
          next.delete(value);
          commitErrors(next);
        }
      };

      if (!fn) {
        pass();
        return true;
      }

      let message: string | null;
      setValidating(true);
      try {
        message = await fn();
      } finally {
        if (mounted.current) setValidating(false);
      }
      if (!mounted.current) return false;

      if (message == null || message === "") {
        pass();
        return true;
      }

      // A failure REMOVES the step from `completed` (invariant 2): a step that stopped passing is
      // not done, and leaving it ticked is how a wizard gets finished with broken data.
      const base = latestCompleted.current;
      if (base.has(value)) {
        const next = new Set(base);
        next.delete(value);
        commitCompleted(next);
      }
      commitErrors(new Map(latestErrors.current).set(value, message));
      return false;
    },
    [commitCompleted, commitErrors]
  );

  /* ── navigation ─────────────────────────────────────────────────────────── */

  const enabledAfter = React.useCallback(
    (value: V): V | undefined => {
      const idx = items.findIndex((it) => it.value === value);
      if (idx === -1) return undefined;
      return items.slice(idx + 1).find((it) => !it.disabled)?.value;
    },
    [items]
  );

  const enabledBefore = React.useCallback(
    (value: V): V | undefined => {
      const idx = items.findIndex((it) => it.value === value);
      if (idx === -1) return undefined;
      // A backwards loop rather than `.reverse().find()` (which mutates the copy) or `findLast`
      // (ES2023; the lib target is ES2021) — and it stops at the first hit either way.
      for (let i = idx - 1; i >= 0; i--) {
        const candidate = items[i];
        if (candidate && !candidate.disabled) return candidate.value;
      }
      return undefined;
    },
    [items]
  );

  const next = React.useCallback(async (): Promise<boolean> => {
    if (busy.current) return false;
    const from = latestValue.current;
    // Disabled steps are SKIPPED, not landed on: an inert step is never a valid `goTo` target
    // either, so advancing onto one would strand the user with no way forward but the Back button.
    const target = enabledAfter(from);
    if (target === undefined) return false; // last step — resolves false and does nothing

    busy.current = true;
    try {
      const ok = await attempt(from);
      if (!ok) return false;
      // The user may have pressed Back while the validate was in flight. Record the result (done
      // above), but do NOT move them: a slow Continue must never override a deliberate Back.
      if (latestValue.current !== from) return false;
      commitValue(target);
      return true;
    } finally {
      busy.current = false;
    }
  }, [attempt, commitValue, enabledAfter]);

  const back = React.useCallback(() => {
    // Deliberately NOT blocked by `busy`: Back never validates, so it is the escape hatch from a
    // slow validation. The in-flight `next()` re-checks `latestValue` before it moves anyone.
    const prev = enabledBefore(latestValue.current);
    if (prev === undefined) return;
    commitValue(prev);
  }, [commitValue, enabledBefore]);

  const goTo = React.useCallback(
    async (value: V): Promise<boolean> => {
      if (busy.current) return false;
      const from = latestValue.current;
      if (value === from) return true; // already there — satisfied, not blocked
      // A disabled step is never a valid target, matching `next()`/`back()`, which SKIP over one
      // rather than land on it. This is the one veto `goTo` keeps: everything else it will attempt.
      if (stepMap.get(value)?.disabled) return false;

      const fromIdx = items.findIndex((it) => it.value === from);
      const toIdx = items.findIndex((it) => it.value === value);

      /* A FORWARD jump validates every step it PASSES; a backward one never does.
       *
       * That asymmetry is the whole wizard guarantee, and it is why `goTo` is safe to expose as the
       * only way to skip ahead: "completed 1-2-3, went back to 1, now jump to 3" re-validates 1 and
       * 2 on the way, stops at the first failure and LANDS there, so the user is put on the step
       * that needs them rather than on the one they asked for. */
      if (toIdx > fromIdx && fromIdx !== -1) {
        busy.current = true;
        try {
          for (let i = fromIdx; i < toIdx; i++) {
            const step = items[i];
            if (!step || step.disabled) continue;
            const ok = await attempt(step.value);
            if (!ok) {
              if (latestValue.current === from) commitValue(step.value);
              return false;
            }
            if (latestValue.current !== from) return false; // navigated away mid-walk
          }
          commitValue(value);
          return true;
        } finally {
          busy.current = false;
        }
      }

      commitValue(value);
      return true;
    },
    [attempt, commitValue, items, stepMap]
  );

  const reset = React.useCallback(() => {
    commitValue(options.defaultValue ?? firstEnabledStep(items) ?? ("" as V));
    commitCompleted(emptySet<V>());
    commitErrors(emptyMap<V>());
    // `visited` is deliberately KEPT: remounting a wizard from scratch should not re-mount every
    // panel it had already built, and a lazy `content` thunk must not re-run for a step the user
    // has genuinely seen. `mount="current"` drops its own thunk cache instead (StepPanel).
  }, [commitCompleted, commitErrors, commitValue, items, options.defaultValue]);

  const statusOf = React.useCallback(
    (value: V): StepStatus => resolveStepStatus({ value, current, completed, errors, override: stepMap.get(value)?.status }),
    [completed, current, errors, stepMap]
  );

  const currentIndex = items.findIndex((it) => it.value === current);

  return {
    items,
    id,
    current,
    currentIndex,
    currentItem: stepMap.get(current),
    completed,
    errors,
    isFirst: enabledBefore(current) === undefined,
    isLast: enabledAfter(current) === undefined,
    validating,
    visited,
    statusOf,
    next,
    back,
    goTo,
    reset,
  };
}
