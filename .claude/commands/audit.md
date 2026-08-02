---
description: Audit a built component — house-style consistency, playground completeness, gates (optionally against a reference I name)
argument-hint: <component-name> [--ref <screenshot|url|"match X">] (defaults to the component in context)
---

Audit **`$ARGUMENTS`** as a **workflow** (fan out one audit agent per component if several are named).
If `$ARGUMENTS` is empty, infer the target from what we were just working on; if unclear, ask which
component.

**The baseline is OUR library, not anyone else's.** There is no standing 1:1 contract with Untitled UI
or any other library (AGENTS §8). Do NOT open an external reference unless I named one in
`$ARGUMENTS` — and if I did, it applies to this audit only.

For each target:

1. **Read the house baseline.** The 2–3 closest shipped siblings (same archetype: bar control, toggle,
   overlay, chip, …) + the shared scaffolds they use — `src/components/field/control-size.ts`,
   `field.tsx` / `shell.tsx` / `option-row.tsx`, `src/lib/color.ts`, `src/lib/slot.tsx`,
   `src/lib/seamless.tsx`, `src/lib/overflow.ts`, and the semantic roles in `src/styles/theme.css`.
   Those files ARE the reference: a delta from them is a finding.
2. **Audit** — read **every file** in `src/components/<name>/` (a compound family — e.g. avatar =
   Avatar + AvatarGroup + AvatarLabelGroup + AvatarProfilePhoto + indicators + shared — is audited as a
   whole) + its playground page. Score the rubric in
   `.claude/skills/new-component/references/eval-rubric.md` (spacing / color / radius / shadow /
   typography / states), then run its **"Playground completeness"** checklist: every variant, size,
   applicable state, slot & public prop, and edge case shown and categorized, in light AND dark.
   Check the house rules a static gate can't prove: hand-rolled classes where a shared table exists, a
   slot that isn't `leading`/`trailing` through `lib/slot.tsx`, a boolean pair that should be one
   union, an open `string` prop, a frame prop the rest of the Field family has and this one doesn't,
   and render↔code parity in the playground snippets. List concrete deltas, each with a fix.
3. **Fix.** Apply the fix when the delta is a plain inconsistency with the library (that is the whole
   point of the audit — don't "hold" it with a rationale). **Ask** when the call is a genuine scope or
   taste decision: do we even want this variant/state, or would the fix change a shipped public API.
   (raw ramp stops / `as` props stay auto-rejected.)
   - **If I named a reference** in `$ARGUMENTS`: read it for VALUES only, re-express them as our
     semantic `@theme` tokens on our Base UI structure (see
     `.claude/skills/new-component/references/reference-workflow.md`), and never paste another
     library's code or class strings. Where the reference and the house style disagree, say so and ask
     — a named reference does not silently repeal a house convention.
4. **Verify** — re-run `pnpm check:component <name>`, `pnpm lint`, `pnpm typecheck`, `pnpm test:run`,
   and `pnpm build`. Update any contract test whose asserted class legitimately changed.
5. **Report** — before/after scores + completeness gaps closed + what was applied vs asked.
