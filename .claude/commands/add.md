---
description: Scaffold + port a jenosizeui component 1:1 to Untitled UI (drives the new-component skill end-to-end)
argument-hint: <component-name> [--primitive "..."]
---

Add (or finish) the jenosizeui component **`$ARGUMENTS`** by invoking the **new-component**
skill end-to-end. Figure out what I actually need from the argument + recent context:

- If it names an existing `todo` component in `playground/components-registry.ts`, the job is:
  build its playground page + port visuals 1:1 + flip `todo → ready` (source/spec/export already exist).
- If it's a brand-new component, scaffold everything.
- If it's a **compound family** (e.g. avatar = Avatar + AvatarGroup + AvatarLabelGroup + …), build
  every part + export each from `src/index.ts`.
- If `$ARGUMENTS` is empty, infer the target from what we were just working on; if still unclear, ask.

First read `.claude/skills/new-component/references/untitled-ui-signatures.md` (UUI's design DNA +
token crosswalk + the component's gaps backlog). Then run the skill's recipe: `pnpm gen:component
<name> --primitive "..."` → fill the spec from `docs/components/_TEMPLATE.md` → implement on the right
Base UI primitive (BASE/VARIANT/SIZE + `cn()`) → **port visuals 1:1 from Untitled UI free-tier (MIT),
mapping raw classes to our semantic @theme tokens — never raw ramp stops** → build a **COMPLETE**
playground page → register `ready`.

The playground page is NOT a token sample — match the `AvatarPage.tsx` bar: a live Playground (a
control for every prop + code-gen) plus categorized `ExampleBlock`s covering **every variant, every
size, every applicable state** (default/hover/focus/disabled/loading/error/open/selected/checked/
indeterminate), **every slot & public prop**, and **edge cases** (empty / long-text overflow /
fallback) — in **light AND dark**. Full checklist: `.claude/skills/new-component/references/eval-rubric.md`.

Definition of done: `pnpm check:component <name>`, `pnpm lint`, `pnpm typecheck`, `pnpm test:run`, and
`pnpm build` all green, AND the playground page is complete (every variant/size/state/slot/prop shown).
Then run `/audit <name>` to score 1:1 fidelity. Don't commit unless asked.
