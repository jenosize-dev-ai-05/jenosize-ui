import { act, configure, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { resolveStepStatus, type StepItem } from "./steps";
import { useSteps, type UseStepsOptions } from "./use-steps";

/* The state layer's contract, asserted WITHOUT rendering a rail.
 *
 * The invariants here are the ones that actually bite in a wizard: work that un-completes itself
 * when you go Back, a step that stays ticked after it stopped passing, and a slow validation that
 * lands the user somewhere they did not ask to be. */

type Ids = "one" | "two" | "three";

const STEPS = [
  { value: "one", label: "One" },
  { value: "two", label: "Two" },
  { value: "three", label: "Three" },
] as const satisfies readonly StepItem<Ids>[];

function setup(overrides: Partial<UseStepsOptions<Ids>> = {}) {
  return renderHook((props: Partial<UseStepsOptions<Ids>>) => useSteps<Ids>({ items: STEPS as readonly StepItem<Ids>[], ...props }), {
    initialProps: overrides,
  });
}

/** A set as a stable, comparable list. One disable here instead of at every assertion below. */
// eslint-disable-next-line unicorn/no-array-sort -- `toSorted` needs ES2023; the lib target is ES2021
const sorted = (set: Iterable<string>) => [...set].sort((a, b) => a.localeCompare(b));

/** A promise plus its resolver, so a test can hold a `validate` open and assert mid-flight. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  // eslint-disable-next-line unicorn/prefer-promise-with-resolvers -- `Promise.withResolvers` needs ES2024; the lib target is ES2021
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

afterEach(() => configure({ reactStrictMode: false }));

describe("useSteps — completion is a fact, not a position", () => {
  it("1 · going back does NOT un-complete work", async () => {
    const { result } = setup();

    await act(async () => void (await result.current.next())); // one → two
    await act(async () => void (await result.current.next())); // two → three
    expect(sorted(result.current.completed)).toEqual(["one", "two"]);

    await act(async () => void (await result.current.goTo("one")));

    expect(result.current.current).toBe("one");
    expect(sorted(result.current.completed)).toEqual(["one", "two"]);
  });

  it("2 · a failed validate REMOVES the step from completed", async () => {
    let fails = false;
    const items: StepItem<Ids>[] = [
      { value: "one", label: "One" },
      { value: "two", label: "Two", validate: () => (fails ? "Nope" : null) },
      { value: "three", label: "Three" },
    ];
    const { result } = setup({ items });

    await act(async () => void (await result.current.next())); // one → two
    await act(async () => void (await result.current.next())); // two → three, passes
    expect(sorted(result.current.completed)).toEqual(["one", "two"]);

    fails = true;
    await act(async () => void (await result.current.goTo("two")));
    await act(async () => void (await result.current.next())); // two fails now

    expect(result.current.current).toBe("two");
    expect(sorted(result.current.completed)).toEqual(["one"]);
    expect(result.current.errors.get("two")).toBe("Nope");
  });

  it("3 · a passing validate clears the prior error", async () => {
    let fails = true;
    const items: StepItem<Ids>[] = [
      { value: "one", label: "One", validate: () => (fails ? "Nope" : null) },
      { value: "two", label: "Two" },
      { value: "three", label: "Three" },
    ];
    const { result } = setup({ items });

    await act(async () => void (await result.current.next()));
    expect(result.current.errors.get("one")).toBe("Nope");

    fails = false;
    await act(async () => void (await result.current.next()));

    expect(result.current.errors.size).toBe(0);
    expect(sorted(result.current.completed)).toEqual(["one"]);
    expect(result.current.current).toBe("two");
  });
});

describe("useSteps — moving", () => {
  it("4 · next() resolves false and does not move when blocked", async () => {
    const items: StepItem<Ids>[] = [
      { value: "one", label: "One", validate: () => "Fix me" },
      { value: "two", label: "Two" },
      { value: "three", label: "Three" },
    ];
    const { result } = setup({ items });

    let moved: boolean | undefined;
    await act(async () => {
      moved = await result.current.next();
    });

    expect(moved).toBe(false);
    expect(result.current.current).toBe("one");
  });

  it("5 · next() at the last step resolves false and does not throw", async () => {
    const { result } = setup({ defaultValue: "three" });

    let moved: boolean | undefined;
    await act(async () => {
      moved = await result.current.next();
    });

    expect(moved).toBe(false);
    expect(result.current.current).toBe("three");
    expect(result.current.isLast).toBe(true);
  });

  it("6 · back() never validates", async () => {
    const validate = vi.fn(() => {
      throw new Error("back must not call me");
    });
    const items: StepItem<Ids>[] = [
      { value: "one", label: "One" },
      { value: "two", label: "Two", validate },
      { value: "three", label: "Three" },
    ];
    const { result } = setup({ items, defaultValue: "two" });

    act(() => result.current.back());

    expect(result.current.current).toBe("one");
    expect(validate).not.toHaveBeenCalled();
  });

  /* ── goTo, the only way to skip ahead ─────────────────────────────────────
   *
   * The rail is read-only, so `goTo` is not a click handler any more — it is the app's own escape
   * hatch, and these five pin the whole contract: forward validates, backward does not, a disabled
   * target is refused, and asking for where you already are is satisfied rather than blocked. */

  it("7 · goTo(later) validates every step it passes and lands on the first failure", async () => {
    const twoValidate = vi.fn(() => "Broken");
    const items: StepItem<Ids>[] = [
      { value: "one", label: "One" },
      { value: "two", label: "Two", validate: twoValidate },
      { value: "three", label: "Three" },
    ];
    /* Deliberately NOT seeded complete. The walk is unconditional now, so a jump into work that was
     * never done is exactly the case that has to be caught: the user asked for "three" and is put
     * on "two", the step that needs them. */
    const { result } = setup({ items });

    let jumped: boolean | undefined;
    await act(async () => {
      jumped = await result.current.goTo("three");
    });

    expect(jumped).toBe(false);
    expect(twoValidate).toHaveBeenCalledTimes(1);
    expect(result.current.current).toBe("two");
    expect(result.current.errors.get("two")).toBe("Broken");
  });

  it("8 · goTo(later) with everything passing lands on the target and completes what it passed", async () => {
    const { result } = setup();

    let jumped: boolean | undefined;
    await act(async () => {
      jumped = await result.current.goTo("three");
    });

    expect(jumped).toBe(true);
    expect(result.current.current).toBe("three");
    expect(sorted(result.current.completed)).toEqual(["one", "two"]);
  });

  it("9 · goTo(earlier) never validates — going back is always available", async () => {
    const validate = vi.fn(() => "Would block");
    const items: StepItem<Ids>[] = [
      { value: "one", label: "One" },
      { value: "two", label: "Two", validate },
      { value: "three", label: "Three" },
    ];
    const { result } = setup({ items, defaultValue: "three" });

    let jumped: boolean | undefined;
    await act(async () => {
      jumped = await result.current.goTo("one");
    });

    expect(jumped).toBe(true);
    expect(result.current.current).toBe("one");
    expect(validate).not.toHaveBeenCalled();
  });

  it("10 · goTo refuses a DISABLED target, but jumps straight PAST one", async () => {
    const items: StepItem<Ids>[] = [
      { value: "one", label: "One" },
      { value: "two", label: "Two", disabled: true },
      { value: "three", label: "Three" },
    ];
    const { result } = setup({ items });

    let jumped: boolean | undefined;
    await act(async () => {
      jumped = await result.current.goTo("two");
    });

    expect(jumped).toBe(false);
    expect(result.current.current).toBe("one");

    // The walk SKIPS a disabled step rather than stopping on it — same rule as `next()`/`back()`.
    await act(async () => {
      jumped = await result.current.goTo("three");
    });

    expect(jumped).toBe(true);
    expect(result.current.current).toBe("three");
  });

  it("11 · goTo(current) resolves true and validates nothing — satisfied, not blocked", async () => {
    const validate = vi.fn(() => "Would block");
    const items: StepItem<Ids>[] = [
      { value: "one", label: "One", validate },
      { value: "two", label: "Two" },
      { value: "three", label: "Three" },
    ];
    const { result } = setup({ items });

    let jumped: boolean | undefined;
    await act(async () => {
      jumped = await result.current.goTo("one");
    });

    expect(jumped).toBe(true);
    expect(result.current.current).toBe("one");
    expect(validate).not.toHaveBeenCalled();
  });
});

