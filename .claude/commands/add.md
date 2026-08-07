---
description: Scaffold + build a jenosize-ui component in the house style (drives the new-component skill end-to-end)
argument-hint: <component-name> [--primitive "..."] [--ref <screenshot|url|"match X">]
---

Add (or finish) the jenosize-ui component **`$ARGUMENTS`** by invoking the **new-component**
skill end-to-end. Figure out what I actually need from the argument + recent context:

- If it names an existing `todo` component in `playground/components-registry.ts`, the job is:
  build its playground page + finish its visuals + flip `todo → ready` (source/spec/export already exist).
- If it's a brand-new component, scaffold everything.
- If it's a **compound family** (e.g. avatar = Avatar + AvatarGroup + AvatarLabelGroup + …), build
  every part + export each from `src/index.ts`.
- If `$ARGUMENTS` is empty, infer the target from what we were just working on; if still unclear, ask.

Run the skill's recipe: `pnpm gen:component <name> --primitive "..."` → fill the spec from
`docs/components/_TEMPLATE.md` → implement on the right Base UI primitive (BASE/VARIANT/SIZE +
`cn()`) → **style it from the closest shipped sibling** (bar geometry from
`src/components/field/control-size.ts`, semantic `@theme` roles only — never raw ramp stops) →
build a **COMPLETE** playground page → register `ready`.

**Only if I named a reference** (`--ref`, a pasted screenshot, "make it look like X"): follow
`.claude/skills/new-component/references/reference-workflow.md` for that task — read the reference for
VALUES, map them onto our semantic tokens, never paste another library's code or class strings. With
no reference named, don't go looking for one; the house style is the spec.

The playground page is NOT a token sample — match the `AvatarPage.tsx` bar: a live Playground (a
control for every prop + code-gen) plus categorized `ExampleBlock`s covering **every variant, every
size, every applicable state** (default/hover/focus/disabled/loading/error/open/selected/checked/
indeterminate), **every slot & public prop**, and **edge cases** (empty / long-text overflow /
fallback) — in **light AND dark**. Full checklist: `.claude/skills/new-component/references/eval-rubric.md`.

Definition of done: `pnpm check:component <name>`, `pnpm lint`, `pnpm typecheck`, `pnpm test:run`, and
`pnpm build` all green, AND the playground page is complete (every variant/size/state/slot/prop shown).
Then run `/audit <name>` for the visual + completeness review. Don't commit unless asked.
