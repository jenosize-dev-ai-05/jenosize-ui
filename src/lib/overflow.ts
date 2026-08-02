import { cn } from "./cn";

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
export type OverflowMode = "truncate" | "wrap" | "visible";

/** Class pair for one {@link OverflowMode} — the root box and the label span. */
export interface OverflowClasses {
  /** Goes on the control's own root (the flex box holding slots + label). */
  root: string;
  /** Goes on the label span. Empty for `visible`, which needs no wrapper at all. */
  label: string;
}

/**
 * The ONE table mapping a mode to its classes — every consumer reads it here rather than
 * re-deriving `whitespace-nowrap` / `truncate` / `break-words` locally.
 *
 * `shrinkRoot` decides whether the ROOT may shrink below its content when it is a flex item
 * (`min-w-0` kills the `min-width: auto` content floor). It is **opt-in per component, not per
 * mode**, because it is the difference between a safe default and a layout change:
 *
 * - A control whose overflow is **opt-in** (`Badge`, `Tag` — default `visible`) passes
 *   `shrinkRoot: true`. Writing `overflow="truncate"` on a pill in a flex row is a request to
 *   shrink, and without it the mode would never fire there.
 * - A control that **defaults** to a clipping mode (`Button`) passes `shrinkRoot: false`. Making
 *   every button shrinkable would ellipsize labels in any row that is merely tight — a real visual
 *   regression, and the exact flag that made a `<Button>` collapse to its container and paint its
 *   label outside its own background. Bounded callers opt in with `className="min-w-0"` (layout
 *   only, so it is a legal `className` per the house rules).
 */
export function overflowClasses(mode: OverflowMode, opts?: { shrinkRoot?: boolean }): OverflowClasses {
  const shrinkRoot = opts?.shrinkRoot ?? true;
  return {
    root: cn(mode !== "wrap" && "whitespace-nowrap", shrinkRoot && mode !== "visible" && "min-w-0"),
    label: mode === "visible" ? "" : cn("min-w-0", mode === "wrap" ? "text-left break-words" : "truncate"),
  };
}

/** Whether the mode needs a label WRAPPER span at all (`visible` renders the label bare). */
export function overflowBounded(mode: OverflowMode): boolean {
  return mode !== "visible";
}