describe("useSteps — async", () => {
  it("12 · validating is true across an async validate and false after", async () => {
    const gate = deferred<string | null>();
    const items: StepItem<Ids>[] = [
      { value: "one", label: "One", validate: () => gate.promise },
      { value: "two", label: "Two" },
      { value: "three", label: "Three" },
    ];
    const { result } = setup({ items });

    let move!: Promise<boolean>;
    act(() => {
      move = result.current.next();
    });
    expect(result.current.validating).toBe(true);

    await act(async () => {
      gate.resolve(null);
      await move;
    });

    expect(result.current.validating).toBe(false);
    expect(result.current.current).toBe("two");
  });

  it("13 · two concurrent next() calls do not double-commit", async () => {
    const gate = deferred<string | null>();
    const validate = vi.fn(() => gate.promise);
    const items: StepItem<Ids>[] = [
      { value: "one", label: "One", validate },
      { value: "two", label: "Two" },
      { value: "three", label: "Three" },
    ];
    const { result } = setup({ items });

    let first!: Promise<boolean>;
    let second!: Promise<boolean>;
    act(() => {
      first = result.current.next();
      second = result.current.next();
    });

    await act(async () => {
      gate.resolve(null);
      await Promise.all([first, second]);
    });

    expect(validate).toHaveBeenCalledTimes(1);
    expect(await second).toBe(false);
    expect(result.current.current).toBe("two"); // advanced ONE step, not two
  });

  it("13b · a validate that settles after the user pressed Back records but does not move", async () => {
    const gate = deferred<string | null>();
    const items: StepItem<Ids>[] = [
      { value: "one", label: "One" },
      { value: "two", label: "Two", validate: () => gate.promise },
      { value: "three", label: "Three" },
    ];
    const { result } = setup({ items, defaultValue: "two" });

    let move!: Promise<boolean>;
    act(() => {
      move = result.current.next();
    });
    act(() => result.current.back()); // the escape hatch, mid-flight

    let moved: boolean | undefined;
    await act(async () => {
      gate.resolve(null);
      moved = await move;
    });

    expect(moved).toBe(false);
    expect(result.current.current).toBe("one"); // Back won
    expect(result.current.completed.has("two")).toBe(true); // …but the result was still recorded
  });

  it("14 · a settle after unmount does not set state", async () => {
    const warn = vi.spyOn(console, "error").mockImplementation(() => {});
    const gate = deferred<string | null>();
    const items: StepItem<Ids>[] = [
      { value: "one", label: "One", validate: () => gate.promise },
      { value: "two", label: "Two" },
      { value: "three", label: "Three" },
    ];
    const { result, unmount } = setup({ items });

    let move!: Promise<boolean>;
    act(() => {
      move = result.current.next();
    });
    unmount();

    await act(async () => {
      gate.resolve(null);
      await move;
    });

    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it("14b · an async validate survives StrictMode's double mount", async () => {
    /* `configure({ reactStrictMode })` and NOT a `<StrictMode>` wrapper: the wrapper renders the
     * hook under it, but only this flag makes testing-library's own mount double up — which is
     * what latches a cleanup-only `mounted` ref to false forever. */
    configure({ reactStrictMode: true });

    const gate = deferred<string | null>();
    const items: StepItem<Ids>[] = [
      { value: "one", label: "One", validate: () => gate.promise },
      { value: "two", label: "Two" },
      { value: "three", label: "Three" },
    ];
    const { result } = setup({ items });

    let move!: Promise<boolean>;
    act(() => {
      move = result.current.next();
    });

    await act(async () => {
      gate.resolve(null);
      await move;
    });

    expect(result.current.current).toBe("two");
    expect(result.current.validating).toBe(false);
  });
});

describe("useSteps — status", () => {
  it("15 · statusOf precedence: live error > override > complete > current > incomplete", async () => {
    const items: StepItem<Ids>[] = [
      { value: "one", label: "One", validate: () => "Live" },
      { value: "two", label: "Two", status: "skipped" },
      { value: "three", label: "Three" },
    ];
    const { result } = setup({ items, defaultCompleted: ["two", "three"] });

    // rung 5 — nothing known
    expect(result.current.statusOf("one")).toBe("current");

    await act(async () => void (await result.current.next())); // one fails

    expect(result.current.statusOf("one")).toBe("error"); // rung 1 beats rung 4 (current)
    expect(result.current.statusOf("two")).toBe("skipped"); // rung 2 beats rung 3 (complete)
    expect(result.current.statusOf("three")).toBe("complete"); // rung 3

    // …and the pure table itself, one assertion per rung.
    const base = { current: "one" as Ids, completed: new Set<Ids>(["one"]), errors: new Map<Ids, string>() };
    expect(resolveStepStatus({ ...base, value: "one", errors: new Map([["one", "x"]]) })).toBe("error");
    expect(resolveStepStatus({ ...base, value: "one", override: "skipped" })).toBe("skipped");
    expect(resolveStepStatus({ ...base, value: "one" })).toBe("complete");
    expect(resolveStepStatus({ ...base, value: "one", completed: new Set<Ids>() })).toBe("current");
    expect(resolveStepStatus({ ...base, value: "two", completed: new Set<Ids>() })).toBe("incomplete");
  });

  it("16 · a step that is BOTH current and complete resolves 'complete' — and is still current", async () => {
    const { result } = setup();

    await act(async () => void (await result.current.next())); // one completes, now on two
    await act(async () => void (await result.current.goTo("one")));

    expect(result.current.statusOf("one")).toBe("complete");
    expect(result.current.current).toBe("one"); // the rail draws the halo from THIS, separately
  });
});

describe("useSteps — controlled / uncontrolled", () => {
  it("17 · controlled value never self-mutates", async () => {
    const onValueChange = vi.fn();
    const { result } = setup({ value: "one", onValueChange });

    await act(async () => void (await result.current.next()));

    expect(result.current.current).toBe("one");
    expect(onValueChange).toHaveBeenCalledWith("two");
  });

  it("18 · controlled completed never self-mutates", async () => {
    const onCompletedChange = vi.fn();
    const { result } = setup({ completed: [], onCompletedChange });

    await act(async () => void (await result.current.next()));

    expect(result.current.completed.size).toBe(0);
    expect(sorted(onCompletedChange.mock.calls[0]![0] as Iterable<string>)).toEqual(["one"]);
  });

  it("19 · defaultValue seeds once, then is ignored", () => {
    const { result, rerender } = setup({ defaultValue: "two" });
    expect(result.current.current).toBe("two");

    rerender({ defaultValue: "three" });

    expect(result.current.current).toBe("two");
  });

  it("20 · defaultValue defaults to the first NON-DISABLED item", () => {
    const items: StepItem<Ids>[] = [
      { value: "one", label: "One", disabled: true },
      { value: "two", label: "Two" },
      { value: "three", label: "Three" },
    ];
    const { result } = setup({ items });

    expect(result.current.current).toBe("two");
    expect(result.current.isFirst).toBe(true); // nothing ENABLED before it
  });

  it("21 · a new items identity does not reset current or completed", async () => {
    const { result, rerender } = setup();

    await act(async () => void (await result.current.next()));
    expect(result.current.current).toBe("two");

    rerender({ items: [...STEPS] }); // same values, new array identity

    expect(result.current.current).toBe("two");
    expect(sorted(result.current.completed)).toEqual(["one"]);
  });

  it("22 · completed/errors entries for a REMOVED value are dropped when the flow changes", async () => {
    const onCompletedChange = vi.fn();
    const { result, rerender } = setup({ onCompletedChange });

    await act(async () => void (await result.current.next())); // completes one
    await act(async () => void (await result.current.next())); // completes two
    expect(sorted(result.current.completed)).toEqual(["one", "two"]);

    // `two` leaves the flow entirely — the persisted set must not keep carrying it.
    await act(async () => {
      rerender({ items: STEPS.filter((it) => it.value !== "two") as unknown as readonly StepItem<Ids>[], onCompletedChange });
    });

    expect(sorted(result.current.completed)).toEqual(["one"]);
    expect(sorted(onCompletedChange.mock.calls.at(-1)![0] as Iterable<string>)).toEqual(["one"]);
  });

  it("22b · …and an error on a removed step goes with it", async () => {
    const items: StepItem<Ids>[] = [
      { value: "one", label: "One" },
      { value: "two", label: "Two", validate: () => "Bad" },
      { value: "three", label: "Three" },
    ];
    const { result, rerender } = setup({ items, defaultValue: "two" });

    await act(async () => void (await result.current.next()));
    expect(result.current.errors.get("two")).toBe("Bad");

    await act(async () => {
      rerender({ items: items.filter((it) => it.value !== "two"), defaultValue: "two" });
    });

    expect(result.current.errors.size).toBe(0);
  });

  it("23 · reset() clears current/completed/errors but KEEPS visited", async () => {
    const { result } = setup();

    await act(async () => void (await result.current.next()));
    await act(async () => void (await result.current.next()));
    expect(sorted(result.current.visited)).toEqual(["one", "three", "two"]);

    act(() => result.current.reset());

    expect(result.current.current).toBe("one");
    expect(result.current.completed.size).toBe(0);
    expect(result.current.errors.size).toBe(0);
    expect(sorted(result.current.visited)).toEqual(["one", "three", "two"]);
  });

  it("24 · visited grows monotonically and includes the initial step", async () => {
    const { result } = setup({ defaultValue: "two" });

    expect(sorted(result.current.visited)).toEqual(["two"]);

    await act(async () => void (await result.current.next()));
    expect(sorted(result.current.visited)).toEqual(["three", "two"]);

    await act(async () => void (await result.current.goTo("two")));
    expect(sorted(result.current.visited)).toEqual(["three", "two"]); // never shrinks
  });
});
