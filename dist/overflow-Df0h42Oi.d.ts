/**
 * How a control's label behaves when it is wider than the box that holds it.
 *
 * ONE union, not a pair of booleans. `wrap` and `truncate` are mutually exclusive answers to a
 * single question, and the two-boolean spelling could express the contradiction (`wrap truncate`)
 * — so every component that had it also shipped a dev-warn to police the state the type allowed.
 * A union deletes the illegal state instead of reporting it, and lets the default be a real member
 * (`Button` defaults to `truncate`, which a `truncate?: boolean = true` could not spell without
 * `wrap` having to silently cancel it). See `docs/type-safety-policy.md` § mutually-exclusive.
 *
 * - **`truncate`** — one line, clipped with an ellipsis. Only fires when the box is actually
 *   BOUNDED (see {@link overflowClasses} `shrinkRoot`); unbounded, the control still sizes to its
 *   content, so this is a safe default rather than a behaviour change.
 * - **`wrap`** — the label breaks onto multiple lines, **left-aligned** (`text-left`). The box grows;
 *   leading/trailing slots stay vertically centred against the whole multi-line block. `break-words`
 *   so an unbreakable token (a URL, an id) still breaks instead of overflowing onto the slots.
 *   Unlike `truncate` this needs NO explicit width bound: a shrink-to-fit inline-flex box already
 *   wraps against the space available to it.
 *
 *   The alignment lives HERE, not in each host, so the whole library wraps the same way. Every host
 *   centres its single-line content (`justify-center`), and inheriting that for a multi-line block
 *   gives a ragged centred paragraph — worse to read, and it made a wrapped `Tag` disagree with a
 *   wrapped `Button`. `text-left` only affects the label span, so the SLOTS stay centred.
 * - **`visible`** — no wrap, no clip: the label keeps its intrinsic width and overflows the box.
 *   The pre-union behaviour, now opt-in.
 */
type OverflowMode = "truncate" | "wrap" | "visible";

export type { OverflowMode as O };
