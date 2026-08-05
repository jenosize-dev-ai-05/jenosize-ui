/* Type-level probes for the Tree generics. Checked by `pnpm typecheck`, not run by vitest
 * (the `include` glob is `*.test.{ts,tsx}`, which this deliberately does not match).
 *
 * Every `@ts-expect-error` here MUST error. If a guarantee regresses, the unused-directive check
 * turns the silent loss into a build failure — that is the whole point of the file. */

import { useTree } from "./use-tree";

import type { TreeNode } from "./nodes";

/* An `as const` node table — this is what makes the probes below bite, and `readonly` on `children`
 * is what makes it assignable at all. The nested ids contribute to the inference too, so `Id` here
 * is `"docs" | "spec" | "readme" | "src" | "images"`. */
const nodes = [
  {
    id: "docs",
    label: "Documents",
    children: [
      { id: "spec", label: "spec.md" },
      { id: "readme", label: "readme.md" },
    ],
  },
  { id: "src", label: "Source", hasChildren: true },
  { id: "images", label: "Images", children: [] },
] as const satisfies readonly TreeNode<string>[];

export function HookProbes() {
  // ── every id-valued option is checked against `nodes` ─────────────────────
  useTree({ nodes, defaultExpanded: ["docs"] });
  // @ts-expect-error — "nope" is not an id in `nodes`
  useTree({ nodes, defaultExpanded: ["nope"] });
  // @ts-expect-error — a controlled Set is checked the same way
  useTree({ nodes, expanded: new Set(["nope"]) });
  useTree({ nodes, selection: "multiple", defaultSelected: ["spec"] });
  // @ts-expect-error — NoInfer keeps `selected` from widening `Id` instead of erroring
  useTree({ nodes, selection: "multiple", selected: ["nope"] });

  // ── the imperative surface is keyed the same way ──────────────────────────
  const tree = useTree({ nodes });
  tree.expand("images");
  // @ts-expect-error — not an id in `nodes`
  tree.expand("nope");
  tree.revealNode("readme");
  // @ts-expect-error — same
  tree.checkedState("nope");
  tree.move({ id: "spec", target: "images", position: "child" });
  // @ts-expect-error — "inside" is not a TreeMovePosition
  tree.move({ id: "spec", target: "images", position: "inside" });

  // ── `reorder` is `false | AtLeastOne<…>` ──────────────────────────────────
  useTree({ nodes, reorder: false });
  useTree({ nodes, reorder: { onMove: () => {} } });
  useTree({ nodes, reorder: { onMove: () => {}, canMove: () => true } });
  // @ts-expect-error — `{}` is a second spelling of "on with defaults"
  useTree({ nodes, reorder: {} });
  /* And the case `AtLeastOne<TreeReorderOptions>` would have LET THROUGH — a reorder that can veto a
   * move but never apply one. That helper makes every key but the chosen one optional, which is
   * wrong for a group with a genuinely required member. See the note on `UseTreeOptions.reorder`. */
  // @ts-expect-error — `onMove` is required inside the options object
  useTree({ nodes, reorder: { canMove: () => true } });

  return null;
}

export function NodeShapeProbes() {
  const badBranch = [
    // @ts-expect-error — `hasChildren` is a boolean, not a word
    { id: "x", label: "X", hasChildren: "yes" },
  ] as const satisfies readonly TreeNode<string>[];

  const badId = [
    // @ts-expect-error — `id` is required; expansion, selection and moves all key off it
    { label: "No id" },
  ] as const satisfies readonly TreeNode<string>[];

  // A slot may be a node OR a function of the row's live state — nothing else.
  const slots = [
    { id: "a", label: "A", leading: (state: { expanded: boolean }) => (state.expanded ? "open" : "shut") },
  ] as const satisfies readonly TreeNode<string>[];

  return [badBranch, badId, slots].length;
}

/**
 * The documented degradation, asserted as a POSITIVE probe.
 *
 * A widened annotation (`const nodes: TreeNode[]`) degrades `Id` to `string` and silently kills
 * every guarantee above — the same failure recorded for the seven list controls' `value`↔`options`
 * generic. There is no way to make TypeScript reject it, so the next best thing is to prove the loss
 * is REAL and visible here: this compiles, and it must keep compiling, so a reader who lands on this
 * probe learns that the `as const` is load-bearing.
 */
export function WideningProbe() {
  const wide: TreeNode[] = [{ id: "docs", label: "Documents" }];
  // No error — `Id` is `string`, so any string is a valid id. This is the cost of the annotation.
  useTree({ nodes: wide, defaultExpanded: ["anything at all"] });
  return null;
}
